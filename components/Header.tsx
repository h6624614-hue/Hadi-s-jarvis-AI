
import React from 'react';
import { Shield, Settings, Activity, User, UserCheck } from 'lucide-react';

interface HeaderProps {
  selectedVoice: 'Charon' | 'Kore';
  onVoiceChange: (voice: 'Charon' | 'Kore') => void;
}

const Header: React.FC<HeaderProps> = ({ selectedVoice, onVoiceChange }) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-cyan-500/20 bg-slate-950/80 backdrop-blur-md px-6 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <Shield className="text-cyan-400 w-6 h-6" />
        <h1 className="font-orbitron text-xl font-bold tracking-widest text-white">
          {selectedVoice === 'Charon' ? 'JARVIS' : 'FRIDAY'} <span className="text-cyan-400 text-xs font-normal ml-2 opacity-70">OS_V3.1.2</span>
        </h1>
      </div>
      
      <div className="flex items-center space-x-4 md:space-x-6 text-cyan-400/70 text-sm">
        <div className="flex items-center bg-slate-900 rounded-full p-1 border border-cyan-500/20">
          <button 
            onClick={() => onVoiceChange('Charon')}
            className={`flex items-center space-x-1 px-3 py-1 rounded-full transition-all text-[9px] font-orbitron tracking-widest ${selectedVoice === 'Charon' ? 'bg-cyan-500 text-slate-950' : 'text-cyan-400 hover:bg-cyan-500/10'}`}
          >
            <User className="w-3 h-3" />
            <span className="hidden md:inline">ALPHA</span>
          </button>
          <button 
            onClick={() => onVoiceChange('Kore')}
            className={`flex items-center space-x-1 px-3 py-1 rounded-full transition-all text-[9px] font-orbitron tracking-widest ${selectedVoice === 'Kore' ? 'bg-cyan-500 text-slate-950' : 'text-cyan-400 hover:bg-cyan-500/10'}`}
          >
            <UserCheck className="w-3 h-3" />
            <span className="hidden md:inline">BETA</span>
          </button>
        </div>

        <div className="hidden lg:flex items-center space-x-2">
          <Activity className="w-4 h-4 animate-pulse" />
          <span className="font-orbitron text-[10px] tracking-tighter uppercase">Neural Link: Active</span>
        </div>
        <div className="h-4 w-[1px] bg-cyan-500/20 hidden md:block" />
        <span className="font-orbitron text-[10px] tracking-widest uppercase">Target: Hadi</span>
        <button className="hover:text-cyan-400 transition-colors">
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export default Header;
