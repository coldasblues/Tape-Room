// src/games/components/MatrixRain.tsx
import React, { useEffect, useState, useMemo } from 'react';
import { GameComponentProps } from '../registry';

interface RainDrop {
  id: number;
  x: number;
  chars: string[];
  speed: number;
  headY: number;
  length: number;
}

const MATRIX_CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF';

const MatrixRain: React.FC<GameComponentProps> = ({
  difficulty,
  theme,
  onComplete,
}) => {
  const [drops, setDrops] = useState<RainDrop[]>([]);
  const [idCounter, setIdCounter] = useState(0);

  const density = useMemo(() => ({
    chill: { columns: 15, speed: 0.3 },
    normal: { columns: 25, speed: 0.5 },
    hard: { columns: 40, speed: 0.8 },
  }[difficulty]), [difficulty]);

  function createDrop(id: number, randomY: boolean): RainDrop {
    const length = 8 + Math.floor(Math.random() * 15);
    const chars: string[] = [];
    for (let i = 0; i < length; i++) {
      chars.push(MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)]);
    }

    return {
      id,
      x: (id / density.columns) * 100 + Math.random() * (100 / density.columns),
      chars,
      speed: density.speed + Math.random() * 0.3,
      headY: randomY ? Math.random() * 100 - 50 : -length * 2,
      length,
    };
  }

  // Initialize drops
  useEffect(() => {
    const initial: RainDrop[] = [];
    for (let i = 0; i < density.columns; i++) {
      initial.push(createDrop(i, true));
    }
    setDrops(initial);
    setIdCounter(density.columns);
  }, [density.columns]);

  // Animation loop
  useEffect(() => {
    let animationId: number;

    const animate = () => {
      setDrops(prevDrops =>
        prevDrops.map(drop => {
          const newHeadY = drop.headY + drop.speed;

          if (newHeadY - drop.length > 100) {
            return createDrop(drop.id, false);
          }

          const newChars = [...drop.chars];
          if (Math.random() > 0.95) {
            const idx = Math.floor(Math.random() * newChars.length);
            newChars[idx] = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
          }

          return { ...drop, headY: newHeadY, chars: newChars };
        })
      );
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <div
      className="w-full h-full relative overflow-hidden font-mono"
      style={{ backgroundColor: '#000' }}
    >
      {/* Rain columns */}
      {drops.map(drop => (
        <div
          key={drop.id}
          className="absolute top-0 flex flex-col items-center"
          style={{
            left: `${drop.x}%`,
            transform: `translateY(${drop.headY}%)`,
          }}
        >
          {drop.chars.map((char, i) => {
            const distFromHead = i;
            const opacity = Math.max(0, 1 - distFromHead / drop.length);
            const isHead = i === 0;

            return (
              <span
                key={i}
                className="leading-none"
                style={{
                  color: isHead ? '#fff' : '#00ff00',
                  opacity: isHead ? 1 : opacity * 0.8,
                  fontSize: '14px',
                  textShadow: isHead
                    ? '0 0 10px #fff, 0 0 20px #0f0'
                    : `0 0 ${5 * opacity}px #0f0`,
                }}
              >
                {char}
              </span>
            );
          })}
        </div>
      ))}

      {/* Overlay gradient for depth */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.5) 100%)',
        }}
      />

      {/* Loading text */}
      <div className="absolute bottom-4 left-0 right-0 text-center">
        <p className="text-green-500/80 text-sm font-mono tracking-widest">
          [ DECRYPTING NARRATIVE... ]
        </p>
      </div>

      {/* Scanlines */}
      <div
        className="absolute inset-0 pointer-events-none opacity-10"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.5) 2px, rgba(0,0,0,0.5) 4px)',
        }}
      />
    </div>
  );
};

export default MatrixRain;
