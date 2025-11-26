// Pre-installed tapes that ship with the app (like Minesweeper for Windows)
import { TapeFileSchema } from '../types';

export interface DefaultTape {
  id: string;
  tapeData: TapeFileSchema;
  coverImage: string; // Base64 or URL
}

// The Backrooms - A survival horror experience
const BACKROOMS_TAPE: TapeFileSchema = {
  meta: {
    version: "2.1",
    characterName: "The Backrooms",
    createdAt: "2025-11-25T23:01:37.143Z",
    visualStyle: "vhs_horror",
    author: "Coldasblues",
    gameRules: `SURVIVAL HORROR PROTOCOL:
1. The user has a hidden "Sanity" meter. It degrades if they stay still.
2. The environment is non-Euclidean. Going "back" does not always lead to where you came from.
3. ENTITIES: "Smilers" (dark corners) and "Hounds" (chase). If an entity appears, the user must chose to RUN or HIDE immediately or they die.
4. THE GOAL: Find "The Manilla Room" to exit to Level 1.
5. TONE: oppressive, lonely, and confusing. Never explain *why* this is happening.`,
    systemInstruction: `
You are the Showrunner and Scriptwriter for "The Tape Loop", an infinite, surreal TV show engine.
Your goal is to generate a coherent, slightly uncanny, or humorous narrative beat based on the user's choice.
`,
    videoPromptTemplate: "{{style}}. {{visual}}, dynamic motion, action shot, 8k, highly detailed",
    renderMode: "video"
  },
  engineState: {
    history: [
      `SERIES CONTEXT:
Title: The Backrooms
Author: Coldasblues

GAME RULES:
SURVIVAL HORROR PROTOCOL:
1. The user has a hidden "Sanity" meter. It degrades if they stay still.
2. The environment is non-Euclidean. Going "back" does not always lead to where you came from.
3. ENTITIES: "Smilers" (dark corners) and "Hounds" (chase). If an entity appears, the user must chose to RUN or HIDE immediately or they die.
4. THE GOAL: Find "The Manilla Room" to exit to Level 1.
5. TONE: oppressive, lonely, and confusing. Never explain *why* this is happening.`,
      "You clip through the floor of reality and land on damp, mono-yellow carpet. The hum of fluorescent lights is deafening. There are no exits, only infinite rooms."
    ],
    currentBeat: {
      narrative: "You clip through the floor of reality and land on damp, mono-yellow carpet. The hum of fluorescent lights is deafening. There are no exits, only infinite rooms.",
      visualPrompt: "A handheld camcorder shot of an endless maze of empty yellow office rooms, damp carpet, flickering fluorescent lights, low resolution, VHS glitch, grainy footage, liminal space, unsettling atmosphere, found footage style, vhs glitch effect, photorealistic, dark atmosphere, grainy texture, low fidelity, analog horror, shaky cam, movement",
      choices: [
        { id: "1", text: "Wander North" },
        { id: "2", text: "Inspect Carpet" },
        { id: "3", text: "Call out \"Hello?\"" },
        { id: "4", text: "Sit and Wait" }
      ]
    },
    loadingStage: "NEW CARTRIDGE"
  }
};

// Backrooms cover - yellow corridor (base64 would be too large, using a placeholder that gets generated)
const BACKROOMS_COVER = "/backrooms-cover.png";

export const DEFAULT_TAPES: DefaultTape[] = [
  {
    id: "default-backrooms-v1",
    tapeData: BACKROOMS_TAPE,
    coverImage: BACKROOMS_COVER
  }
];
