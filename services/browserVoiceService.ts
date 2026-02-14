
export class BrowserVoiceService {
  private synth: SpeechSynthesis;
  private voices: SpeechSynthesisVoice[] = [];

  constructor() {
    this.synth = window.speechSynthesis;
    this.loadVoices();
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => this.loadVoices();
    }
  }

  private loadVoices() {
    this.voices = this.synth.getVoices();
  }

  public speak(text: string, voiceType: 'Charon' | 'Kore' = 'Charon') {
    // Cancel any current speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Try to find a fitting voice
    // Charon = Masculine, Kore = Feminine
    const preferredVoice = this.voices.find(v => {
      const name = v.name.toLowerCase();
      if (voiceType === 'Charon') {
        return name.includes('male') || name.includes('david') || name.includes('google uk english male');
      } else {
        return name.includes('female') || name.includes('samantha') || name.includes('google uk english female') || name.includes('zira');
      }
    });

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.pitch = voiceType === 'Charon' ? 0.9 : 1.1;
    utterance.rate = 1.0;
    this.synth.speak(utterance);
  }

  public stop() {
    this.synth.cancel();
  }
}

export const browserVoiceService = new BrowserVoiceService();
