
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { audioService } from "./audioService";
import { SYSTEM_INSTRUCTION } from "../constants";

export interface LiveHandlers {
  onTranscription: (text: string, role: 'user' | 'assistant', isFinal: boolean) => void;
  onStatusChange: (status: string) => void;
  onError?: (error: any) => void;
}

class LiveService {
  private sessionPromise: Promise<any> | null = null;
  private currentInputText: string = "";
  private currentOutputText: string = "";

  constructor() {}

  public async connect(handlers: LiveHandlers, voiceName: string = 'Charon') {
    try {
      await audioService.init();
      
      const apiKey = process.env.API_KEY as string;
      if (!apiKey) throw new Error("API_KEY_MISSING");

      const ai = new GoogleGenAI({ apiKey });

      this.sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } }
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        },
        callbacks: {
          onopen: () => {
            handlers.onStatusChange("CONNECTED");
            audioService.getMicrophoneStream((base64Audio) => {
              this.sessionPromise?.then(session => {
                if (session && typeof session.sendRealtimeInput === 'function') {
                  session.sendRealtimeInput({
                    media: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' }
                  });
                }
              }).catch(e => console.error("Mic stream send error:", e));
            });
          },
          onmessage: async (message: LiveServerMessage) => {
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              await audioService.playChunk(audioData);
            }

            if (message.serverContent?.interrupted) {
              audioService.interrupt();
            }

            if (message.serverContent?.inputTranscription) {
              this.currentInputText += message.serverContent.inputTranscription.text;
              handlers.onTranscription(this.currentInputText, 'user', false);
            }
            if (message.serverContent?.outputTranscription) {
              this.currentOutputText += message.serverContent.outputTranscription.text;
              handlers.onTranscription(this.currentOutputText, 'assistant', false);
            }

            if (message.serverContent?.turnComplete) {
              handlers.onTranscription(this.currentInputText, 'user', true);
              handlers.onTranscription(this.currentOutputText, 'assistant', true);
              this.currentInputText = "";
              this.currentOutputText = "";
            }
          },
          onerror: (e: any) => {
            console.error("Live API Session Error:", e);
            handlers.onStatusChange("ERROR");
            if (handlers.onError) handlers.onError(e);
          },
          onclose: (e: any) => {
            console.log("Live API connection closed:", e);
            handlers.onStatusChange("DISCONNECTED");
          }
        }
      });

      return await this.sessionPromise;
    } catch (err) {
      console.error("LiveService Connection Failed:", err);
      handlers.onStatusChange("ERROR");
      throw err;
    }
  }

  public async sendText(text: string) {
    if (!this.sessionPromise) return false;
    
    try {
      const session = await this.sessionPromise;
      if (session && typeof session.sendRealtimeInput === 'function') {
        session.sendRealtimeInput({ text });
        return true;
      }
    } catch (e) {
      console.error("Failed to send text to live session:", e);
    }
    return false;
  }

  public disconnect() {
    if (this.sessionPromise) {
      this.sessionPromise.then(session => {
        try { 
          if (session && session.close) session.close(); 
        } catch(e) {
          console.warn("Error during session closure:", e);
        }
      }).catch(() => {});
      this.sessionPromise = null;
    }
  }
}

export const liveService = new LiveService();
