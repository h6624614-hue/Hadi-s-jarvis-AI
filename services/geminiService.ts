
import { GoogleGenAI, Chat, GenerateContentResponse, Modality } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";

class GeminiService {
  private chatSession: Chat | null = null;

  constructor() {}

  // Fix: Use process.env.API_KEY directly as required by guidelines.
  private getAI() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  }

  private initChat() {
    const ai = this.getAI();
    this.chatSession = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        topP: 0.95,
      },
    });
  }

  public async sendMessage(message: string): Promise<string> {
    if (!this.chatSession) {
      this.initChat();
    }

    try {
      const response: GenerateContentResponse = await this.chatSession!.sendMessage({ message });
      return response.text || "I apologize, Boss Hadi. I encountered an error processing that request.";
    } catch (error) {
      console.error("Gemini API Error:", error);
      return "System malfunction. Unable to process command. Please check my neural link, Boss Hadi.";
    }
  }

  public async sendMessageStream(message: string, onChunk: (chunk: string) => void) {
    if (!this.chatSession) {
      this.initChat();
    }

    try {
      const stream = await this.chatSession!.sendMessageStream({ message });
      for await (const chunk of stream) {
        const text = (chunk as GenerateContentResponse).text;
        if (text) onChunk(text);
      }
    } catch (error) {
      console.error("Gemini Stream Error:", error);
      onChunk("\n\n[Communication Error: Signal Lost]");
    }
  }

  public async generateSpeech(text: string, voiceName: string = 'Charon'): Promise<string | undefined> {
    try {
      const ai = this.getAI();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          // Fix: Use Modality.AUDIO from @google/genai.
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });
      return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    } catch (error: any) {
      console.error("TTS Error:", error);
      if (error.message?.includes("permission") || error.message?.includes("403")) {
        // Trigger key selection if permissions fail
        if (window.aistudio?.openSelectKey) {
          window.aistudio.openSelectKey();
        }
      }
      return undefined;
    }
  }
}

export const geminiService = new GeminiService();
