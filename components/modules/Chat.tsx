import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, ModelType } from '../../types';
import { sendMessage } from '../../services/geminiService';
import { Send, Upload, Brain, Globe, MapPin, Loader2, Image as ImageIcon } from 'lucide-react';

const Chat: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: "Welcome to OmniMind. I utilize Gemini 2.5 and 3.0 Pro. How can I assist you today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [useMaps, setUseMaps] = useState(false);
  const [thinkingMode, setThinkingMode] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ mimeType: string, data: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setUploadedFile({ mimeType: file.type, data: base64 });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !uploadedFile) || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      images: uploadedFile ? [uploadedFile.data] : undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setUploadedFile(null);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }] // Simplified history
      }));

      const res = await sendMessage(userMsg.text, history, {
        model: thinkingMode ? ModelType.PRO : ModelType.FLASH,
        thinking: thinkingMode,
        grounding: useSearch ? 'search' : useMaps ? 'maps' : null,
        files: uploadedFile ? [uploadedFile] : undefined
      });

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: res.text || "No text response generated.",
        groundingUrls: res.groundingMetadata?.groundingChunks?.flatMap((c: any) => 
           c.web ? [{ title: c.web.title, uri: c.web.uri }] : c.maps ? [{ title: "Map Source", uri: c.maps.uri }] : []
        ),
        isThinking: thinkingMode
      }]);

    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Error: Could not connect to Gemini." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
         <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/30 rounded-full blur-[100px] animate-blob"></div>
         <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/30 rounded-full blur-[100px] animate-blob animation-delay-2000"></div>
      </div>

      {/* Header */}
      <div className="p-6 border-b border-slate-800 z-10 flex justify-between items-center bg-slate-950/80 backdrop-blur-md sticky top-0">
        <div>
           <h2 className="text-2xl font-bold text-white tracking-tight">OmniChat</h2>
           <p className="text-slate-400 text-sm">Powered by Gemini 3.0 Pro & 2.5 Flash</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 z-10">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-4 shadow-lg backdrop-blur-sm
              ${msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-slate-900/80 border border-slate-800 text-slate-200 rounded-tl-none'}`}>
              
              {/* Images sent by user */}
              {msg.images && (
                 <div className="mb-3">
                   <img src={`data:image/png;base64,${msg.images[0]}`} alt="User upload" className="rounded-lg max-h-48 object-cover border border-white/20" />
                 </div>
              )}

              {msg.isThinking && <div className="text-xs text-purple-400 mb-2 font-mono flex items-center gap-1"><Brain className="w-3 h-3" /> THOUGHT PROCESS COMPLETED</div>}
              
              <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>

              {/* Grounding Chips */}
              {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 pt-3 border-t border-slate-700/50">
                   {msg.groundingUrls.map((url, i) => (
                      <a key={i} href={url.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 bg-slate-800 rounded text-xs text-blue-400 hover:text-blue-300 hover:bg-slate-700 transition">
                         <Globe className="w-3 h-3" />
                         <span className="truncate max-w-[150px]">{url.title || 'Source'}</span>
                      </a>
                   ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl rounded-tl-none flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
              <span className="text-slate-400 text-sm">{thinkingMode ? 'Deep Thinking...' : 'Generating...'}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Controls */}
      <div className="p-4 z-20 bg-slate-950/90 border-t border-slate-800 backdrop-blur-lg">
        {uploadedFile && (
           <div className="mb-2 px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg flex items-center justify-between">
              <span className="text-xs text-slate-300 flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Image attached</span>
              <button onClick={() => setUploadedFile(null)} className="text-xs text-red-400 hover:underline">Remove</button>
           </div>
        )}
        <div className="max-w-4xl mx-auto flex gap-3 mb-3">
           <button onClick={() => { setUseSearch(!useSearch); setUseMaps(false); }} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${useSearch ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-slate-900 text-slate-500 border-slate-700 hover:border-slate-500'}`}>
              <Globe className="w-3.5 h-3.5" /> Google Search
           </button>
           <button onClick={() => { setUseMaps(!useMaps); setUseSearch(false); }} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${useMaps ? 'bg-amber-500/20 text-amber-400 border-amber-500/50' : 'bg-slate-900 text-slate-500 border-slate-700 hover:border-slate-500'}`}>
              <MapPin className="w-3.5 h-3.5" /> Google Maps
           </button>
           <button onClick={() => setThinkingMode(!thinkingMode)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${thinkingMode ? 'bg-purple-500/20 text-purple-400 border-purple-500/50' : 'bg-slate-900 text-slate-500 border-slate-700 hover:border-slate-500'}`}>
              <Brain className="w-3.5 h-3.5" /> Thinking Mode
           </button>
        </div>

        <div className="max-w-4xl mx-auto flex gap-4 items-end">
          <label className="p-3 text-slate-400 hover:text-white cursor-pointer transition">
             <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
             <Upload className="w-6 h-6" />
          </label>
          <div className="flex-1 bg-slate-900 border border-slate-700 rounded-xl flex items-center px-4 focus-within:border-blue-500/50 focus-within:ring-2 focus-within:ring-blue-500/20 transition">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={thinkingMode ? "Ask a complex reasoning question..." : "Ask Omni anything..."}
              className="w-full bg-transparent border-none outline-none text-white py-4 placeholder-slate-500"
            />
          </div>
          <button 
            onClick={handleSend} 
            disabled={(!input && !uploadedFile) || isLoading}
            className="p-4 bg-blue-600 hover:bg-blue-500 rounded-xl text-white disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg shadow-blue-500/20"
          >
            <Send className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;