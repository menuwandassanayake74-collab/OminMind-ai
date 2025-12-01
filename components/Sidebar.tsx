import React from 'react';
import { AppModule } from '../types';
import { MessageSquare, Image, Mic, Zap, Layers } from 'lucide-react';

interface SidebarProps {
  currentModule: AppModule;
  setModule: (m: AppModule) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentModule, setModule }) => {
  const navItems = [
    { id: AppModule.CHAT, icon: MessageSquare, label: "OmniChat" },
    { id: AppModule.VISUAL, icon: Image, label: "Visual Studio" },
    { id: AppModule.LIVE, icon: Mic, label: "Live Voice" },
  ];

  return (
    <div className="w-20 md:w-64 bg-slate-950 border-r border-slate-800 flex flex-col items-center md:items-stretch py-6 z-20">
      <div className="flex items-center justify-center md:justify-start px-0 md:px-6 mb-10 gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
          <Zap className="text-white w-5 h-5" />
        </div>
        <span className="hidden md:block font-bold text-xl text-white tracking-tight">OmniMind</span>
      </div>

      <nav className="flex-1 flex flex-col gap-2 px-3">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setModule(item.id)}
            className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-300 group
              ${currentModule === item.id 
                ? 'bg-gradient-to-r from-blue-600/20 to-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <item.icon className={`w-5 h-5 ${currentModule === item.id ? 'animate-pulse' : ''}`} />
            <span className="hidden md:block font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="mt-auto px-6 py-4">
        <div className="hidden md:flex items-center gap-2 p-3 rounded-lg bg-slate-900/50 border border-slate-800">
           <Layers className="w-4 h-4 text-purple-400" />
           <span className="text-xs text-slate-400">v2.5 Gemini Core</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;