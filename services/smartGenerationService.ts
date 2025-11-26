/**
 * Smart Generation Routing Service
 * Routes image/video generation to the best available service
 */

import { GoogleGenAI, SafetyFilterLevel } from '@google/genai';
import { generateFalImage } from './falService';
import { getSettings } from './storageService';
import { verifyAPIKey } from './apiVerificationService';

/**
 * Smart image generation that routes to the best available service
 * Priority:
 * 1. Primary API (Gemini) if capable and preference not set
 * 2. Fal.ai if preference set or primary fails
 */
export const smartGenerateImage = async (prompt: string): Promise<string> => {
  console.log('🎨 Smart Image Generation Starting...');
  console.log('Prompt:', prompt);

  const settings = await getSettings();
  console.log('Settings loaded:', settings);

  // Verify primary API capabilities
  const verification = await verifyAPIKey(settings.apiKey, settings.selectedModel);

  // Decision logic
  const useFal = settings.useFalForImages || !verification.capabilities.image;

  console.log('📊 Generation Strategy:');
  console.log('- Primary API can generate images:', verification.capabilities.image);
  console.log('- User prefers Fal.ai:', settings.useFalForImages);
  console.log('- Decision: Use', useFal ? 'Fal.ai' : verification.provider);

  // Route 1: Use Fal.ai (preferred or required)
  if (useFal) {
    if (!settings.falKey) {
      throw new Error('Fal.ai key required for image generation. Please add it in SYSTEM settings.');
    }
    console.log('🎨 Generating with Fal.ai...');
    return await generateFalImage(prompt, settings.falKey, settings.falImageModel);
  }

  // Route 2: Use Gemini
  if (verification.provider === 'gemini') {
    console.log('🎨 Generating with Gemini Imagen...');
    try {
      return await generateGeminiImage(prompt, settings.apiKey);
    } catch (error: any) {
      console.error('Gemini image generation failed:', error);

      // Fallback to Fal.ai if available
      if (settings.falKey) {
        console.log('🔄 Falling back to Fal.ai...');
        return await generateFalImage(prompt, settings.falKey, settings.falImageModel);
      }

      throw new Error('Image generation failed: ' + error.message);
    }
  }

  // Route 3: Primary API doesn't support images
  throw new Error('No image generation service available. Please configure Gemini or Fal.ai.');
};

/**
 * Generate image using Gemini's Imagen
 */
const generateGeminiImage = async (prompt: string, apiKey: string): Promise<string> => {
  console.log('[Gemini] Initializing image generation...');
  const ai = new GoogleGenAI({ apiKey });

  try {
    // Use Imagen 3 for image generation
    const result = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        aspectRatio: '3:4', // Portrait for cartridge covers
        safetyFilterLevel: SafetyFilterLevel.BLOCK_ONLY_HIGH,
      }
    });

    console.log('[Gemini] Response received:', result);

    if (!result.generatedImages || result.generatedImages.length === 0) {
      throw new Error('No images returned from Gemini');
    }

    const generatedImage = result.generatedImages[0];

    // Check if image was filtered
    if (generatedImage.raiFilteredReason) {
      throw new Error(`Image filtered by safety: ${generatedImage.raiFilteredReason}`);
    }

    if (!generatedImage.image) {
      throw new Error('No image data in response');
    }

    const image = generatedImage.image;

    // Gemini Image can have different formats
    // Try to get the image data (imageBytes is base64, or gcsUri)
    if (image.imageBytes) {
      console.log('[Gemini] Returning base64 encoded image');
      return `data:image/png;base64,${image.imageBytes}`;
    }

    if (image.gcsUri) {
      console.log('[Gemini] Returning GCS URI:', image.gcsUri);
      return image.gcsUri;
    }

    console.error('[Gemini] Image object:', image);
    throw new Error('Unexpected image format from Gemini');

  } catch (error: any) {
    console.error('[Gemini] Image generation error:', error);
    throw error;
  }
};

/**
 * Smart video generation (to be implemented)
 * Routes to Gemini Veo or Fal.ai based on preferences
 */
export const smartGenerateVideo = async (
  prompt: string,
  imageUrl?: string
): Promise<string> => {
  const settings = await getSettings();
  const verification = await verifyAPIKey(settings.apiKey, settings.selectedModel);

  const useFal = settings.useFalForVideo || !verification.capabilities.video;

  if (useFal) {
    if (!settings.falKey) {
      throw new Error('Fal.ai key required for video generation');
    }
    // Use existing Fal video generation
    throw new Error('Fal video generation to be implemented');
  }

  if (verification.provider === 'gemini') {
    // Use Gemini Veo (10/day limit)
    throw new Error('Gemini video generation to be implemented');
  }

  throw new Error('No video generation service available');
};
