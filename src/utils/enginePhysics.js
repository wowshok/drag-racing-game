import { CAR_PHYSICS, RPM_RANGES, BOOST_MULTIPLIERS } from '../constants/gameConstants';

// Кривая крутящего момента двигателя
export const getEngineTorque = (rpm, throttle) => {
  if (throttle <= 0) return 0;
  
  const normalizedRPM = (rpm - CAR_PHYSICS.idleRPM) / (CAR_PHYSICS.maxRPM - CAR_PHYSICS.idleRPM);
  // Пик момента на 4000-5000 RPM
  const peakRPM = 0.5;
  let torqueMultiplier;
  
  if (normalizedRPM < peakRPM) {
    torqueMultiplier = 0.6 + (normalizedRPM / peakRPM) * 0.4;
  } else {
    torqueMultiplier = 1.0 - ((normalizedRPM - peakRPM) / (1 - peakRPM)) * 0.25;
  }
  
  return CAR_PHYSICS.maxEngineTorque * torqueMultiplier * throttle;
};

// Определение цвета индикатора RPM
export const getRpmIndicatorColor = (rpm, currentGear) => {
  const ranges = currentGear === 0 ? RPM_RANGES.neutral : RPM_RANGES.gear;
  
  if (currentGear === 0) {
    if (rpm >= ranges.green[0] && rpm <= ranges.green[1]) return 'GREEN';
    if ((rpm >= ranges.yellow[0][0] && rpm < ranges.yellow[0][1]) || 
        (rpm > ranges.yellow[1][0] && rpm <= ranges.yellow[1][1])) return 'YELLOW';
    if (rpm > ranges.red) return 'RED';
  } else {
    if (rpm >= ranges.green[0] && rpm <= ranges.green[1]) return 'GREEN';
    if ((rpm >= ranges.yellow[0][0] && rpm < ranges.yellow[0][1]) || 
        (rpm > ranges.yellow[1][0] && rpm <= ranges.yellow[1][1])) return 'YELLOW';
    if (rpm > ranges.red) return 'RED';
  }
  return '';
};

// Проверка качества переключения передач
export const checkShiftQuality = (rpm) => {
  const ranges = RPM_RANGES.gear;
  
  if (rpm >= ranges.green[0] && rpm <= ranges.green[1]) {
    return {
      multiplier: BOOST_MULTIPLIERS.shift.perfect,
      message: 'PERFECT!',
      duration: 1000
    };
  } else if (rpm >= ranges.yellow[0][0] && rpm <= ranges.yellow[1][1]) {
    return {
      multiplier: BOOST_MULTIPLIERS.shift.good,
      message: 'GOOD',
      duration: 1000
    };
  } else {
    return {
      multiplier: BOOST_MULTIPLIERS.shift.poor,
      message: 'EARLY/LATE',
      duration: 1000
    };
  }
};

// Проверка качества старта
export const checkLaunchQuality = (rpm) => {
  const ranges = RPM_RANGES.neutral;
  
  if (rpm >= ranges.green[0] && rpm <= ranges.green[1]) {
    return {
      multiplier: BOOST_MULTIPLIERS.launch.perfect,
      message: 'PERFECT LAUNCH!',
      duration: 2000
    };
  } else if (rpm >= ranges.yellow[0][0] && rpm < ranges.green[0]) {
    return {
      multiplier: BOOST_MULTIPLIERS.launch.good,
      message: 'GOOD LAUNCH',
      duration: 2000
    };
  } else if (rpm < ranges.yellow[0][0]) {
    return {
      multiplier: BOOST_MULTIPLIERS.launch.weak,
      message: 'WEAK START',
      duration: 2000
    };
  } else {
    return {
      multiplier: BOOST_MULTIPLIERS.launch.wheelspin,
      message: 'WHEELSPIN!',
      duration: 2000
    };
  }
};

// Расчет физики движения
export const calculatePhysics = (state, keys, deltaTime = 0.016) => {
  const { currentSpeed, currentRpm, currentGear, throttle, shiftBoost, launchBoost } = state;
  const { gearRatios, wheelRadius, finalDrive, mass } = CAR_PHYSICS;
  
  let newSpeed = currentSpeed;
  let newRpm = currentRpm;
  
  if (currentGear > 0) {
    // Крутящий момент двигателя
    const engineTorque = getEngineTorque(currentRpm, throttle);
    const gearRatio = gearRatios[currentGear - 1];
    const totalRatio = gearRatio * finalDrive;
    
    // Крутящий момент на колесах с учетом бустов
    let wheelTorque = engineTorque * totalRatio * shiftBoost * launchBoost;
    
    // Минимальная тяга если газ нажат
    if (throttle > 0 && wheelTorque < 50) {
      wheelTorque = 50 * throttle;
    }
    
    // Сила тяги на колесах (Н)
    const tractionForce = wheelTorque / wheelRadius;
    
    // Ускорение (м/с²)
    const acceleration = (tractionForce / mass) * 0.5;
    
    // Торможение
    const brakeForce = keys['KeyS'] ? -10 : 0;
    
    // Сопротивление воздуха
    const airResistance = -0.008 * currentSpeed * currentSpeed;
    
    // Обновление скорости
    newSpeed = Math.max(0, currentSpeed + (acceleration + brakeForce + airResistance) * deltaTime);
    
    // Вычисление RPM из скорости
    const wheelRPM = (newSpeed / (2 * Math.PI * wheelRadius)) * 60;
    const calculatedRpm = wheelRPM * gearRatio * finalDrive;
    
    if (throttle > 0) {
      newRpm = Math.max(CAR_PHYSICS.idleRPM, Math.min(calculatedRpm, CAR_PHYSICS.maxRPM));
    } else {
      newRpm = Math.max(CAR_PHYSICS.idleRPM, currentRpm - 100);
    }
  }
  
  return { newSpeed, newRpm };
};
