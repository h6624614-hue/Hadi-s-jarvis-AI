
export class AudioService {
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private nextStartTime: number = 0;
  private outputNode: GainNode | null = null;
  private sources: Set<AudioBufferSourceNode> = new Set();

  constructor() {}

  public async init() {
    if (!this.inputCtx) {
      this.inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    }
    if (!this.outputCtx) {
      this.outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      this.outputNode = this.outputCtx.createGain();
      this.outputNode.connect(this.outputCtx.destination);
    }
    
    if (this.inputCtx.state === 'suspended') await this.inputCtx.resume();
    if (this.outputCtx.state === 'suspended') await this.outputCtx.resume();
  }

  public async getMicrophoneStream(onData: (data: string) => void) {
    if (!this.inputCtx) await this.init();
    
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = this.inputCtx!.createMediaStreamSource(stream);
    const processor = this.inputCtx!.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcm16 = new Int16Array(inputData.length);
      for (let i = 0; i < inputData.length; i++) {
        pcm16[i] = Math.max(-1, Math.min(1, inputData[i])) * 32767;
      }
      onData(this.encode(new Uint8Array(pcm16.buffer)));
    };

    source.connect(processor);
    processor.connect(this.inputCtx!.destination);
    
    return () => {
      source.disconnect();
      processor.disconnect();
      stream.getTracks().forEach(t => t.stop());
    };
  }

  public async playChunk(base64Data: string) {
    if (!this.outputCtx || !this.outputNode) await this.init();
    
    const ctx = this.outputCtx!;
    const bytes = this.decode(base64Data);
    const audioBuffer = await this.decodeAudioData(bytes, ctx, 24000, 1);
    
    this.nextStartTime = Math.max(this.nextStartTime, ctx.currentTime);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.outputNode!);
    
    source.onended = () => this.sources.delete(source);
    this.sources.add(source);
    
    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
  }

  public interrupt() {
    this.sources.forEach(s => {
      try { s.stop(); } catch(e) {}
    });
    this.sources.clear();
    this.nextStartTime = 0;
  }

  private encode(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private decode(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  private async decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }
}

export const audioService = new AudioService();
