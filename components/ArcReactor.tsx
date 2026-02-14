
import React from 'react';

interface ArcReactorProps {
  isThinking: boolean;
}

const ArcReactor: React.FC<ArcReactorProps> = ({ isThinking }) => {
  return (
    <div className="relative flex items-center justify-center w-48 h-48">
      {/* Outer Rings */}
      <div className={`absolute inset-0 rounded-full border-2 border-cyan-500/20 ${isThinking ? 'animate-spin' : ''}`} style={{ animationDuration: '10s' }} />
      <div className={`absolute inset-4 rounded-full border-2 border-dashed border-cyan-400/40 ${isThinking ? 'animate-spin' : ''}`} style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
      
      {/* Core Glow */}
      <div className={`absolute inset-10 rounded-full bg-cyan-900/20 border border-cyan-400/50 flex items-center justify-center overflow-hidden`}>
        <div className={`w-16 h-16 rounded-full bg-cyan-400/20 blur-xl ${isThinking ? 'animate-pulse' : 'animate-pulse-slow'}`} />
        <div className="absolute w-8 h-8 rounded-full bg-white blur-md opacity-60" />
      </div>

      {/* Decorative segments */}
      {[...Array(8)].map((_, i) => (
        <div 
          key={i} 
          className="absolute w-1 h-3 bg-cyan-400/60" 
          style={{ transform: `rotate(${i * 45}deg) translateY(-80px)` }} 
        />
      ))}
    </div>
  );
};

export default ArcReactor;
