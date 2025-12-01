import React, { useState } from 'react';
import { generateImage, editImage, generateVideo } from '../../services/geminiService';
import { Loader2, Wand2, Video, Image as ImageIcon, Download, Settings } from 'lucide-react';

type Tab = 'generate' | 'edit' | 'video';

const Visual: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('generate');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [resolution, setResolution] = useState('1K');
  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async () => {
    if (!prompt) return;
    setIsLoading(true);
    setError(null);
    setResultUrl(null);

    try {
      if (activeTab === 'generate') {
        const images = await generateImage(prompt, aspectRatio, resolution);
        if (images.length) setResultUrl(`data:image/png;base64,${images[0]}`);
      } else if (activeTab === 'edit' && baseImage) {
        const images = await editImage(baseImage, prompt);
        if (images.length) setResultUrl(`data:image/png;base64,${images[0]}`);
      } else if (activeTab === 'video') {
        const url = await generateVideo(prompt, aspectRatio === '16:9' || aspectRatio === '9:16' ? aspectRatio : '16:9');
        setResultUrl(url);
      }
    } catch (err: any) {
      console.error(err);
      if (err.message && err.message.includes('Select API Key')) {
         setError("Please select a paid API Key via the popup to use this feature.");
      } else {
         setError("Generation failed. Check console or API limits.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setBaseImage((reader.result as string).split(',')[1]);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="h-full bg-slate-950 flex flex-col relative overflow-y-auto">
      {/* Header */}
      <div className="p-8 pb-4">
        <h2 className="text-3xl font-bold text-white mb-2">Visual Studio</h2>
        <p className="text-slate-400">Create worlds with Gemini 3 Pro Image & Veo.</p>
      </div>

      {/* Tabs */}
      <div className="px-8 flex gap-6 border-b border-slate-800">
        {[
          { id: 'generate', label: 'Generate', icon: ImageIcon },
          { id: 'edit', label: 'Magic Edit', icon: Wand2 },
          { id: 'video', label: 'Veo Video', icon: Video },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => { setActiveTab(t.id as Tab); setResultUrl(null); setError(null); }}
            className={`flex items-center gap-2 pb-4 text-sm font-medium transition border-b-2
              ${activeTab === t.id ? 'text-cyan-400 border-cyan-400' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Controls Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
            <div className="mb-6">
              <label className="block text-slate-300 text-sm font-medium mb-2">Prompt</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={activeTab === 'edit' ? "Add a retro filter, remove background..." : "A cyberpunk city in rain..."}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 text-white text-sm focus:border-cyan-500 outline-none min-h-[120px]"
              />
            </div>

            {/* Dynamic Controls based on Tab */}
            {activeTab !== 'edit' && (
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-2">Aspect Ratio</label>
                  <select 
                    value={aspectRatio} 
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs outline-none"
                  >
                    <option value="1:1">1:1 (Square)</option>
                    <option value="16:9">16:9 (Landscape)</option>
                    <option value="9:16">9:16 (Portrait)</option>
                    {activeTab === 'generate' && <option value="4:3">4:3</option>}
                    {activeTab === 'generate' && <option value="3:4">3:4</option>}
                  </select>
                </div>
                {activeTab === 'generate' && (
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-2">Resolution</label>
                    <select 
                      value={resolution} 
                      onChange={(e) => setResolution(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs outline-none"
                    >
                      <option value="1K">1K (Standard)</option>
                      <option value="2K">2K (High)</option>
                      <option value="4K">4K (Ultra)</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'edit' && (
               <div className="mb-6">
                 <label className="block text-slate-400 text-xs font-medium mb-2">Base Image</label>
                 <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-700 border-dashed rounded-xl cursor-pointer hover:border-cyan-500 transition bg-slate-950/50">
                    {baseImage ? (
                      <img src={`data:image/png;base64,${baseImage}`} className="h-full object-contain" />
                    ) : (
                      <div className="flex flex-col items-center pt-5 pb-6 text-slate-500">
                        <ImageIcon className="w-8 h-8 mb-2" />
                        <p className="text-xs">Click to upload</p>
                      </div>
                    )}
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                 </label>
               </div>
            )}

            <button 
              onClick={handleAction}
              disabled={isLoading || !prompt || (activeTab === 'edit' && !baseImage)}
              className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold rounded-xl transition shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : <Wand2 className="w-5 h-5" />}
              {activeTab === 'generate' ? 'Generate Art' : activeTab === 'video' ? 'Create Video' : 'Edit Image'}
            </button>
            
            {(activeTab === 'video' || (activeTab === 'generate' && resolution !== '1K')) && (
               <p className="mt-4 text-[10px] text-slate-500 text-center">
                 Requires Paid API Key Selection via Popup
               </p>
            )}
          </div>
        </div>

        {/* Preview Column */}
        <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 flex items-center justify-center relative overflow-hidden min-h-[400px]">
           {/* Grid Pattern */}
           <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#475569 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
           
           {isLoading ? (
             <div className="flex flex-col items-center gap-4 z-10">
               <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
               <p className="text-cyan-400 animate-pulse font-medium">Creating Masterpiece...</p>
             </div>
           ) : resultUrl ? (
              <div className="relative group z-10 max-w-full max-h-full p-4">
                 {activeTab === 'video' ? (
                   <video src={resultUrl} controls autoPlay loop className="max-h-[600px] rounded-lg shadow-2xl" />
                 ) : (
                   <img src={resultUrl} alt="Generated" className="max-h-[600px] rounded-lg shadow-2xl" />
                 )}
                 <a href={resultUrl} download={`omni-${Date.now()}.${activeTab === 'video' ? 'mp4' : 'png'}`} className="absolute top-6 right-6 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition">
                    <Download className="w-5 h-5" />
                 </a>
              </div>
           ) : (
             <div className="text-slate-600 flex flex-col items-center z-10">
               {activeTab === 'video' ? <Video className="w-16 h-16 mb-4 opacity-20" /> : <ImageIcon className="w-16 h-16 mb-4 opacity-20" />}
               <p>Output will appear here</p>
             </div>
           )}
           
           {error && (
             <div className="absolute bottom-4 left-4 right-4 p-4 bg-red-500/10 border border-red-500/50 text-red-400 rounded-lg text-sm text-center">
               {error}
             </div>
           )}
        </div>

      </div>
    </div>
  );
};

export default Visual;