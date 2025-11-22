import React from 'react';

// Главная информационная панель
export const InfoPanel = ({ speed, gear, distance, reactionTime, time100, time200, time300 }) => (
  <div style={{
    position: 'absolute', top: 20, left: 20, color: 'white', fontFamily: 'monospace', fontSize: '18px',
    textShadow: '2px 2px 4px black', pointerEvents: 'none', userSelect: 'none'
  }}>
    <div>{speed} km/h | Gear: {gear === 0 ? 'N' : gear} | {distance}m/400m</div>
    {reactionTime && <div>Reaction: {reactionTime}s</div>}
    {time100 && <div>0-100 km/h: {time100}s</div>}
    {time200 && <div>0-200 km/h: {time200}s</div>}
    {time300 && <div>0-300 km/h: {time300}s</div>}
  </div>
);

// Индикатор RPM
export const RpmIndicator = ({ rpm, rpmIndicator }) => {
  const getIndicatorColor = () => {
    if (rpmIndicator === 'GREEN') return '#00ff00';
    if (rpmIndicator === 'YELLOW') return '#ffff00';
    if (rpmIndicator === 'RED') return '#ff0000';
    return 'transparent';
  };
  
  return (
    <>
      <div style={{
        position: 'absolute', left: 20, bottom: 80, width: '200px',
        pointerEvents: 'none', userSelect: 'none'
      }}>
        <div style={{ color: 'white', fontFamily: 'monospace', fontSize: '14px', marginBottom: '5px' }}>
          RPM: {rpm}
        </div>
        <div style={{
          width: '100%', height: '30px', background: 'rgba(0,0,0,0.7)',
          border: '2px solid white', borderRadius: '5px', overflow: 'hidden'
        }}>
          <div style={{
            width: `${(rpm / 7500) * 100}%`, height: '100%',
            background: '#00ff00'
          }} />
        </div>
      </div>
      
      {rpmIndicator && (
        <div style={{
          position: 'absolute', top: '20%', left: '50%', transform: 'translate(-50%, -50%)',
          fontSize: '100px', pointerEvents: 'none', userSelect: 'none',
          color: getIndicatorColor(), fontWeight: 'bold'
        }}>
          ●
        </div>
      )}
    </>
  );
};

// Индикатор нитро
export const NitroIndicator = ({ nitro }) => (
  <div style={{
    position: 'absolute', right: 20, bottom: 80, width: '200px',
    pointerEvents: 'none', userSelect: 'none'
  }}>
    <div style={{ color: 'white', fontFamily: 'monospace', fontSize: '14px', marginBottom: '5px', textAlign: 'right' }}>
      NITRO: {Math.round(nitro)}%
    </div>
    <div style={{
      width: '100%', height: '30px', background: 'rgba(0,0,0,0.7)',
      border: '2px solid white', borderRadius: '5px', overflow: 'hidden'
    }}>
      <div style={{
        width: `${nitro}%`, height: '100%',
        background: nitro > 50 ? '#00ff00' : nitro > 20 ? '#ffff00' : '#ff0000'
      }} />
    </div>
  </div>
);

// Индикатор перегрева
export const OverheatIndicator = ({ overheat }) => {
  if (overheat <= 0) return null;
  
  return (
    <div style={{
      position: 'absolute', top: 20, left: '50%', transform: 'translateX(-50%)', width: '300px',
      pointerEvents: 'none', userSelect: 'none'
    }}>
      <div style={{ 
        color: '#ff0000', fontFamily: 'monospace', fontSize: '14px', 
        marginBottom: '5px', textAlign: 'center', fontWeight: 'bold' 
      }}>
        OVERHEAT: {Math.round(overheat)}%
      </div>
      <div style={{
        width: '100%', height: '20px', background: 'rgba(0,0,0,0.7)',
        border: '2px solid #ff0000', borderRadius: '5px', overflow: 'hidden'
      }}>
        <div style={{
          width: `${overheat}%`, height: '100%',
          background: overheat > 70 ? '#ff0000' : '#ff9900'
        }} />
      </div>
    </div>
  );
};

// Сообщения игры
export const GameMessage = ({ message }) => {
  if (!message) return null;
  
  return (
    <div style={{
      position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
      fontSize: '32px', fontWeight: 'bold', color: 'white',
      textShadow: '4px 4px 8px black', background: 'rgba(0,0,0,0.8)',
      padding: '20px 40px', borderRadius: '15px', textAlign: 'center',
      pointerEvents: 'none', userSelect: 'none', zIndex: 90,
      border: '2px solid #00ff00'
    }}>
      {message}
      {message.includes('Hold W') && (
        <div style={{ fontSize: '18px', marginTop: '15px', color: '#ffff00' }}>
          <div>🏁 Keep RPM in green zone (4500-5500)</div>
          <div>🏁 Press SPACE on GO! for perfect launch</div>
        </div>
      )}
    </div>
  );
};

// Отсчет перед стартом
export const Countdown = ({ countdown }) => {
  if (countdown === null) return null;
  
  return (
    <div style={{
      position: 'absolute', top: '40%', left: '50%', transform: 'translate(-50%, -50%)',
      fontSize: '120px', fontWeight: 'bold',
      color: countdown === 'GO!' ? '#00ff00' : countdown === 1 ? '#ff0000' : '#ffff00',
      textShadow: '6px 6px 12px black', pointerEvents: 'none', userSelect: 'none',
      zIndex: 100,
      animation: countdown === 'GO!' ? 'pulse 0.5s' : 'none'
    }}>
      {countdown}
      {countdown === 'GO!' && (
        <div style={{ fontSize: '40px', marginTop: '20px' }}>
          SHIFT NOW!
        </div>
      )}
    </div>
  );
};

// Индикаторы качества действий
export const QualityIndicator = ({ shiftQuality, launchQuality }) => (
  <>
    {launchQuality && (
      <div style={{
        position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%, -50%)',
        fontSize: '40px', fontWeight: 'bold',
        color: launchQuality.includes('PERFECT') ? '#00ff00' : 
               launchQuality.includes('GOOD') ? '#ffff00' : '#ff0000',
        textShadow: '4px 4px 8px black', pointerEvents: 'none', userSelect: 'none'
      }}>
        {launchQuality}
      </div>
    )}
    
    {shiftQuality && (
      <div style={{
        position: 'absolute', top: '35%', left: '50%', transform: 'translate(-50%, -50%)',
        fontSize: '36px', fontWeight: 'bold',
        color: shiftQuality === 'PERFECT!' ? '#00ff00' : 
               shiftQuality === 'GOOD' ? '#ffff00' : '#ff9900',
        textShadow: '4px 4px 8px black', pointerEvents: 'none', userSelect: 'none'
      }}>
        {shiftQuality}
      </div>
    )}
  </>
);

// Панель управления
export const ControlsHint = () => (
  <div style={{
    position: 'absolute', bottom: 20, right: 20, color: 'white', fontFamily: 'monospace', fontSize: '12px',
    textShadow: '2px 2px 4px black', background: 'rgba(0,0,0,0.5)',
    padding: '10px', borderRadius: '8px', textAlign: 'right',
    pointerEvents: 'none', userSelect: 'none'
  }}>
    <div>W - Gas (Hold!) | S - Brake | A/D - Steer</div>
    <div>SPACE - Shift Up | CTRL - Nitro | R - Restart</div>
  </div>
);
