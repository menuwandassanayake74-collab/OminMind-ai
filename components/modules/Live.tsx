import React, { useEffect, useRef, useState } from 'react';
import { LiveSession } from '../../services/geminiService';
import { Mic, MicOff, Activity, Radio } from 'lucide-react';

const Live: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState("disconnected");
  const [audioLevel, setAudioLevel] = useState(0);
  const sessionRef = useRef<LiveSession | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Canvas Visualizer
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId: number;

    const draw = () => {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      
      // Draw dynamic circle based on audio level
      // Base radius 50, expands up to 150 based on level (0-1)
      const radius = 50 + (audioLevel * 500); // amplify level for visual

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fillStyle = isConnected ? 'rgba(6, 182, 212, 0.2)' : 'rgba(100, 116, 139, 0.1)';
      ctx.fill();
      
      // Inner glowing core
      ctx.beginPath();
      ctx.arc(centerX, centerY, isConnected ? 40 : 30, 0, 2 * Math.PI);
      ctx.fillStyle = isConnected ? '#06b6d4' : '#334155';
      ctx.shadowBlur = isConnected ? 20 + (audioLevel * 100) : 0;
      ctx.shadowColor = '#06b6d4';
      ctx.fill();
      ctx.shadowBlur = 0; // reset

      // Ripples
      if (isConnected) {
        ctx.strokeStyle = `rgba(6, 182, 212, ${Math.max(0, 0.5 - audioLevel)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius + 20, 0, 2 * Math.PI);
        ctx.stroke();
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationId);
  }, [audioLevel, isConnected]);


  const toggleConnection = async () => {
    if (isConnected) {
      await sessionRef.current?.disconnect();
      setIsConnected(false);
    } else {
      sessionRef.current = new LiveSession(
        (s) => setStatus(s),
        (level) => setAudioLevel(level)
      );
      try {
        await sessionRef.current.connect();
        setIsConnected(true);
      } catch (e) {
        console.error(e);
        setStatus("error");
      }
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-slate-950 relative overflow-hidden">
      
      <div className="absolute top-10 left-0 w-full text-center z-10">
         <h2 className="text-3xl font-bold text-white mb-2">Live Intelligence</h2>
         <p className="text-slate-400">Real-time voice conversation with Gemini 2.5 Native Audio</p>
      </div>

      <div className="relative z-0">
        <canvas ref={canvasRef} width={800} height={600} className="max-w-full" />
      </div>

      <div className="absolute bottom-20 z-10 flex flex-col items-center gap-6">
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-full border border-slate-800">
          <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-green-500 animate-pulse' : status === 'connecting' ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
          <span className="text-xs font-mono text-slate-400 uppercase">{status}</span>
        </div>

        <button 
          onClick={toggleConnection}
          className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl
            ${isConnected 
              ? 'bg-red-500 hover:bg-red-600 shadow-red-500/40' 
              : 'bg-cyan-500 hover:bg-cyan-400 shadow-cyan-500/40'}`}
        >
          {isConnected ? <MicOff className="w-8 h-8 text-white" /> : <Mic className="w-8 h-8 text-white" />}
        </button>
        
        <p className="text-slate-500 text-sm max-w-md text-center px-4">
           {isConnected 
             ? "Listening... Speak naturally. Gemini can hear you." 
             : "Tap the microphone to start a live, low-latency conversation."}
        </p>
      </div>
    </div>
  );
};

export default Live;