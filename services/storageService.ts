



import { get, set } from 'idb-keyval';
import { StoredTape, AppSettings } from '../types';
import { ANIMATION_STYLES, VIDEO_MODELS } from '../constants';
import { DEFAULT_TAPES } from '../data/defaultTapes';

const LIBRARY_KEY = 'living-tv-library';
const SETTINGS_KEY = 'living-tv-settings';
const SEEDED_KEY = 'living-tv-seeded';

export const saveTapeToLibrary = async (tape: StoredTape): Promise<void> => {
  const library = (await get<StoredTape[]>(LIBRARY_KEY)) || [];
  
  // Check if tape already exists by ID (update it)
  const index = library.findIndex((t) => t.id === tape.id);
  if (index >= 0) {
    library[index] = tape;
  } else {
    // Add to the beginning
    library.unshift(tape);
  }
  
  await set(LIBRARY_KEY, library);
};

export const getLibrary = async (): Promise<StoredTape[]> => {
  // Seed default tapes on first run
  await seedDefaultTapes();
  return (await get<StoredTape[]>(LIBRARY_KEY)) || [];
};

// Seeds the library with pre-installed tapes (runs once)
const seedDefaultTapes = async (): Promise<void> => {
  const alreadySeeded = await get<boolean>(SEEDED_KEY);
  if (alreadySeeded) return;

  console.log('[System] Seeding default tapes...');

  const library = (await get<StoredTape[]>(LIBRARY_KEY)) || [];

  for (const defaultTape of DEFAULT_TAPES) {
    // Skip if already exists
    if (library.some(t => t.id === defaultTape.id)) continue;

    // Fetch cover image and convert to base64
    let imgBase64 = '';
    try {
      const response = await fetch(defaultTape.coverImage);
      const blob = await response.blob();
      imgBase64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.warn('[System] Failed to load cover for', defaultTape.id);
    }

    const storedTape: StoredTape = {
      id: defaultTape.id,
      characterName: defaultTape.tapeData.meta.characterName,
      timestamp: Date.now(),
      imgBase64,
      data: defaultTape.tapeData
    };

    library.push(storedTape);
  }

  await set(LIBRARY_KEY, library);
  await set(SEEDED_KEY, true);
  console.log('[System] Default tapes seeded!');
};

export const deleteTapeFromLibrary = async (id: string): Promise<void> => {
  const library = (await get<StoredTape[]>(LIBRARY_KEY)) || [];
  const newLibrary = library.filter((t) => t.id !== id);
  await set(LIBRARY_KEY, newLibrary);
};

export const clearLibrary = async (): Promise<void> => {
  await set(LIBRARY_KEY, []);
};

// --- Settings Management ---

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  falKey: '',
  falModel: 'fal-ai/minimax/video-01',
  falImageModel: 'fal-ai/flux-pro/v1.1',
  useFalForImages: false,
  useFalForVideo: false,
  visualStyle: 'claymation',
  videoModel: 'fast',
  openRouterModel: 'google/gemini-2.0-flash-001', // Default Fallback
  selectedModel: undefined
};

export const getSettings = async (): Promise<AppSettings> => {
  const stored = await get<AppSettings>(SETTINGS_KEY);
  if (!stored) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...stored };
};

export const saveSettings = async (settings: AppSettings): Promise<void> => {
  await set(SETTINGS_KEY, settings);
  // Also sync API key to localStorage for legacy/geminiService compatibility if needed,
  // though ideally we switch to using this settings object everywhere.
  if (settings.apiKey) {
    localStorage.setItem("GEMINI_API_KEY", settings.apiKey);
  }
};
