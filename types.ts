export enum AppModule {
  CHAT = 'CHAT',
  VISUAL = 'VISUAL',
  LIVE = 'LIVE',
}

export enum ModelType {
  FLASH = 'gemini-2.5-flash',
  FLASH_LITE = 'gemini-flash-lite-latest',
  PRO = 'gemini-3-pro-preview',
  FLASH_IMAGE = 'gemini-2.5-flash-image', // Nano Banana
  PRO_IMAGE = 'gemini-3-pro-image-preview', // Nano Banana Pro / 2
  VEO_FAST = 'veo-3.1-fast-generate-preview',
  LIVE_AUDIO = 'gemini-2.5-flash-native-audio-preview-09-2025',
  TTS = 'gemini-2.5-flash-preview-tts',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  images?: string[]; // Base64 strings
  groundingUrls?: { title: string; uri: string }[];
  isThinking?: boolean;
}

export interface GeneratedMedia {
  type: 'image' | 'video';
  url: string;
  prompt: string;
}
