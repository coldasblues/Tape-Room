/**
 * API Verification Service
 * Detects API key types and checks model capabilities
 */

export type APIProvider = 'gemini' | 'openrouter' | 'fal' | 'unknown';

export interface ModelCapabilities {
  text: boolean;
  image: boolean;
  video: boolean;
}

export interface VerificationResult {
  provider: APIProvider;
  isValid: boolean;
  capabilities: ModelCapabilities;
  warnings: string[];
  recommendations: string[];
}

/**
 * Detect API provider from key format
 */
export const detectProvider = (apiKey: string): APIProvider => {
  if (!apiKey) return 'unknown';

  // Gemini keys start with "AIza"
  if (apiKey.startsWith('AIza')) {
    return 'gemini';
  }

  // OpenRouter keys start with "sk-or-"
  if (apiKey.startsWith('sk-or-')) {
    return 'openrouter';
  }

  // Fal.ai keys (various formats, but typically contain fal or specific patterns)
  if (apiKey.includes('fal') || apiKey.length === 64) {
    return 'fal';
  }

  return 'unknown';
};

/**
 * OpenRouter Model Capabilities Database
 * Based on known model capabilities
 */
const OPENROUTER_CAPABILITIES: Record<string, ModelCapabilities> = {
  // Image generation models
  'openai/dall-e-3': { text: false, image: true, video: false },
  'openai/dall-e-2': { text: false, image: true, video: false },
  'stability-ai/stable-diffusion-xl': { text: false, image: true, video: false },
  'midjourney/midjourney': { text: false, image: true, video: false },

  // Text-only models (most LLMs)
  'anthropic/claude-3.5-sonnet': { text: true, image: false, video: false },
  'openai/gpt-4': { text: true, image: false, video: false },
  'openai/gpt-4-turbo': { text: true, image: false, video: false },
  'openai/gpt-3.5-turbo': { text: true, image: false, video: false },
  'meta-llama/llama-3.1-70b': { text: true, image: false, video: false },
  'google/gemini-pro': { text: true, image: false, video: false },

  // Multimodal models (text + image generation)
  'openai/gpt-4-vision': { text: true, image: true, video: false },

  // Default for unknown OpenRouter models
  'default': { text: true, image: false, video: false }
};

/**
 * Get capabilities for an OpenRouter model
 */
export const getOpenRouterCapabilities = (modelId: string): ModelCapabilities => {
  return OPENROUTER_CAPABILITIES[modelId] || OPENROUTER_CAPABILITIES['default'];
};

/**
 * Verify API key and determine capabilities
 */
export const verifyAPIKey = async (
  apiKey: string,
  modelId?: string
): Promise<VerificationResult> => {
  const provider = detectProvider(apiKey);
  const warnings: string[] = [];
  const recommendations: string[] = [];
  let capabilities: ModelCapabilities = { text: false, image: false, video: false };
  let isValid = false;

  switch (provider) {
    case 'gemini':
      // Standard Gemini API (AIza... keys) only supports text generation
      // Image/video generation requires Vertex AI setup
      capabilities = { text: true, image: false, video: false };
      isValid = true;
      warnings.push('⚠️ Gemini Developer API does not support image/video generation');
      warnings.push('💡 Imagen/Veo require Vertex AI (Google Cloud project)');
      recommendations.push('✓ Add Fal.ai API key for image and video generation (required)');
      break;

    case 'openrouter':
      isValid = true;
      if (modelId) {
        capabilities = getOpenRouterCapabilities(modelId);

        if (!capabilities.image) {
          warnings.push('⚠️ Selected model does not support image generation');
          recommendations.push('💡 Add Fal.ai API key for image generation');
        }

        if (!capabilities.video) {
          warnings.push('⚠️ OpenRouter does not support video generation');
          recommendations.push('💡 Add Fal.ai API key for video generation (required)');
        }
      } else {
        // No model selected yet
        capabilities = { text: true, image: false, video: false };
        warnings.push('⚠️ Model not selected - capabilities unknown');
        recommendations.push('💡 Select a model to check capabilities');
      }
      break;

    case 'fal':
      // Fal.ai is for image/video generation only
      capabilities = { text: false, image: true, video: true };
      isValid = true;
      recommendations.push('✓ Fal.ai provides image and video generation');
      break;

    case 'unknown':
      warnings.push('❌ Unknown API key format');
      recommendations.push('💡 Supported formats: Gemini (AIza...), OpenRouter (sk-or-...), Fal.ai');
      break;
  }

  return {
    provider,
    isValid,
    capabilities,
    warnings,
    recommendations
  };
};

/**
 * Check if Fal.ai is needed based on current setup
 */
export const isFalRequired = (primaryCapabilities: ModelCapabilities): boolean => {
  // Fal is required if primary can't do video
  return !primaryCapabilities.video;
};

/**
 * Get user-friendly provider name
 */
export const getProviderName = (provider: APIProvider): string => {
  const names: Record<APIProvider, string> = {
    gemini: 'Google Gemini',
    openrouter: 'OpenRouter',
    fal: 'Fal.ai',
    unknown: 'Unknown Provider'
  };
  return names[provider];
};
