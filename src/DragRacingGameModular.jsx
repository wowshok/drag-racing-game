import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Константы и утилиты
import { CAR_PHYSICS, GAME_SETTINGS } from './constants/gameConstants';
import { 
  getEngineTorque, 
  getRpmIndicatorColor, 
  calculatePhysics 
} from './utils/enginePhysics';
import {
  createScene,
  createCamera,
  createRenderer,
  createRoad,
  createPlayerCar,
  createTrafficCars,
  checkCollision,
  updateCamera,
  animateWheels,
  updateTraffic,
  updateCarPhysics,
  adaptCarToTerrain
} from './utils/sceneSetup';

// UI компоненты
import {
  InfoPanel,
  RpmIndicator,
  NitroIndicator,
  OverheatIndicator,
  GameMessage,
  Countdown,
  QualityIndicator,
  ControlsHint
} from './components/GameUI';

// Хук состояния
import { useGameState } from './hooks/useGameState';

const DragRacingGame = () => {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const keysRef = useRef({});
  const steeringRef = useRef({
    targetRotation: 0,
    currentRotation: 0,
    targetLean: 0,
    currentLean: 0,
    steeringAngle: 0
  });
  
  // Используем хук для управления состоянием
  const {
    rpm, speed, gear, distance, nitro, overheat,
    message, countdown, raceFinished,
    time100, time200, time300, reactionTime,
    shiftQuality, launchQuality, rpmIndicator,
    updateUIState, handleLaunchQuality, handleShiftQuality,
    startRace, resetGame, setReaction, finishRace,
    setRpmIndicator, setMessage, setTime100, setTime200, setTime300,
    gameStateRef
  } = useGameState();

  useEffect(() => {
    if (!mountRef.current) return;
    
    // Очищаем контейнер перед созданием нового рендерера
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }

    // Создаем сцену и объекты
    const scene = createScene();
    const camera = createCamera();
    const renderer = createRenderer();
    mountRef.current.appendChild(renderer.domElement);
    
    // Создаем игровые объекты
    createRoad(scene);
    const { carGroup, wheels } = createPlayerCar();
    scene.add(carGroup);
    const trafficCars = createTrafficCars(scene);
    
    // Сохраняем ссылку на сцену
    sceneRef.current = { scene, camera, renderer, carGroup, wheels, trafficCars };

    // Обработчики клавиатуры
    const handleKeyDown = (e) => {
      const code = e.code;
      const state = gameStateRef.current;
      const keys = keysRef.current;
      
      // Предотвращаем повторное срабатывание
      if (keys[code]) return;
      keys[code] = true;
      
      // Старт гонки
      if (code === 'Space' && state.isPreparing) {
        e.preventDefault();
        if (!state.canStart) {
          setMessage('FALSE START! (R - restart)');
          state.isPreparing = false;
          state.crashed = true;
          return;
        }
        if (state.currentGear === 0 && state.canStart) {
          const reactionMs = Date.now() - state.goTime;
          setReaction((reactionMs / 1000).toFixed(3));
          handleLaunchQuality(state.currentRpm);
          state.currentGear = 1;
          state.isRacing = true;
          state.isPreparing = false;
          state.startTime = Date.now();
          setMessage('');
          // Блокируем переключение на 500мс
          setTimeout(() => { keys['Space'] = false; }, GAME_SETTINGS.shiftBlockDelay);
          updateUIState();
          return;
        }
      }
      
      // Переключение передач
      if (code === 'Space' && state.isRacing && state.currentGear > 0 && 
          state.currentGear < 6 && !state.isPreparing) {
        e.preventDefault();
        handleShiftQuality(state.currentRpm);
        const oldRatio = CAR_PHYSICS.gearRatios[state.currentGear - 1];
        state.currentGear++;
        const newRatio = CAR_PHYSICS.gearRatios[state.currentGear - 1];
        state.currentRpm = state.currentRpm * (newRatio / oldRatio);
        updateUIState();
      }
      
      // Рестарт
      if (code === 'KeyR' && (state.finishReached || state.crashed || state.engineBlown)) {
        resetGame();
        carGroup.position.set(2, 0, 0);
        carGroup.rotation.set(0, 0, 0); // Сброс всех вращений
        // Сброс состояния поворотов
        steeringRef.current = {
          targetRotation: 0,
          currentRotation: 0,
          targetLean: 0,
          currentLean: 0,
          steeringAngle: 0
        };
        trafficCars.forEach((car, i) => {
          const lanes = [-6, -2, 2, 6];
          car.position.set(lanes[Math.floor(Math.random() * lanes.length)], 0, -30 - i * 40);
        });
      }
    };

    const handleKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    // Главный цикл анимации
    let animationId;
    let frameCount = 0;
    
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      frameCount++;
      
      const state = gameStateRef.current;
      const keys = keysRef.current;
      
      // Проверка старта гонки
      if (keys['KeyW'] && !state.isPreparing && !state.isRacing && 
          !state.finishReached && !state.crashed && !state.engineBlown) {
        startRace();
      }
      
      // Управление газом
      if (keys['KeyW']) {
        state.throttle = Math.min(state.throttle + 0.05, 1.0);
      } else {
        state.throttle = Math.max(state.throttle - 0.1, 0);
      }
      
      // На нейтрали - крутим двигатель
      if (state.currentGear === 0 && (state.isPreparing || !state.isRacing)) {
        if (state.throttle > 0) {
          state.currentRpm = Math.min(state.currentRpm + state.throttle * 100, 7500);
        } else {
          state.currentRpm = Math.max(state.currentRpm - 40, 1000);
        }
        setRpmIndicator(getRpmIndicatorColor(state.currentRpm, 0));
      }
      
      // Физика движения
      if (state.isRacing && !state.finishReached && !state.crashed && !state.engineBlown) {
        const physics = calculatePhysics(
          {
            currentSpeed: state.currentSpeed,
            currentRpm: state.currentRpm,
            currentGear: state.currentGear,
            throttle: state.throttle,
            shiftBoost: state.shiftBoostMultiplier,
            launchBoost: state.launchBoostMultiplier
          },
          keys
        );
        
        state.currentSpeed = physics.newSpeed;
        state.currentRpm = physics.newRpm;
        
        // Нитро
        if (keys['ControlLeft'] && state.nitroAmount > 0 && state.currentSpeed > 5) {
          state.currentSpeed *= 1.02;
          state.nitroAmount -= GAME_SETTINGS.nitroConsumption;
        }
        
        // Управление с плавными поворотами
        const steeringSpeed = 0.02;
        const maxSteering = 0.15;
        
        if (keys['KeyA'] && carGroup.position.x > -6) {
          // Плавное перестроение влево
          carGroup.position.x -= 0.15;
          steeringRef.current.steeringAngle = Math.max(
            -maxSteering, 
            steeringRef.current.steeringAngle - steeringSpeed
          );
          steeringRef.current.targetRotation = -0.1;
          steeringRef.current.targetLean = -0.02;
        } else if (keys['KeyD'] && carGroup.position.x < 6) {
          // Плавное перестроение вправо
          carGroup.position.x += 0.15;
          steeringRef.current.steeringAngle = Math.min(
            maxSteering, 
            steeringRef.current.steeringAngle + steeringSpeed
          );
          steeringRef.current.targetRotation = 0.1;
          steeringRef.current.targetLean = 0.02;
        } else {
          // Возврат в нейтральное положение
          steeringRef.current.steeringAngle *= 0.9;
          steeringRef.current.targetRotation = 0;
          steeringRef.current.targetLean = 0;
        }
        
        // Применяем физику поворотов
        updateCarPhysics(carGroup, steeringRef.current);
        
        // Перегрев
        if (state.currentRpm > CAR_PHYSICS.redlineRPM) {
          state.overheatLevel += GAME_SETTINGS.overheatRate;
          if (state.overheatLevel >= 100) {
            state.engineBlown = true;
            state.isRacing = false;
            finishRace('ENGINE BLOWN! (R - restart)');
          }
        } else {
          state.overheatLevel = Math.max(0, state.overheatLevel - GAME_SETTINGS.cooldownRate);
        }
        
        // Бусты постепенно уменьшаются
        state.shiftBoostMultiplier = Math.max(1.0, state.shiftBoostMultiplier - 0.002);
        state.launchBoostMultiplier = Math.max(1.0, state.launchBoostMultiplier - 0.001);
        
        setRpmIndicator(getRpmIndicatorColor(state.currentRpm, state.currentGear));
      }
      
      // Движение после краша
      if (state.crashed && Math.abs(state.crashVelocityX) > 0.01) {
        carGroup.position.x += state.crashVelocityX;
        state.crashVelocityX *= 0.92;
        // Вращение при крэше
        steeringRef.current.targetRotation += state.crashVelocityX * 0.05;
        updateCarPhysics(carGroup, steeringRef.current);
      }
      
      // Обновление позиций
      if (state.isRacing || state.finishReached || state.crashed) {
        carGroup.position.z -= state.currentSpeed * 0.016;
        state.totalDistance += state.currentSpeed * 0.016;
        
        // Проверка времени
        const speedKmh = state.currentSpeed * 3.6;
        if (state.isRacing && state.startTime > 0) {
          if (!time100 && speedKmh >= 100) {
            setTime100(((Date.now() - state.startTime) / 1000).toFixed(2));
          }
          if (!time200 && speedKmh >= 200) {
            setTime200(((Date.now() - state.startTime) / 1000).toFixed(2));
          }
          if (!time300 && speedKmh >= 300) {
            setTime300(((Date.now() - state.startTime) / 1000).toFixed(2));
          }
        }
        
        // Проверка столкновений
        if (state.isRacing) {
          const collision = checkCollision(carGroup, trafficCars);
          if (collision.collision && !state.crashed) {
            state.crashed = true;
            state.isRacing = false;
            state.crashVelocityX = collision.velocity;
            finishRace('CRASH! (R - restart)');
          }
        }
        
        // Проверка финиша
        if (state.totalDistance >= GAME_SETTINGS.trackLength && state.isRacing) {
          const time = ((Date.now() - state.startTime) / 1000).toFixed(2);
          finishRace(`FINISH! Time: ${time}s (R - restart)`);
        }
      }
      
      // Обновление объектов сцены
      updateTraffic(trafficCars, state.isRacing);
      animateWheels(wheels, state.currentSpeed, steeringRef.current.steeringAngle);
      updateCamera(camera, carGroup);
      
      // Адаптация к рельефу (подготовка для будущего)
      // adaptCarToTerrain(carGroup, carGroup.position);
      
      // Обновление UI каждые 5 кадров
      if (frameCount % 5 === 0) {
        updateUIState();
      }
      
      // Рендеринг
      renderer.render(scene, camera);
    };

    animate();

    // Обработка изменения размера окна
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    
    window.addEventListener('resize', handleResize);

    // Очистка при размонтировании
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      if (animationId) cancelAnimationFrame(animationId);
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
      
      <InfoPanel 
        speed={speed} 
        gear={gear} 
        distance={distance}
        reactionTime={reactionTime}
        time100={time100}
        time200={time200}
        time300={time300}
      />
      
      <RpmIndicator rpm={rpm} rpmIndicator={rpmIndicator} />
      <NitroIndicator nitro={nitro} />
      <OverheatIndicator overheat={overheat} />
      
      <GameMessage message={message} />
      <Countdown countdown={countdown} />
      <QualityIndicator shiftQuality={shiftQuality} launchQuality={launchQuality} />
      
      <ControlsHint />
    </div>
  );
};

export default DragRacingGame;
