import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { ModelType } from "../types";
import { base64ToUint8Array, createPcmBlob, decodeAudioData } from "../utils/audioUtils";

// --- Initialization ---
// Helper to get client. Checks for AI Studio selected key if 'useSelection' is true.
export const getClient = async (useSelection: boolean = false) => {
  if (useSelection && (window as any).aistudio) {
    const hasKey = await (window as any).aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio.openSelectKey();
    }
    // Re-check after prompt
    const hasKeyAfter = await (window as any).aistudio.hasSelectedApiKey();
    if (hasKeyAfter) {
      // When using selection, we instantiate without passing a key string directly in constructor
      // The SDK environment handles it if we don't pass one, assuming proper injection
      // However, typical usage with `window.aistudio` implies we instantiate normally 
      // but rely on the environment being set. 
      // *Correction based on instructions*: "It is injected automatically, so you do not need to modify the API key code."
      // We just need to ensure `process.env.API_KEY` is read *after* selection or rely on the injection.
      return new GoogleGenAI({ apiKey: process.env.API_KEY }); 
    }
  }
  // Default fallback
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- Chat & Analysis ---
interface ChatConfig {
  model: string;
  systemInstruction?: string;
  thinking?: boolean;
  grounding?: 'search' | 'maps' | null;
  files?: { mimeType: string; data: string }[]; // Base64
}

export const sendMessage = async (
  prompt: string,
  history: any[], // simplified history type
  config: ChatConfig
) => {
  const ai = await getClient();
  
  // Determine model based on complexity/thinking
  let modelName = config.model;
  if (config.thinking) modelName = ModelType.PRO;

  const requestConfig: any = {
    systemInstruction: config.systemInstruction,
  };

  // Grounding
  if (config.grounding === 'search') {
    requestConfig.tools = [{ googleSearch: {} }];
  } else if (config.grounding === 'maps') {
    requestConfig.tools = [{ googleMaps: {} }];
    // Attempt to get location (fire and forget for this demo)
    if (navigator.geolocation) {
       navigator.geolocation.getCurrentPosition((pos) => {
          requestConfig.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude
              }
            }
          };
       }, () => {}, {timeout: 2000});
    }
  }

  // Thinking Config
  if (config.thinking) {
    requestConfig.thinkingConfig = { thinkingBudget: 32768 };
  }

  // Construct Content
  // If we have files (multimodal), we need to use a single generateContent call usually, 
  // or construct history with images. For simplicity in this demo, we'll treat "history" as 
  // chat history, but the current turn might have images.
  const parts: any[] = [{ text: prompt }];
  if (config.files) {
    config.files.forEach(f => {
      parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } });
    });
  }

  // If thinking is on, we generally use generateContent directly for best results, 
  // but chat is supported.
  const chat = ai.chats.create({
    model: modelName,
    config: requestConfig,
    history: history,
  });

  const response = await chat.sendMessage({ parts });
  
  return {
    text: response.text,
    groundingMetadata: response.candidates?.[0]?.groundingMetadata,
  };
};

// --- Visual Generation (Images & Veo) ---

export const generateImage = async (prompt: string, aspectRatio: string, size: string = "1K") => {
  // Uses Gemini 3 Pro Image (Nano Banana Pro)
  const ai = await getClient(true); // User must select key
  
  const response = await ai.models.generateContent({
    model: ModelType.PRO_IMAGE,
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio as any,
        imageSize: size as any,
      }
    }
  });

  // Extract images
  const images: string[] = [];
  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData && part.inlineData.data) {
        images.push(part.inlineData.data);
      }
    }
  }
  return images;
};

export const editImage = async (base64Image: string, prompt: string) => {
  // Uses Gemini 2.5 Flash Image (Nano Banana)
  const ai = await getClient(false); 
  
  const response = await ai.models.generateContent({
    model: ModelType.FLASH_IMAGE,
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/png', data: base64Image } },
        { text: prompt }
      ]
    }
  });

  // Extract images
  const images: string[] = [];
  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData && part.inlineData.data) {
        images.push(part.inlineData.data);
      }
    }
  }
  return images;
};

export const generateVideo = async (prompt: string, aspectRatio: string) => {
  const ai = await getClient(true); // User must select key for Veo

  let operation = await ai.models.generateVideos({
    model: ModelType.VEO_FAST,
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      aspectRatio: aspectRatio as any,
      resolution: '1080p',
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed");

  // Fetch the actual video blob
  // Note: Needs API key appended
  const fetchUrl = `${videoUri}&key=${process.env.API_KEY}`;
  const res = await fetch(fetchUrl);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};


// --- Live API ---
export class LiveSession {
  private sessionPromise: Promise<any> | null = null;
  private inputContext: AudioContext | null = null;
  private outputContext: AudioContext | null = null;
  private nextStartTime: number = 0;
  private sources = new Set<AudioBufferSourceNode>();
  
  constructor(
    private onStatusChange: (status: string) => void,
    private onAudioLevel: (level: number) => void
  ) {}

  async connect() {
    this.onStatusChange("connecting");
    const ai = await getClient();

    this.inputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    // Connect Microphone
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = this.inputContext.createMediaStreamSource(stream);
    const processor = this.inputContext.createScriptProcessor(4096, 1, 1);
    
    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      
      // Calculate level for visualizer
      let sum = 0;
      for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
      const rms = Math.sqrt(sum / inputData.length);
      this.onAudioLevel(rms);

      const pcmBlob = createPcmBlob(inputData);
      if (this.sessionPromise) {
        this.sessionPromise.then(session => {
           session.sendRealtimeInput({ media: pcmBlob });
        });
      }
    };

    source.connect(processor);
    processor.connect(this.inputContext.destination);

    this.sessionPromise = ai.live.connect({
      model: ModelType.LIVE_AUDIO,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
        },
        systemInstruction: "You are Omni, a legendary and helpful AI assistant.",
      },
      callbacks: {
        onopen: () => this.onStatusChange("connected"),
        onmessage: async (msg: LiveServerMessage) => {
          const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audioData && this.outputContext) {
            this.nextStartTime = Math.max(this.nextStartTime, this.outputContext.currentTime);
            const buffer = await decodeAudioData(
              base64ToUint8Array(audioData),
              this.outputContext,
              24000
            );
            const src = this.outputContext.createBufferSource();
            src.buffer = buffer;
            src.connect(this.outputContext.destination);
            src.addEventListener('ended', () => this.sources.delete(src));
            src.start(this.nextStartTime);
            this.nextStartTime += buffer.duration;
            this.sources.add(src);
          }
          
          if (msg.serverContent?.interrupted) {
             this.sources.forEach(s => s.stop());
             this.sources.clear();
             this.nextStartTime = 0;
          }
        },
        onclose: () => this.onStatusChange("disconnected"),
        onerror: (e) => {
          console.error(e);
          this.onStatusChange("error");
        }
      }
    });

    await this.sessionPromise;
  }

  async disconnect() {
    // There isn't a direct disconnect on the session object easily accessible via the current SDK type hints
    // But closing the context stops the flow.
    if (this.inputContext) await this.inputContext.close();
    if (this.outputContext) await this.outputContext.close();
    this.onStatusChange("disconnected");
    // Reload page is often cleanest for full cleanup in these demos
    // but we'll stick to context closing.
  }
}
