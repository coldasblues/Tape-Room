// src/games/components/EnhancedStatic.tsx
import React, { useEffect, useState } from 'react';
import { GameComponentProps } from '../registry';

const EnhancedStatic: React.FC<GameComponentProps> = ({
  difficulty,
  theme,
  onComplete,
}) => {
  const [glitchText, setGlitchText] = useState('TUNING...');
  const [interference, setInterference] = useState(0);

  // Randomly change text
  useEffect(() => {
    const texts = [
      'TUNING...',
      'SIGNAL LOST',
      'STAND BY',
      'PLEASE WAIT',
      'ADJUSTING...',
      'NO SIGNAL',
      'SEARCHING...',
      theme === 'horror' ? 'CAN YOU SEE ME?' : 'LOADING...',
      theme === 'horror' ? 'BEHIND YOU' : 'ALMOST THERE',
    ];

    const interval = setInterval(() => {
      setGlitchText(texts[Math.floor(Math.random() * texts.length)]);
      setInterference(Math.random());
    }, 2000 + Math.random() * 3000);

    return () => clearInterval(interval);
  }, [theme]);

  const isHorror = theme === 'horror';

  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ backgroundColor: '#111' }}
    >
      {/* Animated static noise */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          opacity: 0.15 + interference * 0.2,
          animation: 'staticShift 0.1s infinite',
        }}
      />

      {/* Horizontal interference lines */}
      {interference > 0.7 && (
        <div
          className="absolute left-0 right-0 h-8 bg-white/10"
          style={{
            top: `${Math.random() * 80}%`,
            animation: 'interferenceSlide 0.2s linear',
          }}
        />
      )}

      {/* Vertical hold issue (horror only) */}
      {isHorror && interference > 0.5 && (
        <div
          className="absolute inset-0"
          style={{
            transform: `translateY(${Math.sin(Date.now() * 0.01) * 5}px)`,
          }}
        />
      )}

      {/* Scanlines */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.4) 2px, rgba(0,0,0,0.4) 4px)',
        }}
      />

      {/* CRT vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.8) 100%)',
        }}
      />

      {/* Channel display */}
      <div className="absolute top-4 right-4 font-mono text-lg">
        <span className={isHorror ? 'text-red-500' : 'text-green-500'}>
          CH-03
        </span>
      </div>

      {/* Center text */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`text-2xl font-mono tracking-widest ${isHorror ? 'text-red-500' : 'text-gray-400'}`}
          style={{
            textShadow: isHorror
              ? '0 0 10px rgba(255,0,0,0.5), 2px 2px 0 rgba(0,255,255,0.3), -2px -2px 0 rgba(255,0,255,0.3)'
              : '0 0 10px rgba(255,255,255,0.3)',
            animation: interference > 0.8 ? 'textGlitch 0.1s infinite' : 'none',
          }}
        >
          {glitchText}
        </div>
      </div>

      {/* Bottom timestamp */}
      <div className="absolute bottom-4 left-4 font-mono text-xs text-gray-600">
        {new Date().toLocaleTimeString()}
      </div>

      {/* Horror-specific: Subliminal flash */}
      {isHorror && interference > 0.9 && (
        <div
          className="absolute inset-0 bg-red-900/20 flex items-center justify-center"
          style={{ animation: 'flash 0.1s' }}
        >
          <span className="text-6xl">👁</span>
        </div>
      )}

      <style>{`
        @keyframes staticShift {
          0% { transform: translate(0, 0); }
          25% { transform: translate(-1px, 1px); }
          50% { transform: translate(1px, -1px); }
          75% { transform: translate(-1px, -1px); }
          100% { transform: translate(0, 0); }
        }
        @keyframes interferenceSlide {
          from { transform: translateY(-100%); }
          to { transform: translateY(100vh); }
        }
        @keyframes textGlitch {
          0% { transform: translate(0); }
          20% { transform: translate(-2px, 2px); }
          40% { transform: translate(2px, -2px); }
          60% { transform: translate(-2px, -2px); }
          80% { transform: translate(2px, 2px); }
          100% { transform: translate(0); }
        }
        @keyframes flash {
          0%, 100% { opacity: 0; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default EnhancedStatic;
