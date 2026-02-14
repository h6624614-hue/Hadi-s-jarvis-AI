
import React from 'react';
import { Message } from '../types';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isAssistant = message.role === 'assistant';

  return (
    <div className={`flex w-full mb-6 ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[85%] md:max-w-[70%] px-4 py-3 rounded-lg border backdrop-blur-sm transition-all duration-300 ${
        isAssistant 
          ? 'bg-slate-900/40 border-cyan-500/30 text-slate-200' 
          : 'bg-cyan-600/10 border-cyan-400/50 text-cyan-50'
      }`}>
        <div className="flex items-center space-x-2 mb-1">
          <span className={`text-[10px] font-orbitron font-bold tracking-widest uppercase opacity-50 ${isAssistant ? 'text-cyan-400' : 'text-cyan-100'}`}>
            {isAssistant ? 'JARVIS' : 'Boss Hadi'}
          </span>
          <span className="text-[8px] opacity-30">
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <div className="text-sm leading-relaxed whitespace-pre-wrap font-light tracking-wide">
          {message.content}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
