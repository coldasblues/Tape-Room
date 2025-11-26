// src/games/registry.ts
// Registry of available loading screen games and animations

import { ComponentType } from 'react';
import SleighRideGame from './components/SleighRideGame';
import FallingSnow from './components/FallingSnow';
import MatrixRain from './components/MatrixRain';
import EnhancedStatic from './components/EnhancedStatic';

export interface GameConfig {
  id: string;
  name: string;
  description: string;
  themes: string[];           // Which visual themes this game supports
  isPassive: boolean;         // true = animation only, false = interactive game
  component: ComponentType<GameComponentProps> | null;  // null until implemented
  icon?: string;              // Emoji for UI display
}

export interface GameComponentProps {
  difficulty: 'chill' | 'normal' | 'hard';
  theme: string;
  onComplete: () => void;     // Called when game finished / player wins
  onProgress?: (percent: number) => void;  // Optional progress updates
}

export const GAME_REGISTRY: Record<string, GameConfig> = {
  // === INTERACTIVE GAMES ===
  sleigh_ride: {
    id: 'sleigh_ride',
    name: 'Sleigh Ride',
    description: 'Fly Santa to the next house - dodge obstacles!',
    themes: ['christmas'],
    isPassive: false,
    component: SleighRideGame,
    icon: '🛷',
  },
  memory_match: {
    id: 'memory_match',
    name: 'Memory Match',
    description: 'Find matching pairs of cards',
    themes: ['christmas', 'horror', 'scifi', 'default'],
    isPassive: false,
    component: null,  // Will be: MemoryMatchGame
    icon: '🃏',
  },
  reaction_test: {
    id: 'reaction_test',
    name: 'Quick Reflex',
    description: 'Tap when the screen changes color',
    themes: ['default'],
    isPassive: false,
    component: null,  // Will be: ReactionGame
    icon: '⚡',
  },
  simon_says: {
    id: 'simon_says',
    name: 'Simon Says',
    description: 'Repeat the pattern sequence',
    themes: ['default', 'scifi'],
    isPassive: false,
    component: null,
    icon: '🔴',
  },

  // === PASSIVE ANIMATIONS (no interaction) ===
  falling_snow: {
    id: 'falling_snow',
    name: 'Snowfall',
    description: 'Relaxing snow animation',
    themes: ['christmas'],
    isPassive: true,
    component: FallingSnow,
    icon: '❄️',
  },
  static_enhanced: {
    id: 'static_enhanced',
    name: 'Retro Static',
    description: 'Enhanced CRT static with interference',
    themes: ['default', 'horror'],
    isPassive: true,
    component: EnhancedStatic,
    icon: '📺',
  },
  matrix_rain: {
    id: 'matrix_rain',
    name: 'Matrix Rain',
    description: 'Falling code animation',
    themes: ['scifi', 'default'],
    isPassive: true,
    component: MatrixRain,
    icon: '💚',
  },
};

// Helper functions
export const getGamesByTheme = (theme: string): GameConfig[] => {
  return Object.values(GAME_REGISTRY).filter(
    game => game.themes.includes(theme) || game.themes.includes('default')
  );
};

export const getInteractiveGames = (): GameConfig[] => {
  return Object.values(GAME_REGISTRY).filter(game => !game.isPassive);
};

export const getPassiveAnimations = (): GameConfig[] => {
  return Object.values(GAME_REGISTRY).filter(game => game.isPassive);
};

export const getGameById = (id: string): GameConfig | undefined => {
  return GAME_REGISTRY[id];
};
