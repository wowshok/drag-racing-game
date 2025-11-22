// Пример использования холмистой дороги
// Чтобы активировать, замените createRoad(scene) на createHillyRoad(scene) в DragRacingGameModular.jsx

import * as THREE from 'three';
import { COLORS, TRAFFIC_LANES } from '../constants/gameConstants';

// Создание реалистичной холмистой дороги с перепадами высот
export const createAdvancedTerrain = (scene) => {
  // Параметры дороги
  const roadWidth = 16;
  const roadLength = 1500;
  const widthSegments = 32;
  const lengthSegments = 600;
  
  // Создаем геометрию с большим количеством сегментов
  const roadGeometry = new THREE.PlaneGeometry(
    roadWidth, 
    roadLength, 
    widthSegments, 
    lengthSegments
  );
  
  // Получаем доступ к вершинам
  const positions = roadGeometry.attributes.position.array;
  
  // Создаем различные типы рельефа
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const z = positions[i + 2];
    
    let height = 0;
    
    // Основные холмы (длинные волны)
    height += Math.sin(z * 0.003) * 4;
    
    // Средние холмы
    height += Math.sin(z * 0.01) * 2;
    
    // Мелкие неровности
    height += Math.sin(z * 0.05) * 0.3;
    
    // Случайные небольшие неровности для реализма
    height += (Math.random() - 0.5) * 0.1;
    
    // Делаем центр дороги более ровным
    const distanceFromCenter = Math.abs(x);
    const roadCenterWidth = 6;
    if (distanceFromCenter < roadCenterWidth) {
      height *= (distanceFromCenter / roadCenterWidth);
    }
    
    // Применяем высоту
    positions[i + 1] = height;
  }
  
  // Пересчитываем нормали для правильного освещения
  roadGeometry.computeVertexNormals();
  
  // Материал дороги
  const roadMaterial = new THREE.MeshStandardMaterial({ 
    color: COLORS.road,
    roughness: 0.8,
    metalness: 0.1
  });
  
  const road = new THREE.Mesh(roadGeometry, roadMaterial);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -750;
  road.receiveShadow = true;
  scene.add(road);
  
  // Создаем разметку, следующую за рельефом
  const lineGeometry = new THREE.BufferGeometry();
  const linePositions = [];
  
  for (let lane = -1; lane <= 1; lane++) {
    for (let i = 0; i < lengthSegments; i++) {
      const z = -i * (roadLength / lengthSegments);
      const x = lane * 4;
      
      // Получаем высоту в этой точке
      const height = getHeightAtPoint(x, z, positions, widthSegments, lengthSegments, roadWidth, roadLength);
      
      // Добавляем точки для линии
      if (i % 10 < 5) { // Прерывистая линия
        linePositions.push(x, height + 0.05, z);
      }
    }
  }
  
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  
  const lineMaterial = new THREE.LineBasicMaterial({ 
    color: 0xFFFFFF,
    linewidth: 2 
  });
  
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  scene.add(lines);
  
  return { road, getRoadHeight: (pos) => getHeightAtPoint(pos.x, pos.z, positions, widthSegments, lengthSegments, roadWidth, roadLength) };
};

// Вспомогательная функция для получения высоты в точке
function getHeightAtPoint(x, z, positions, widthSegments, lengthSegments, roadWidth, roadLength) {
  // Преобразуем мировые координаты в индексы сетки
  const normalizedX = (x + roadWidth / 2) / roadWidth;
  const normalizedZ = (z + roadLength / 2) / roadLength;
  
  const gridX = Math.floor(normalizedX * widthSegments);
  const gridZ = Math.floor(normalizedZ * lengthSegments);
  
  // Проверка границ
  if (gridX < 0 || gridX >= widthSegments || gridZ < 0 || gridZ >= lengthSegments) {
    return 0;
  }
  
  // Индекс в массиве позиций
  const index = (gridZ * (widthSegments + 1) + gridX) * 3;
  
  if (index + 1 < positions.length) {
    return positions[index + 1];
  }
  
  return 0;
}

// Адаптированная функция для машины с учетом сложного рельефа
export const adaptCarToAdvancedTerrain = (carGroup, wheels, getRoadHeight, speed) => {
  const position = carGroup.position;
  
  // Получаем высоты под каждым колесом
  const wheelOffsets = [
    { x: -1.2, z: 1.2 },  // Переднее левое
    { x: 1.2, z: 1.2 },   // Переднее правое
    { x: -1.2, z: -1.2 }, // Заднее левое
    { x: 1.2, z: -1.2 }   // Заднее правое
  ];
  
  const wheelHeights = wheelOffsets.map(offset => 
    getRoadHeight({
      x: position.x + offset.x,
      z: position.z + offset.z
    })
  );
  
  // Вычисляем среднюю высоту
  const averageHeight = wheelHeights.reduce((a, b) => a + b, 0) / 4;
  
  // Плавное изменение высоты машины
  const targetY = averageHeight + 0.4; // Добавляем высоту шасси
  carGroup.position.y += (targetY - carGroup.position.y) * 0.15;
  
  // Вычисляем наклоны
  // Тангаж (pitch) - наклон вперед/назад
  const frontHeight = (wheelHeights[0] + wheelHeights[1]) / 2;
  const rearHeight = (wheelHeights[2] + wheelHeights[3]) / 2;
  const pitch = Math.atan2(frontHeight - rearHeight, 2.4); // 2.4 - расстояние между осями
  
  // Крен (roll) - наклон влево/вправо
  const leftHeight = (wheelHeights[0] + wheelHeights[2]) / 2;
  const rightHeight = (wheelHeights[1] + wheelHeights[3]) / 2;
  const roll = Math.atan2(rightHeight - leftHeight, 2.4);
  
  // Применяем вращения плавно
  carGroup.rotation.x += (pitch - carGroup.rotation.x) * 0.1;
  
  // Крен применяем с учетом существующего крена от поворотов
  const targetRoll = roll * 0.5; // Уменьшаем эффект для стабильности
  const currentBaseRoll = carGroup.rotation.z;
  carGroup.rotation.z = currentBaseRoll * 0.7 + targetRoll * 0.3;
  
  // Подвеска - колеса могут двигаться независимо
  wheels.forEach((wheel, index) => {
    const wheelHeight = wheelHeights[index];
    const wheelTargetY = wheelHeight - averageHeight + 0.4;
    wheel.position.y += (wheelTargetY - wheel.position.y) * 0.2;
  });
  
  // Эффект прыжка на больших неровностях
  if (speed > 30) {
    const heightChange = averageHeight - (carGroup.userData.previousHeight || 0);
    if (heightChange > 0.5) {
      // Добавляем импульс вверх при прыжке
      carGroup.userData.verticalVelocity = (carGroup.userData.verticalVelocity || 0) + heightChange * 0.1;
    }
  }
  
  // Сохраняем предыдущую высоту
  carGroup.userData.previousHeight = averageHeight;
  
  // Применяем вертикальную скорость (гравитация)
  if (carGroup.userData.verticalVelocity) {
    carGroup.position.y += carGroup.userData.verticalVelocity;
    carGroup.userData.verticalVelocity -= 0.01; // Гравитация
    
    // Ограничиваем минимальную высоту
    if (carGroup.position.y < targetY) {
      carGroup.position.y = targetY;
      carGroup.userData.verticalVelocity = 0;
    }
  }
};

// Настройки для включения холмистой дороги
export const TERRAIN_CONFIG = {
  enabled: false, // Установите true для активации
  hillAmplitude: 4, // Высота холмов
  hillFrequency: 0.003, // Частота холмов
  bumpiness: 0.3, // Мелкие неровности
  suspensionStiffness: 0.2, // Жесткость подвески
  suspensionDamping: 0.15 // Демпфирование подвески
};
