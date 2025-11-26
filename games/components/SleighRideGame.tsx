// src/games/components/SleighRideGame.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameComponentProps } from '../registry';

interface Obstacle {
  id: number;
  x: number;
  y: number;
  type: 'cloud' | 'bird' | 'chimney' | 'snowflake' | 'plane' | 'ufo';
  width: number;
  height: number;
  verticalSpeed?: number;
}

const GAME_HEIGHT = 100;
const SLEIGH_SIZE = 8;
const GROUND_HEIGHT = 15;

// Game takes a LONG time - player should be occupied for 30-90 seconds
const DIFFICULTY_SETTINGS = {
  chill: {
    progressPerSecond: 1.5,   // ~67 seconds to complete
    spawnRate: 1200,
    obstacleSpeed: 2,
  },
  normal: {
    progressPerSecond: 1.2,   // ~83 seconds to complete
    spawnRate: 900,
    obstacleSpeed: 2.5,
  },
  hard: {
    progressPerSecond: 0.8,   // ~125 seconds to complete
    spawnRate: 600,
    obstacleSpeed: 3.5,
  },
};

const SleighRideGame: React.FC<GameComponentProps> = ({
  difficulty,
  theme,
  onComplete,
  onProgress,
}) => {
  const settings = DIFFICULTY_SETTINGS[difficulty];
  const gameRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);

  // Game state
  const [sleighY, setSleighY] = useState(40);
  const [progress, setProgress] = useState(0);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [crashed, setCrashed] = useState(false);
  const [won, setWon] = useState(false);
  const [obstacleId, setObstacleId] = useState(0);
  const [crashCount, setCrashCount] = useState(0);

  // Input state
  const [moveDirection, setMoveDirection] = useState<'up' | 'down' | null>(null);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setMoveDirection('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setMoveDirection('down');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(e.key)) {
        setMoveDirection(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Handle touch input
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const rect = gameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const touchY = e.touches[0].clientY - rect.top;
    const midpoint = rect.height / 2;
    setMoveDirection(touchY < midpoint ? 'up' : 'down');
  }, []);

  const handleTouchEnd = useCallback(() => {
    setMoveDirection(null);
  }, []);

  // Spawn obstacles from the RIGHT side
  useEffect(() => {
    if (crashed || won) return;

    const spawnInterval = setInterval(() => {
      const spawnCount = Math.random() > 0.8 ? 2 : 1;

      for (let i = 0; i < spawnCount; i++) {
        const rand = Math.random();
        let type: Obstacle['type'];

        if (rand < 0.3) type = 'bird';
        else if (rand < 0.5) type = 'cloud';
        else if (rand < 0.65) type = 'snowflake';
        else if (rand < 0.8) type = 'chimney';
        else if (rand < 0.92) type = 'plane';
        else type = 'ufo';

        const isChimney = type === 'chimney';

        setObstacles(prev => [...prev, {
          id: obstacleId + i,
          x: 100 + (i * 20), // Spawn off-screen RIGHT
          y: isChimney
            ? GAME_HEIGHT - GROUND_HEIGHT - 12
            : 8 + Math.random() * (GAME_HEIGHT - GROUND_HEIGHT - 20),
          type,
          width: isChimney ? 6 : (type === 'plane' ? 12 : 8),
          height: isChimney ? 15 : (type === 'plane' ? 5 : 6),
          verticalSpeed: (type === 'ufo' || type === 'bird')
            ? (Math.random() - 0.5) * 2
            : 0,
        }]);
      }
      setObstacleId(prev => prev + 2);
    }, settings.spawnRate);

    return () => clearInterval(spawnInterval);
  }, [settings.spawnRate, crashed, won, obstacleId]);

  // Game loop
  useEffect(() => {
    if (crashed || won) return;

    const gameLoop = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const delta = (timestamp - lastTimeRef.current) / 1000; // Convert to seconds
      lastTimeRef.current = timestamp;

      // Update sleigh position
      setSleighY(prev => {
        const moveSpeed = 50; // percent per second
        let newY = prev;
        if (moveDirection === 'up') newY = Math.max(5, prev - moveSpeed * delta);
        if (moveDirection === 'down') newY = Math.min(GAME_HEIGHT - GROUND_HEIGHT - SLEIGH_SIZE - 3, prev + moveSpeed * delta);
        return newY;
      });

      // Update progress
      setProgress(prev => {
        const newProgress = Math.min(100, prev + settings.progressPerSecond * delta);
        onProgress?.(newProgress);

        if (newProgress >= 100) {
          setWon(true);
          setTimeout(onComplete, 1500);
        }
        return newProgress;
      });

      // Move obstacles from RIGHT to LEFT
      setObstacles(prev => {
        return prev
          .map(obs => ({
            ...obs,
            x: obs.x - settings.obstacleSpeed * delta * 30, // Move LEFT
            y: obs.verticalSpeed
              ? Math.max(5, Math.min(GAME_HEIGHT - GROUND_HEIGHT - 10, obs.y + obs.verticalSpeed * delta * 20))
              : obs.y,
          }))
          .filter(obs => obs.x > -15); // Remove when off LEFT side
      });

      animationRef.current = requestAnimationFrame(gameLoop);
    };

    animationRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [moveDirection, settings, crashed, won, onComplete, onProgress]);

  // Collision detection
  useEffect(() => {
    if (crashed || won) return;

    // Sleigh is on the LEFT side of screen
    const sleighBox = {
      left: 5,
      right: 5 + SLEIGH_SIZE + 5, // Include reindeer
      top: sleighY,
      bottom: sleighY + SLEIGH_SIZE,
    };

    for (const obs of obstacles) {
      const obsBox = {
        left: obs.x,
        right: obs.x + obs.width,
        top: obs.y,
        bottom: obs.y + obs.height,
      };

      if (
        sleighBox.left < obsBox.right &&
        sleighBox.right > obsBox.left &&
        sleighBox.top < obsBox.bottom &&
        sleighBox.bottom > obsBox.top
      ) {
        setCrashed(true);
        setCrashCount(prev => prev + 1);

        const progressLoss = difficulty === 'hard' ? 20 : (difficulty === 'normal' ? 12 : 8);

        setTimeout(() => {
          setCrashed(false);
          setProgress(prev => Math.max(0, prev - progressLoss));
          setObstacles([]);
        }, 600);
        break;
      }
    }
  }, [sleighY, obstacles, crashed, won, difficulty]);

  return (
    <div
      ref={gameRef}
      className="w-full h-full relative overflow-hidden select-none cursor-pointer"
      style={{ backgroundColor: '#0a1628' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Stars */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(40)].map((_, i) => (
          <div
            key={i}
            className="absolute bg-white rounded-full"
            style={{
              left: `${(i * 17) % 100}%`,
              top: `${(i * 13) % 50}%`,
              width: `${1 + (i % 2)}px`,
              height: `${1 + (i % 2)}px`,
              opacity: 0.3 + (i % 5) * 0.15,
            }}
          />
        ))}
      </div>

      {/* Moon - top right */}
      <div
        className="absolute w-12 h-12 rounded-full"
        style={{
          right: '8%',
          top: '8%',
          background: 'radial-gradient(circle at 30% 30%, #fffde7, #ffd54f)',
          boxShadow: '0 0 40px rgba(255,253,231,0.5)',
        }}
      />

      {/* Ground */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{ height: `${GROUND_HEIGHT}%` }}
      >
        {/* Snow layer */}
        <div
          className="absolute top-0 left-0 right-0 h-4"
          style={{ background: 'linear-gradient(to bottom, #fff, #e8f4fc)' }}
        />
        {/* Ground */}
        <div
          className="absolute top-4 bottom-0 left-0 right-0"
          style={{ background: 'linear-gradient(to bottom, #1a472a, #0d2818)' }}
        />
        {/* Trees */}
        <div className="absolute top-5 left-0 right-0 flex justify-around">
          {[...Array(10)].map((_, i) => (
            <span
              key={i}
              className="text-green-900"
              style={{ fontSize: `${16 + (i % 3) * 6}px`, opacity: 0.6 }}
            >
              🌲
            </span>
          ))}
        </div>
      </div>

      {/* Houses in the distance (background, far right) */}
      <div
        className="absolute pointer-events-none"
        style={{
          right: '5%',
          bottom: `${GROUND_HEIGHT}%`,
          opacity: 0.4 + progress * 0.006,
          transform: `scale(${0.5 + progress * 0.005})`,
        }}
      >
        <div className="flex gap-2">
          <HouseIcon size={24} lit={progress > 80} />
          <HouseIcon size={20} lit={progress > 90} />
        </div>
        <p className="text-[8px] text-green-400 text-center mt-1 font-mono">
          {progress > 90 ? 'ALMOST THERE!' : 'DESTINATION'}
        </p>
      </div>

      {/* Obstacles - coming from right */}
      {obstacles.map(obs => (
        <ObstacleSprite key={obs.id} obstacle={obs} />
      ))}

      {/* SLEIGH - LEFT SIDE, facing RIGHT */}
      <div
        className={`absolute transition-[top] duration-75 ${crashed ? 'opacity-50' : ''}`}
        style={{
          left: '5%',
          top: `${sleighY}%`,
        }}
      >
        {/* Reindeer (in FRONT, to the RIGHT of sleigh) */}
        <div
          className="absolute text-2xl"
          style={{ left: '60px', top: '0px' }}
        >
          🦌
        </div>
        <div
          className="absolute text-xl"
          style={{ left: '85px', top: '5px' }}
        >
          🦌
        </div>

        {/* Reins */}
        <div
          className="absolute border-t-2 border-dashed border-yellow-700"
          style={{ left: '35px', top: '15px', width: '30px' }}
        />

        {/* Sleigh body */}
        <div
          className="relative"
          style={{ width: '50px', height: '30px' }}
        >
          {/* Sleigh base */}
          <div
            className="absolute bottom-0 w-full h-5 rounded-r-lg"
            style={{
              backgroundColor: '#b71c1c',
              boxShadow: '2px 2px 8px rgba(0,0,0,0.5)',
            }}
          />
          {/* Gold trim */}
          <div className="absolute bottom-5 w-full h-1 bg-yellow-600" />
          {/* Runner */}
          <div className="absolute bottom-0 w-full h-1 bg-yellow-800 rounded" />
          {/* Santa */}
          <div
            className="absolute text-2xl"
            style={{ top: '-8px', left: '10px' }}
          >
            🎅
          </div>
          {/* Gift bag */}
          <div
            className="absolute text-sm"
            style={{ top: '-2px', left: '0px' }}
          >
            🎁
          </div>
        </div>
      </div>

      {/* Progress Bar - TOP */}
      <div className="absolute top-3 left-3 right-3 h-5 bg-black/80 border-2 border-green-800 rounded-full overflow-hidden">
        <div
          className="h-full transition-all duration-200"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(to right, #166534, #22c55e, #4ade80)',
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs text-white font-mono font-bold drop-shadow-lg">
            {won ? '🎄 DELIVERED! 🎄' : `${Math.round(progress)}% to destination`}
          </span>
        </div>
      </div>

      {/* Crash counter */}
      {crashCount > 0 && (
        <div className="absolute top-10 right-3 text-xs text-red-400 font-mono bg-black/50 px-2 py-1 rounded">
          Crashes: {crashCount}
        </div>
      )}

      {/* Controls hint */}
      <div className="absolute bottom-1 left-0 right-0 text-center">
        <p className="text-[10px] text-white/60 font-mono">
          {won ? '🎅 Delivery complete!' : '↑↓ or W/S to fly • Tap top/bottom on mobile'}
        </p>
      </div>

      {/* Win overlay */}
      {won && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="text-center">
            <p className="text-6xl mb-4 animate-bounce">🎄</p>
            <p className="text-green-400 text-2xl font-mono font-bold">DELIVERY COMPLETE!</p>
            <p className="text-green-300 text-sm mt-2 animate-pulse">Loading your story...</p>
          </div>
        </div>
      )}

      {/* Crash overlay */}
      {crashed && (
        <div className="absolute inset-0 bg-red-900/60 flex items-center justify-center z-50">
          <div className="text-center">
            <p className="text-4xl">💥</p>
            <p className="text-red-200 text-lg font-mono mt-2">CRASH!</p>
            <p className="text-red-300 text-xs">
              -{difficulty === 'hard' ? 20 : (difficulty === 'normal' ? 12 : 8)}%
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Small house icon for background
const HouseIcon: React.FC<{ size: number; lit: boolean }> = ({ size, lit }) => (
  <div style={{ width: size, height: size * 1.2 }}>
    <div
      style={{
        width: 0,
        height: 0,
        borderLeft: `${size/2}px solid transparent`,
        borderRight: `${size/2}px solid transparent`,
        borderBottom: `${size/2}px solid #5D4037`,
      }}
    />
    <div
      style={{
        width: size,
        height: size * 0.7,
        backgroundColor: '#795548',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '20%',
          left: '30%',
          width: '40%',
          height: '40%',
          backgroundColor: lit ? '#FFEB3B' : '#4FC3F7',
          boxShadow: lit ? '0 0 10px #FFEB3B' : 'none',
        }}
      />
    </div>
  </div>
);

const ObstacleSprite: React.FC<{ obstacle: Obstacle }> = ({ obstacle }) => {
  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${obstacle.x}%`,
    top: `${obstacle.y}%`,
    fontSize: '28px',
    transition: 'top 0.1s linear',
  };

  switch (obstacle.type) {
    case 'cloud':
      return <div style={baseStyle}>☁️</div>;
    case 'bird':
      return <div style={baseStyle}>🦅</div>;
    case 'snowflake':
      return <div style={{...baseStyle, animation: 'spin 2s linear infinite'}}>❄️</div>;
    case 'chimney':
      return (
        <div style={{...baseStyle, fontSize: '20px'}}>
          <div className="flex flex-col items-center">
            <span className="text-gray-500 text-xs animate-pulse">💨</span>
            <div className="w-6 h-10 bg-red-900 border-t-4 border-red-950" />
          </div>
        </div>
      );
    case 'plane':
      return <div style={{...baseStyle, fontSize: '32px'}}>✈️</div>;
    case 'ufo':
      return <div style={{...baseStyle, fontSize: '28px', animation: 'pulse 1s infinite'}}>🛸</div>;
    default:
      return null;
  }
};

export default SleighRideGame;
