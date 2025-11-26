



export interface Choice {
  id: string;
  text: string;
}

export interface StoryBeat {
  narrative: string;
  visualPrompt: string; // Used for the next video generation
  choices: Choice[];
}

export interface GameState {
  videoUrl: string | null;
  currentBeat: StoryBeat | null;
  lastFrameBase64: string | null; // The "Tape" logic
  isLoading: boolean;
  loadingStage: string; // 'Writing Script' | 'Filming Scene' | 'Ready'
  history: string[]; // Keep track of narrative for context
}

// Loading Experience Configuration
export interface LoadingExperience {
  type: 'none' | 'animation' | 'minigame';
  gameId?: string;              // 'sleigh_ride', 'falling_snow', etc.
  difficulty?: 'chill' | 'normal' | 'hard';
  requireCompletion?: boolean;  // Must finish game to see video?
  theme?: string;               // Visual theme override
}

// The Schema compatible with CLI Factory tools
export interface TapeFileSchema {
  meta: {
    version: string;
    characterName: string;
    createdAt?: string;
    visualStyle?: string; // Persist the art style (e.g. 'vintage_anime')
    author?: string;      // Creator Name
    gameRules?: string;   // "No-Code" Logic Injection (e.g. "This is a horror game")
    systemInstruction?: string; // Overrides the narrative personality
    videoPromptTemplate?: string; // Overrides how video prompts are constructed
    renderMode?: 'video' | 'slideshow'; // Preferred render mode for this tape
    loadingExperience?: LoadingExperience; // Mini-game or animation during loading
  };
  engineState: {
    history: string[];
    currentBeat: StoryBeat | null;
    loadingStage?: string;
  };
}

export interface StoredTape {
  id: string;
  characterName: string;
  timestamp: number;
  imgBase64: string;
  data: TapeFileSchema;
}

export interface AppSettings {
  apiKey: string;
  falKey?: string; // Optional key for Fal.ai
  falModel: string; // Selected Fal video model endpoint
  falImageModel?: string; // Selected Fal image model endpoint
  useFalForImages?: boolean; // Prefer Fal.ai for image generation
  useFalForVideo?: boolean; // Prefer Fal.ai for video generation
  visualStyle: string; // Key from ANIMATION_STYLES (Fallback only)
  videoModel: string;  // Key from VIDEO_MODELS
  openRouterModel: string; // Custom model ID for OpenRouter
  selectedModel?: string; // Currently selected model ID for capability checking
  globalRenderMode?: 'video' | 'slideshow'; // Global render mode override
}

export interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
}