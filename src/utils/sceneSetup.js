import * as THREE from 'three';
import { COLORS, TRAFFIC_LANES } from '../constants/gameConstants';

// Создание основной сцены
export const createScene = () => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 50, 300);
  
  // Освещение
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(10, 20, 10);
  dirLight.castShadow = true;
  scene.add(dirLight);
  
  return scene;
};

// Создание камеры
export const createCamera = () => {
  const camera = new THREE.PerspectiveCamera(
    75, 
    window.innerWidth / window.innerHeight, 
    0.1, 
    1000
  );
  camera.position.set(2, 2.5, 4);
  camera.lookAt(2, 0.5, -3);
  return camera;
};

// Создание рендерера
export const createRenderer = () => {
  const renderer = new THREE.WebGLRenderer({ 
    antialias: true,
    powerPreference: "high-performance",
    alpha: false
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
};

// Создание дороги
export const createRoad = (scene) => {
  // Основная дорога
  const roadGeometry = new THREE.PlaneGeometry(16, 1500);
  const roadMaterial = new THREE.MeshStandardMaterial({ color: COLORS.road });
  const road = new THREE.Mesh(roadGeometry, roadMaterial);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -750;
  road.position.y = -0.4;
  road.receiveShadow = true;
  scene.add(road);
  
  // Разметка
  for (let i = 0; i < 150; i++) {
    for (let lane = -1; lane <= 1; lane++) {
      const lineGeometry = new THREE.BoxGeometry(0.3, 0.1, 4);
      const lineMaterial = new THREE.MeshStandardMaterial({ color: COLORS.white });
      const line = new THREE.Mesh(lineGeometry, lineMaterial);
      line.position.set(lane * 4, -0.35, -i * 10);
      scene.add(line);
    }
  }
  
  // Границы дороги
  const borderGeometry = new THREE.BoxGeometry(1, 0.5, 1500);
  const borderMaterial = new THREE.MeshStandardMaterial({ color: COLORS.car });
  
  const leftBorder = new THREE.Mesh(borderGeometry, borderMaterial);
  leftBorder.position.set(-8.5, -0.15, -750);
  scene.add(leftBorder);
  
  const rightBorder = leftBorder.clone();
  rightBorder.position.set(8.5, -0.15, -750);
  scene.add(rightBorder);
};

// Создание автомобиля игрока
export const createPlayerCar = () => {
  const carGroup = new THREE.Group();
  
  // Кузов
  const bodyGeometry = new THREE.BoxGeometry(2, 1, 4);
  const bodyMaterial = new THREE.MeshStandardMaterial({ 
    color: COLORS.car, 
    metalness: 0.6, 
    roughness: 0.4 
  });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 0.5;
  body.castShadow = true;
  carGroup.add(body);
  
  // Крыша
  const roofGeometry = new THREE.BoxGeometry(1.8, 0.8, 2);
  const roof = new THREE.Mesh(roofGeometry, bodyMaterial);
  roof.position.y = 1.4;
  roof.position.z = -0.3;
  roof.castShadow = true;
  carGroup.add(roof);
  
  // Колеса
  const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: COLORS.wheel });
  const wheels = [];
  
  const wheelPositions = [
    [-1.2, 0.4, 1.2], 
    [1.2, 0.4, 1.2], 
    [-1.2, 0.4, -1.2], 
    [1.2, 0.4, -1.2]
  ];
  
  wheelPositions.forEach(pos => {
    const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(...pos);
    wheel.castShadow = true;
    wheels.push(wheel);
    carGroup.add(wheel);
  });
  
  carGroup.position.set(2, 0, 0);
  
  return { carGroup, wheels, bodyMaterial };
};

// Создание машин трафика
export const createTrafficCars = (scene, count = 12) => {
  const trafficCars = [];
  const bodyGeometry = new THREE.BoxGeometry(2, 1, 4);
  const trafficMaterial = new THREE.MeshStandardMaterial({ color: COLORS.traffic });
  
  for (let i = 0; i < count; i++) {
    const trafficCar = new THREE.Mesh(bodyGeometry, trafficMaterial);
    const lane = TRAFFIC_LANES[Math.floor(Math.random() * TRAFFIC_LANES.length)];
    trafficCar.position.set(lane, 0, -30 - i * 40);
    trafficCar.castShadow = true;
    trafficCars.push(trafficCar);
    scene.add(trafficCar);
  }
  
  return trafficCars;
};

// Проверка столкновений
export const checkCollision = (carGroup, trafficCars) => {
  const carBox = new THREE.Box3().setFromObject(carGroup);
  
  for (let trafficCar of trafficCars) {
    if (carBox.intersectsBox(new THREE.Box3().setFromObject(trafficCar))) {
      const crashVelocity = (carGroup.position.x - trafficCar.position.x) * 0.3;
      return { collision: true, velocity: crashVelocity };
    }
  }
  
  return { collision: false, velocity: 0 };
};

// Обновление позиции камеры
export const updateCamera = (camera, carGroup) => {
  camera.position.x += (carGroup.position.x - camera.position.x) * 0.2;
  camera.position.z += (carGroup.position.z + 4 - camera.position.z) * 0.2;
  camera.position.y = 2.5;
  camera.lookAt(carGroup.position.x, 0.5, carGroup.position.z - 3);
};

// Анимация колес
export const animateWheels = (wheels, speed, steering = 0) => {
  wheels.forEach((wheel, index) => {
    // Вращение колес при движении
    wheel.rotation.x -= speed * 0.05;
    
    // Поворот передних колес (индексы 0 и 1 - передние)
    if (index < 2) {
      wheel.rotation.y = Math.PI / 2 + steering * 0.3;
    }
  });
};

// Физика поворотов машины
export const updateCarPhysics = (carGroup, steeringState, deltaTime = 0.016) => {
  const { targetRotation, currentRotation, targetLean, currentLean } = steeringState;
  
  // Плавный поворот машины по Y (рыскание)
  const rotationSpeed = 0.15;
  steeringState.currentRotation += (targetRotation - currentRotation) * rotationSpeed;
  carGroup.rotation.y = steeringState.currentRotation;
  
  // Наклон машины при поворотах (крен)
  const leanSpeed = 0.2;
  steeringState.currentLean += (targetLean - currentLean) * leanSpeed;
  carGroup.rotation.z = steeringState.currentLean;
  
  return steeringState;
};

// Расчет высоты дороги в точке (для будущего рельефа)
export const getRoadHeight = (position) => {
  // Пока возвращаем 0 (плоская дорога)
  // В будущем здесь будет расчет высоты на основе position.z
  
  // Пример синусоидального холма:
  // const hillFrequency = 0.01;
  // const hillAmplitude = 2;
  // return Math.sin(position.z * hillFrequency) * hillAmplitude;
  
  return 0;
};

// Адаптация машины к рельефу дороги
export const adaptCarToTerrain = (carGroup, position) => {
  const currentHeight = getRoadHeight(position);
  
  // Плавное изменение высоты
  const targetY = currentHeight;
  carGroup.position.y += (targetY - carGroup.position.y) * 0.1;
  
  // Расчет наклона машины (тангаж) на основе рельефа
  const lookAheadDistance = 2;
  const heightAhead = getRoadHeight({ 
    x: position.x, 
    z: position.z - lookAheadDistance 
  });
  const heightBehind = getRoadHeight({ 
    x: position.x, 
    z: position.z + lookAheadDistance 
  });
  
  // Угол наклона
  const pitch = Math.atan2(heightAhead - heightBehind, lookAheadDistance * 2);
  
  // Применяем плавно
  const currentPitch = carGroup.rotation.x;
  carGroup.rotation.x += (pitch - currentPitch) * 0.1;
};

// Создание холмистой дороги (для будущего использования)
export const createHillyRoad = (scene) => {
  // Создаем геометрию с большим количеством сегментов
  const roadGeometry = new THREE.PlaneGeometry(16, 1500, 16, 300);
  
  // Модифицируем вершины для создания холмов
  const positions = roadGeometry.attributes.position.array;
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i + 2];
    // Добавляем синусоидальные холмы
    const hillHeight = Math.sin(z * 0.02) * 1.5 + Math.sin(z * 0.005) * 3;
    positions[i + 1] = hillHeight; // Y координата
  }
  
  roadGeometry.computeVertexNormals();
  
  const roadMaterial = new THREE.MeshStandardMaterial({ 
    color: COLORS.road,
    wireframe: false // Установите true для отладки
  });
  
  const road = new THREE.Mesh(roadGeometry, roadMaterial);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -750;
  road.position.y = -0.4;
  road.receiveShadow = true;
  scene.add(road);
  
  return road;
};

// Обновление позиции трафика
export const updateTraffic = (trafficCars, isRacing) => {
  if (!isRacing) return;
  
  trafficCars.forEach(car => {
    car.position.z += 0.1;
    if (car.position.z > 20) {
      car.position.z = -1000;
      const lane = TRAFFIC_LANES[Math.floor(Math.random() * TRAFFIC_LANES.length)];
      car.position.x = lane;
    }
  });
};
