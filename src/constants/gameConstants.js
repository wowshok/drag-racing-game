// Физические константы автомобиля
export const CAR_PHYSICS = {
  mass: 1300, // кг
  wheelRadius: 0.32, // м
  finalDrive: 3.9, // главная передача
  maxEngineTorque: 250, // Нм при пиковых оборотах
  idleRPM: 1000,
  maxRPM: 7500,
  redlineRPM: 7000,
  gearRatios: [
    3.7,  // 1-я передача
    2.3,  // 2-я передача
    1.6,  // 3-я передача
    1.2,  // 4-я передача
    0.95, // 5-я передача
    0.75  // 6-я передача
  ]
};

// Настройки игры
export const GAME_SETTINGS = {
  trackLength: 400, // метров
  countdownDelay: 1000, // мс перед отсчетом
  shiftBlockDelay: 500, // мс блокировки переключения после старта
  nitroBoost: 1.5,
  nitroConsumption: 0.5,
  overheatRate: 0.5,
  cooldownRate: 0.2,
  dragCoefficient: 0.008,
  brakeForce: -10
};

// Диапазоны RPM для индикаторов
export const RPM_RANGES = {
  neutral: {
    green: [4500, 5500],
    yellow: [[3500, 4500], [5500, 6500]],
    red: 6500
  },
  gear: {
    green: [6500, 6800],
    yellow: [[6000, 6500], [6800, 7000]],
    red: 7000
  }
};

// Множители для качества действий
export const BOOST_MULTIPLIERS = {
  shift: {
    perfect: 1.05,
    good: 1.02,
    poor: 1.0
  },
  launch: {
    perfect: 1.15,
    good: 1.05,
    weak: 0.85,
    wheelspin: 0.75
  }
};

// Позиции полос движения для трафика
export const TRAFFIC_LANES = [-6, -2, 2, 6];

// Цвета
export const COLORS = {
  sky: 0x87CEEB,
  road: 0x333333,
  car: 0xFF0000,
  traffic: 0x0000FF,
  wheel: 0x111111,
  white: 0xFFFFFF
};
