import { useState, useCallback, useRef } from 'react';
import { CAR_PHYSICS, GAME_SETTINGS } from '../constants/gameConstants';
import { checkLaunchQuality, checkShiftQuality } from '../utils/enginePhysics';

export const useGameState = () => {
  // Основное состояние игры
  const [rpm, setRpm] = useState(1000);
  const [speed, setSpeed] = useState(0);
  const [gear, setGear] = useState(0);
  const [distance, setDistance] = useState(0);
  const [nitro, setNitro] = useState(100);
  const [overheat, setOverheat] = useState(0);
  const [message, setMessage] = useState('Hold W - Rev the engine!');
  const [countdown, setCountdown] = useState(null);
  const [raceFinished, setRaceFinished] = useState(false);
  
  // Статистика времени
  const [time100, setTime100] = useState(null);
  const [time200, setTime200] = useState(null);
  const [time300, setTime300] = useState(null);
  const [reactionTime, setReactionTime] = useState(null);
  
  // Индикаторы качества
  const [shiftQuality, setShiftQuality] = useState('');
  const [launchQuality, setLaunchQuality] = useState('');
  const [rpmIndicator, setRpmIndicator] = useState('');
  const [throttleIndicator, setThrottleIndicator] = useState(0);
  
  // Рефы для игровой логики
  const gameStateRef = useRef({
    currentSpeed: 0,
    currentRpm: 1000,
    currentGear: 0,
    totalDistance: 0,
    startTime: 0,
    isRacing: false,
    isPreparing: false,
    nitroAmount: 100,
    overheatLevel: 0,
    finishReached: false,
    crashed: false,
    crashVelocityX: 0,
    engineBlown: false,
    throttle: 0,
    shiftBoostMultiplier: 1.0,
    launchBoostMultiplier: 1.0,
    goTime: 0,
    canStart: false
  });
  
  // Обновление состояния UI
  const updateUIState = useCallback(() => {
    const state = gameStateRef.current;
    setRpm(Math.round(state.currentRpm));
    setSpeed(Math.round(state.currentSpeed * 3.6)); // м/с в км/ч
    setGear(state.currentGear);
    setDistance(Math.round(state.totalDistance));
    setNitro(Math.max(0, state.nitroAmount));
    setOverheat(state.overheatLevel);
    setThrottleIndicator(Math.round(state.throttle * 100));
  }, []);
  
  // Проверка качества старта
  const handleLaunchQuality = useCallback((rpm) => {
    const quality = checkLaunchQuality(rpm);
    gameStateRef.current.launchBoostMultiplier = quality.multiplier;
    setLaunchQuality(quality.message);
    setTimeout(() => setLaunchQuality(''), quality.duration);
  }, []);
  
  // Проверка качества переключения
  const handleShiftQuality = useCallback((rpm) => {
    const quality = checkShiftQuality(rpm);
    gameStateRef.current.shiftBoostMultiplier = quality.multiplier;
    setShiftQuality(quality.message);
    setTimeout(() => setShiftQuality(''), quality.duration);
  }, []);
  
  // Начало гонки
  const startRace = useCallback(() => {
    const state = gameStateRef.current;
    if (state.isPreparing || state.isRacing) return;
    
    state.isPreparing = true;
    state.canStart = false;
    setMessage('');
    
    setTimeout(() => {
      let count = 3;
      setCountdown(count);
      const countInterval = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdown(count);
        } else {
          setCountdown('GO!');
          gameStateRef.current.goTime = Date.now();
          gameStateRef.current.canStart = true;
          setTimeout(() => {
            setCountdown(null);
            if (!gameStateRef.current.isRacing) {
              setMessage('Missed start! Press R to restart');
            }
          }, 2000);
          clearInterval(countInterval);
        }
      }, 1000);
    }, GAME_SETTINGS.countdownDelay);
  }, []);
  
  // Сброс игры
  const resetGame = useCallback(() => {
    // Сброс состояния
    const state = gameStateRef.current;
    state.currentSpeed = 0;
    state.currentRpm = 1000;
    state.currentGear = 0;
    state.totalDistance = 0;
    state.isRacing = false;
    state.isPreparing = false;
    state.nitroAmount = 100;
    state.overheatLevel = 0;
    state.finishReached = false;
    state.crashed = false;
    state.engineBlown = false;
    state.canStart = false;
    state.shiftBoostMultiplier = 1.0;
    state.launchBoostMultiplier = 1.0;
    state.throttle = 0;
    
    // Сброс UI
    setRpm(1000);
    setSpeed(0);
    setGear(0);
    setDistance(0);
    setRaceFinished(false);
    setNitro(100);
    setOverheat(0);
    setMessage('Hold W - Rev the engine!');
    setCountdown(null);
    setTime100(null);
    setTime200(null);
    setTime300(null);
    setReactionTime(null);
    setShiftQuality('');
    setLaunchQuality('');
    setRpmIndicator('');
    setThrottleIndicator(0);
  }, []);
  
  // Установка времени реакции
  const setReaction = useCallback((time) => {
    setReactionTime(time);
  }, []);
  
  // Завершение гонки
  const finishRace = useCallback((message) => {
    gameStateRef.current.finishReached = true;
    gameStateRef.current.isRacing = false;
    setRaceFinished(true);
    setMessage(message);
  }, []);
  
  return {
    // Состояние UI
    rpm, speed, gear, distance, nitro, overheat,
    message, countdown, raceFinished,
    time100, time200, time300, reactionTime,
    shiftQuality, launchQuality, rpmIndicator, throttleIndicator,
    
    // Методы управления
    updateUIState,
    handleLaunchQuality,
    handleShiftQuality,
    startRace,
    resetGame,
    setReaction,
    finishRace,
    
    // Методы обновления состояния
    setRpmIndicator,
    setMessage,
    setTime100,
    setTime200,
    setTime300,
    
    // Реф для прямого доступа к состоянию игры
    gameStateRef
  };
};
