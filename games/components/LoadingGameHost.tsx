// src/games/components/LoadingGameHost.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { TapeFileSchema } from '../../types';
import { GAME_REGISTRY, getGameById } from '../registry';

interface LoadingGameHostProps {
  tapeConfig?: TapeFileSchema['meta']['loadingExperience'];
  onGameComplete: () => void;
  isVideoReady: boolean;
  loadingStage: string;
}

const LoadingGameHost: React.FC<LoadingGameHostProps> = ({
  tapeConfig,
  onGameComplete,
  isVideoReady,
  loadingStage,
}) => {
  const [gameCompleted, setGameCompleted] = useState(false);
  const [gameProgress, setGameProgress] = useState(0);

  // Get game config from registry
  const gameConfig = tapeConfig?.gameId ? getGameById(tapeConfig.gameId) : null;
  const GameComponent = gameConfig?.component;

  // Handle game completion
  const handleGameComplete = useCallback(() => {
    setGameCompleted(true);
    // Auto-transition after brief celebration
    setTimeout(onGameComplete, 1500);
  }, [onGameComplete]);

  // Handle game progress updates
  const handleGameProgress = useCallback((percent: number) => {
    setGameProgress(percent);
  }, []);

  // Auto-continue if passive animation and video ready
  useEffect(() => {
    if (isVideoReady && tapeConfig?.type === 'animation') {
      const timer = setTimeout(onGameComplete, 800);
      return () => clearTimeout(timer);
    }
  }, [isVideoReady, tapeConfig, onGameComplete]);

  // Auto-continue if no config
  useEffect(() => {
    if (isVideoReady && (!tapeConfig || tapeConfig.type === 'none')) {
      const timer = setTimeout(onGameComplete, 500);
      return () => clearTimeout(timer);
    }
  }, [isVideoReady, tapeConfig, onGameComplete]);

  // === RENDER: No config or type 'none' -> Enhanced Static ===
  if (!tapeConfig || tapeConfig.type === 'none') {
    return (
      <div className="w-full h-full relative bg-black overflow-hidden">
        <EnhancedStatic />
        <LoadingOverlay stage={loadingStage} isReady={isVideoReady} />
      </div>
    );
  }

  // === RENDER: Game Component Available ===
  if (GameComponent) {
    const isMinigame = tapeConfig.type === 'minigame';
    const showSkipButton = isVideoReady && isMinigame && !gameCompleted;

    return (
      <div className="w-full h-full relative bg-black overflow-hidden">
        <GameComponent
          difficulty={tapeConfig.difficulty || 'normal'}
          theme={tapeConfig.theme || 'default'}
          onComplete={handleGameComplete}
          onProgress={handleGameProgress}
        />

        {/* Skip Button - Shows when video ready but game not complete */}
        {showSkipButton && (
          <button
            onClick={onGameComplete}
            className="absolute top-14 right-2 z-50 bg-black/80 border-2 border-yellow-600 hover:border-yellow-400 text-yellow-500 hover:text-yellow-300 px-4 py-2 rounded font-mono text-sm transition-all duration-200 animate-pulse hover:animate-none"
          >
            SKIP TO NEXT SCENE {'>>'}
          </button>
        )}

        {/* Status Bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-black/90 border-t-2 border-green-900 p-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-green-700">{loadingStage}</span>

            {/* Video Status */}
            {!isVideoReady && (
              <span className="text-yellow-600 animate-pulse flex items-center gap-2">
                <span className="w-2 h-2 bg-yellow-600 rounded-full animate-ping" />
                RENDERING VIDEO...
              </span>
            )}

            {/* Video Ready - Game Required */}
            {isVideoReady && isMinigame && !gameCompleted && (
              <span className="text-green-400 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                VIDEO READY - Reach the goal or skip!
              </span>
            )}

            {/* Game Completed */}
            {gameCompleted && (
              <span className="text-green-400 animate-pulse">
                LOADING YOUR STORY...
              </span>
            )}
          </div>
        </div>

        {/* Game Completed Overlay */}
        {gameCompleted && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-40 pointer-events-none">
            <div className="text-green-500 text-center font-mono">
              <p className="text-3xl mb-2">NICE!</p>
              <p className="text-sm text-green-400 animate-pulse">
                Loading your story...
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // === RENDER: Game selected but not implemented yet ===
  return (
    <div className="w-full h-full relative bg-black overflow-hidden">
      <EnhancedStatic />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-black/80 border border-green-900 p-6 text-center font-mono">
          <p className="text-green-700 text-xs mb-2">SELECTED GAME</p>
          <p className="text-green-400 text-lg mb-1">
            {gameConfig?.icon} {gameConfig?.name || tapeConfig.gameId}
          </p>
          <p className="text-yellow-600 text-xs">
            Coming Soon - Using static screen
          </p>
        </div>
      </div>
      <LoadingOverlay stage={loadingStage} isReady={isVideoReady} />
      {isVideoReady && (
        <button
          onClick={onGameComplete}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-green-900/80 hover:bg-green-800 text-green-300 font-mono text-sm px-6 py-2 rounded border border-green-700 animate-pulse hover:animate-none transition-all"
        >
          CONTINUE TO STORY {'>>'}
        </button>
      )}
    </div>
  );
};

// === Sub-Components ===

const EnhancedStatic: React.FC = () => (
  <div className="absolute inset-0 opacity-30">
    {/* CSS-based static noise effect */}
    <div
      className="w-full h-full"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        animation: 'staticNoise 0.1s infinite',
      }}
    />
    {/* Scan lines */}
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)',
      }}
    />
    <style>{`
      @keyframes staticNoise {
        0%, 100% { transform: translate(0, 0); }
        25% { transform: translate(-1px, 1px); }
        50% { transform: translate(1px, -1px); }
        75% { transform: translate(-1px, -1px); }
      }
    `}</style>
  </div>
);

const LoadingOverlay: React.FC<{ stage: string; isReady: boolean }> = ({ stage, isReady }) => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
    <div className="text-center font-mono">
      <p className={`text-lg ${isReady ? 'text-green-400' : 'text-green-700'}`}>
        {isReady ? 'READY' : stage}
      </p>
      {!isReady && (
        <div className="mt-4 w-48 h-1 bg-green-900/50 rounded overflow-hidden">
          <div
            className="h-full bg-green-500 animate-pulse"
            style={{ width: '60%' }}
          />
        </div>
      )}
    </div>
  </div>
);

export default LoadingGameHost;
