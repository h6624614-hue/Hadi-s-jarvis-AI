
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Mic, MicOff, Loader2 } from 'lucide-react';

interface InputAreaProps {
  onSend: (message: string) => void;
  isThinking: boolean;
}

// Extend Window interface for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const InputArea: React.FC<InputAreaProps> = ({ onSend, isThinking }) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      // Update input with the transcript
      if (finalTranscript) {
        setInput(prev => prev + (prev ? ' ' : '') + finalTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start recognition', err);
      }
    }
  }, [isListening]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input.trim() && !isThinking) {
      if (isListening) {
        recognitionRef.current?.stop();
        setIsListening(false);
      }
      onSend(input);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [input]);

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent z-40">
      <div className="max-w-4xl mx-auto">
        {isListening && (
          <div className="flex items-center justify-center space-x-2 mb-2 animate-pulse">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
            <span className="text-[10px] font-orbitron text-red-400 tracking-[0.2em] uppercase">System Listening...</span>
          </div>
        )}
        
        <div className="relative group">
          <div className={`absolute -inset-0.5 rounded-xl blur transition duration-500 ${
            isListening ? 'bg-red-500/30 opacity-100' : 'bg-cyan-500/20 opacity-30 group-focus-within:opacity-100'
          }`}></div>
          <form 
            onSubmit={handleSubmit}
            className={`relative flex items-end bg-slate-900/80 border rounded-xl overflow-hidden backdrop-blur-md transition-colors duration-300 ${
              isListening ? 'border-red-500/50' : 'border-cyan-500/30'
            }`}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isListening ? "Listening..." : "Awaiting your command, Boss Hadi..."}
              className="w-full bg-transparent text-slate-200 placeholder:text-slate-600 px-4 py-4 focus:outline-none resize-none max-h-40 font-light"
              disabled={isThinking}
            />
            
            <div className="flex items-center pr-3 pb-3 space-x-2">
              {isSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`p-2 transition-all duration-300 rounded-lg ${
                    isListening 
                      ? 'text-red-400 bg-red-500/10 animate-pulse' 
                      : 'text-slate-500 hover:text-cyan-400 hover:bg-cyan-500/10'
                  }`}
                  title={isListening ? "Stop Listening" : "Start Voice Command"}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              )}
              
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  input.trim() && !isThinking 
                    ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-lg shadow-cyan-500/20' 
                    : 'text-slate-600 bg-slate-800 cursor-not-allowed'
                }`}
              >
                {isThinking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </form>
        </div>
        <p className="text-[9px] text-center mt-3 text-cyan-400/30 font-orbitron tracking-widest uppercase">
          Neural-Interface Synchronized • Security Level 5
        </p>
      </div>
    </div>
  );
};

export default InputArea;
