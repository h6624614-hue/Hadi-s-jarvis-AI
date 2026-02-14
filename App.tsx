
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Header from './components/Header';
import ChatMessage from './components/ChatMessage';
import InputArea from './components/InputArea';
import ArcReactor from './components/ArcReactor';
import { Message } from './types';
import { INITIAL_MESSAGE } from './constants';
import { liveService } from './services/liveService';
import { geminiService } from './services/geminiService';
import { audioService } from './services/audioService';
import { LocalCommandService } from './services/localCommandService';
import { browserVoiceService } from './services/browserVoiceService';

type SystemMode = 'OFFLINE' | 'STANDBY' | 'ACTIVE' | 'LOCAL';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    // Fix: Removed readonly to match other potential global declarations and avoid "identical modifiers" error.
    aistudio: AIStudio;
  }
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: INITIAL_MESSAGE,
      timestamp: new Date(),
    }
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [systemMode, setSystemMode] = useState<SystemMode>('OFFLINE');
  const [connectionStatus, setConnectionStatus] = useState("OFFLINE");
  const [selectedVoice, setSelectedVoice] = useState<'Charon' | 'Kore'>('Charon');
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const shutdownSystem = useCallback(() => {
    liveService.disconnect();
    setSystemMode('STANDBY');
    setConnectionStatus("STANDBY");
    const msg = "[System going to standby. Say 'JARVIS' to reactivate]";
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: msg,
      timestamp: new Date()
    }]);
    browserVoiceService.speak("Going to standby, Boss Hadi.", selectedVoice);
    startWakeWordListener();
  }, [selectedVoice]);

  const handleLocalCommand = (content: string) => {
    const response = LocalCommandService.process(content);
    if (response) {
      setMessages(prev => [
        ...prev, 
        { role: 'user', content, timestamp: new Date() },
        { role: 'assistant', content: response, timestamp: new Date() }
      ]);
      browserVoiceService.speak(response, selectedVoice);
    }
  };

  const activateLiveSession = async (voice: 'Charon' | 'Kore') => {
    // Check for API key
    let hasKey = false;
    try {
      hasKey = await window.aistudio.hasSelectedApiKey();
    } catch (e) {
      console.warn("Key selection check failed, likely environment issue.");
    }

    if (!hasKey) {
      try {
        await window.aistudio.openSelectKey();
      } catch (e) {
        console.error("Could not open key selection.");
        setSystemMode('LOCAL');
        setConnectionStatus("LOCAL_MODE");
        return;
      }
    }

    if (recognitionRef.current) recognitionRef.current.stop();
    
    setConnectionStatus("CONNECTING...");
    setSystemMode('ACTIVE');

    try {
      const callsign = voice === 'Charon' ? 'Yes Boss' : 'Ready, Boss Hadi';
      // Local TTS first for immediate feedback
      browserVoiceService.speak(callsign, voice);

      await liveService.connect({
        onStatusChange: (status) => setConnectionStatus(status),
        onError: (err) => {
          console.error("Neural link error:", err);
          setConnectionStatus("LOCAL_MODE");
          setSystemMode('LOCAL');
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: "[Network error detected. Switching to Local Intelligence Core.]",
            timestamp: new Date()
          }]);
          browserVoiceService.speak("Neural link failure, Boss. I am operating on local backup protocols.", voice);
        },
        onTranscription: (text, role, isFinal) => {
          if (!text) return;
          
          if (role === 'user' && (text.toLowerCase().includes('jarvis close') || text.toLowerCase().includes('system close'))) {
             if (isFinal) shutdownSystem();
             return;
          }

          setMessages(prev => {
            const lastMsg = prev[prev.length - 1];
            if (lastMsg && lastMsg.role === role && lastMsg.content !== INITIAL_MESSAGE) {
              const newMsgs = [...prev];
              newMsgs[newMsgs.length - 1] = { ...lastMsg, content: text };
              return newMsgs;
            } else {
              return [...prev, { role, content: text, timestamp: new Date() }];
            }
          });
          
          if (role === 'assistant') setIsThinking(!isFinal);
        }
      }, voice);
    } catch (err: any) {
      console.error("Activation failed:", err);
      setConnectionStatus("LOCAL_MODE");
      setSystemMode('LOCAL');
      browserVoiceService.speak("Direct neural link failed. Local brain core activated.", voice);
    }
  };

  const startWakeWordListener = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript.toLowerCase();
        if (transcript.includes('jarvis') || transcript.includes('friday')) {
          activateLiveSession(selectedVoice);
          break;
        }
      }
    };

    recognition.onend = () => {
      if (systemMode === 'STANDBY' || systemMode === 'LOCAL') {
        try { recognition.start(); } catch(e) {}
      }
    };

    try { recognition.start(); } catch(e) {}
    recognitionRef.current = recognition;
  }, [systemMode, selectedVoice]);

  const bootSystem = async () => {
    await audioService.init();
    setSystemMode('STANDBY');
    setConnectionStatus("STANDBY");
    browserVoiceService.speak("System booting. All modules online.", selectedVoice);
    startWakeWordListener();
  };

  const handleVoiceChange = async (voice: 'Charon' | 'Kore') => {
    if (voice === selectedVoice) return;
    setSelectedVoice(voice);
    browserVoiceService.speak(`Switching to ${voice === 'Charon' ? 'Alpha' : 'Beta'} voice profile.`, voice);
    if (systemMode === 'ACTIVE') {
      liveService.disconnect();
      activateLiveSession(voice);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (systemMode === 'LOCAL' || systemMode === 'STANDBY' || connectionStatus === "ERROR") {
      handleLocalCommand(content);
      return;
    }

    if (systemMode !== 'ACTIVE') {
      await activateLiveSession(selectedVoice);
    }
    
    const sent = await liveService.sendText(content);
    if (!sent) {
       // Fallback to local if send fails
       handleLocalCommand(content);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 selection:bg-cyan-500/30">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-900/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `radial-gradient(#0ea5e9 1px, transparent 0)`, backgroundSize: '40px 40px' }} />
      </div>

      <Header selectedVoice={selectedVoice} onVoiceChange={handleVoiceChange} />

      {systemMode === 'OFFLINE' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-sm">
          <button onClick={bootSystem} className="text-center space-y-6 group focus:outline-none">
            <div className="relative inline-block transition-transform duration-500 group-hover:scale-110">
              <div className="absolute -inset-8 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/30 transition duration-700 animate-pulse"></div>
              <ArcReactor isThinking={false} />
            </div>
            <div className="space-y-2">
              <h2 className="font-orbitron text-cyan-400 text-3xl tracking-[0.5em] group-hover:text-cyan-300 transition-colors uppercase">BOOT SYSTEM</h2>
              <p className="text-slate-500 font-orbitron text-[10px] tracking-widest uppercase opacity-70">Initialize Neural Link • Boss Hadi Access</p>
            </div>
          </button>
        </div>
      )}

      <main className="max-w-4xl mx-auto pt-24 pb-40 px-4 h-screen flex flex-col">
        <div className="flex flex-col items-center justify-center py-6 opacity-80 scale-75 md:scale-90">
          <ArcReactor isThinking={isThinking || connectionStatus === "CONNECTING..."} />
          <div className="mt-4 text-center">
            <span className={`font-orbitron text-[10px] tracking-[0.3em] uppercase transition-all duration-500 ${isThinking || connectionStatus === "CONNECTING..." ? 'text-cyan-400 text-glow-cyan' : 'text-slate-500'}`}>
              {systemMode === 'STANDBY' ? "Awaiting Wake Command ('JARVIS')" : connectionStatus}
            </span>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4 mt-8 pb-10">
          {messages.map((msg, i) => (
            <ChatMessage key={i} message={msg} />
          ))}
          {isThinking && (
            <div className="flex justify-start mb-6">
              <div className="flex items-center space-x-2 text-cyan-400/50">
                <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce"></div>
              </div>
            </div>
          )}
        </div>
      </main>

      <InputArea onSend={handleSendMessage} isThinking={isThinking} />
      
      <div className="fixed bottom-32 left-8 hidden lg:block pointer-events-none opacity-40">
        <div className="space-y-4">
          <div className="flex flex-col">
            <span className="text-[8px] font-orbitron text-cyan-500/70 uppercase">Interface Link</span>
            <div className="w-24 h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className={`h-full bg-cyan-500 transition-all duration-300 ${systemMode !== 'OFFLINE' ? 'w-full' : 'w-0'}`} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-[8px] font-orbitron text-cyan-500/70 uppercase">Voice Profile</span>
            <span className="text-xs text-white font-mono">{selectedVoice === 'Charon' ? 'MALE_JARVIS' : 'FEMALE_FRIDAY'}</span>
          </div>
        </div>
      </div>
      
      <div className="fixed bottom-32 right-8 hidden lg:block pointer-events-none opacity-40">
        <div className="text-right space-y-4">
          <div className="flex flex-col items-end">
            <span className="text-[8px] font-orbitron text-cyan-500/70 uppercase">System Mode</span>
            <span className={`text-xs font-mono ${systemMode === 'ACTIVE' ? 'text-cyan-400' : 'text-amber-500'}`}>{systemMode}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[8px] font-orbitron text-cyan-500/70 uppercase">Neural Credentials</span>
            <button 
              onClick={() => window.aistudio.openSelectKey()}
              className="text-[8px] text-cyan-500 underline uppercase mt-1 pointer-events-auto"
            >
              Update API Key
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
