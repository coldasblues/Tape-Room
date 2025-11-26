// src/games/components/FallingSnow.tsx
import React, { useEffect, useState, useMemo } from 'react';
import { GameComponentProps } from '../registry';

interface Snowflake {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  opacity: number;
  wobble: number;
  char: string;
}

const SNOWFLAKE_CHARS = ['❄', '❅', '❆', '✦', '✧', '·', '•'];

const FallingSnow: React.FC<GameComponentProps> = ({
  difficulty,
  theme,
  onComplete,
}) => {
  const [snowflakes, setSnowflakes] = useState<Snowflake[]>([]);
  const [idCounter, setIdCounter] = useState(0);

  const density = useMemo(() => ({
    chill: { count: 30, spawnRate: 300 },
    normal: { count: 60, spawnRate: 150 },
    hard: { count: 100, spawnRate: 80 },
  }[difficulty]), [difficulty]);

  // Spawn initial snowflakes
  useEffect(() => {
    const initial: Snowflake[] = [];
    for (let i = 0; i < density.count; i++) {
      initial.push(createSnowflake(i, true));
    }
    setSnowflakes(initial);
    setIdCounter(density.count);
  }, [density.count]);

  // Continuously spawn new snowflakes
  useEffect(() => {
    const interval = setInterval(() => {
      setIdCounter(prev => {
        const newId = prev + 1;
        setSnowflakes(flakes => [...flakes.slice(-density.count), createSnowflake(newId, false)]);
        return newId;
      });
    }, density.spawnRate);

    return () => clearInterval(interval);
  }, [density]);

  // Animation loop
  useEffect(() => {
    let animationId: number;

    const animate = () => {
      setSnowflakes(flakes =>
        flakes.map(flake => ({
          ...flake,
          y: (flake.y || 0) + flake.speed,
          x: flake.x + Math.sin((flake.y || 0) * 0.02 + flake.wobble) * 0.3,
        })).filter(flake => (flake.y || 0) < 110)
      );
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, []);

  function createSnowflake(id: number, randomY: boolean): Snowflake {
    return {
      id,
      x: Math.random() * 100,
      y: randomY ? Math.random() * 100 : -5,
      size: 8 + Math.random() * 16,
      speed: 0.2 + Math.random() * 0.5,
      opacity: 0.3 + Math.random() * 0.7,
      wobble: Math.random() * Math.PI * 2,
      char: SNOWFLAKE_CHARS[Math.floor(Math.random() * SNOWFLAKE_CHARS.length)],
    };
  }

  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{
        background: 'linear-gradient(to bottom, #0a1628, #1a2744, #0d1f3c)',
      }}
    >
      {/* Northern lights effect */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(100,200,150,0.3) 0%, transparent 60%)',
          animation: 'aurora 8s ease-in-out infinite',
        }}
      />

      {/* Moon */}
      <div
        className="absolute rounded-full"
        style={{
          width: '60px',
          height: '60px',
          right: '15%',
          top: '10%',
          background: 'radial-gradient(circle at 30% 30%, #fffde7, #ffd54f)',
          boxShadow: '0 0 40px rgba(255,253,231,0.4)',
        }}
      />

      {/* Stars */}
      {[...Array(15)].map((_, i) => (
        <div
          key={`star-${i}`}
          className="absolute w-1 h-1 bg-white rounded-full"
          style={{
            left: `${10 + Math.random() * 80}%`,
            top: `${5 + Math.random() * 40}%`,
            opacity: 0.5 + Math.random() * 0.5,
            animation: `twinkle ${2 + Math.random() * 3}s ease-in-out infinite`,
            animationDelay: `${Math.random() * 2}s`,
          }}
        />
      ))}

      {/* Snowflakes */}
      {snowflakes.map(flake => (
        <div
          key={flake.id}
          className="absolute pointer-events-none select-none"
          style={{
            left: `${flake.x}%`,
            top: `${flake.y || 0}%`,
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
            color: '#fff',
            textShadow: '0 0 5px rgba(255,255,255,0.5)',
            transform: `rotate(${flake.wobble * 50}deg)`,
          }}
        >
          {flake.char}
        </div>
      ))}

      {/* Ground snow */}
      <div
        className="absolute bottom-0 left-0 right-0 h-16"
        style={{
          background: 'linear-gradient(to top, #fff 0%, #e8f4ff 50%, transparent 100%)',
        }}
      />

      {/* Pine trees silhouette */}
      <div className="absolute bottom-12 left-0 right-0 flex justify-around opacity-30">
        {[...Array(7)].map((_, i) => (
          <div
            key={i}
            className="text-green-900"
            style={{
              fontSize: `${30 + Math.random() * 40}px`,
              transform: `translateY(${Math.random() * 10}px)`,
            }}
          >
            🌲
          </div>
        ))}
      </div>

      {/* Loading text */}
      <div className="absolute bottom-4 left-0 right-0 text-center">
        <p className="text-white/60 text-sm font-mono tracking-wider">
          Preparing your story...
        </p>
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes aurora {
          0%, 100% { opacity: 0.1; transform: translateX(-10%); }
          50% { opacity: 0.25; transform: translateX(10%); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default FallingSnow;
