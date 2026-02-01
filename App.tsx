
import React, { useState, useEffect, useRef } from 'react';
import StyleSelector from './components/StyleSelector';
import ImageUploader from './components/ImageUploader';
import { MovieStyle, GenerationState, AnalysisResponse, AspectRatio } from './types';
import { analyzePortraits, generateCinematicVideo } from './services/geminiService';
import { LOADING_MESSAGES } from './constants';

// Renamed interface to match the expected type name in the global environment
interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

declare global {
  interface Window {
    // Use the expected AIStudio type to avoid declaration conflicts
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [selectedStyle, setSelectedStyle] = useState<MovieStyle>(MovieStyle.SPIDER_VERSE);
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>(AspectRatio.PORTRAIT);
  const [images, setImages] = useState<(string | null)[]>([null, null, null]);
  const [genState, setGenState] = useState<GenerationState>({ status: 'idle' });
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      try {
        // Safe check for window.aistudio existence
        if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
          const selected = await window.aistudio.hasSelectedApiKey();
          setHasApiKey(selected);
        } else {
          // If aistudio is missing, we might be in a standard browser or it's still loading
          console.warn("AI Studio SDK not found yet, retrying with fallback check...");
          setTimeout(async () => {
            if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
              const selected = await window.aistudio.hasSelectedApiKey();
              setHasApiKey(selected);
            } else {
              // Fallback: Check if the environment variable is already available (custom deployments)
              const envKey = process.env.API_KEY;
              if (envKey && envKey !== 'undefined' && envKey.length > 5) {
                console.log("Found API key in environment variable, bypassing bridge.");
                setHasApiKey(true);
              } else {
                setHasApiKey(false);
              }
            }
          }, 1500);
        }
      } catch (e) {
        console.error("API Key check error", e);
        setHasApiKey(false);
      }
    };
    checkApiKey();
  }, []);

  const handleConnect = async () => {
    try {
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        // Mandatory: Assume success after triggering to avoid race condition
        setHasApiKey(true);
      } else {
        // If the bridge is missing but the user clicks connect, they likely have a key set via env
        // or want to try using the app regardless.
        console.warn("AI Studio bridge missing. Attempting to proceed with environment key.");
        setHasApiKey(true);
      }
    } catch (e) {
      console.error("Failed to open key selector", e);
      // Even on failure, allow proceeding as per guidelines
      setHasApiKey(true);
    }
  };

  const handleGenerate = async () => {
    const validImages = images.filter((img): img is string => img !== null);
    if (validImages.length < 2) {
      alert("Please upload at least 2 clear portrait frames.");
      return;
    }

    setGenState({ 
      status: 'analyzing', 
      progressMessage: "Deconstructing facial features...",
      aspectRatio: selectedRatio
    });

    try {
      const analysisResult = await analyzePortraits(validImages, selectedStyle, selectedRatio);
      setAnalysis(analysisResult);
      
      setGenState({ 
        status: 'generating', 
        progressMessage: `Initializing ${selectedRatio} synthesis...`,
        aspectRatio: selectedRatio
      });

      const videoUrl = await generateCinematicVideo(
        analysisResult.veo_master_prompt,
        selectedRatio,
        (msg) => setGenState(prev => ({ ...prev, progressMessage: msg }))
      );

      setGenState({ status: 'completed', videoUrl, aspectRatio: selectedRatio });
      setVideoLoaded(false); // Reset load state for new video
    } catch (err: any) {
      console.error("Generation sequence aborted:", err);
      const errorMsg = err.message || "The cinematic engine encountered a fatal error.";
      
      if (errorMsg.includes("Requested entity was not found") || errorMsg.includes("404") || errorMsg.includes("403")) {
        setHasApiKey(false);
        setGenState({ 
          status: 'error', 
          error: "API Access Error: Ensure your project has an active Billing Account linked and the Veo API is enabled. Access might be restricted for the current key." 
        });
      } else {
        setGenState({ status: 'error', error: errorMsg });
      }
    }
  };

  const reset = () => {
    setGenState({ status: 'idle' });
    setAnalysis(null);
    setVideoLoaded(false);
  };

  // If still checking for key, show a subtle loader
  if (hasApiKey === null) {
    return (
      <div className="min-h-screen bg-background-dark flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-2 border-primary/20 border-t-primary animate-spin rounded-full"></div>
        <p className="text-[10px] text-primary uppercase tracking-[0.3em] font-bold animate-pulse">Initializing Engine</p>
      </div>
    );
  }

  // Key Selection Screen (Landing Page)
  if (hasApiKey === false && genState.status === 'idle') {
    return (
      <div className="min-h-screen bg-background-dark flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-1000">
        <div className="mb-10 relative">
          <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full animate-pulse"></div>
          <span className="material-symbols-outlined text-8xl text-primary relative z-10 drop-shadow-[0_0_20px_rgba(43,108,238,0.6)]">movie_filter</span>
        </div>
        <h1 className="text-4xl font-bold mb-4 tracking-[0.2em] uppercase italic text-white font-display">REELME</h1>
        <p className="text-slate-400 max-w-sm mb-12 text-sm leading-relaxed tracking-wider uppercase opacity-80">
          Professional Cinematic Engine <br/>
          <span className="text-primary/80">Requires Cloud Integration</span>
        </p>
        <div className="flex flex-col gap-6 w-full max-w-xs">
          <button 
            onClick={handleConnect}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-5 rounded-2xl shadow-[0_10px_40px_rgba(43,108,238,0.4)] transition-all active:scale-95 text-xs tracking-[0.3em] uppercase"
          >
            Connect Engine
          </button>
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[10px] text-slate-500 hover:text-primary transition-colors uppercase tracking-widest font-bold border-b border-transparent hover:border-primary inline-block mx-auto"
          >
            Documentation & Keys
          </a>
        </div>
      </div>
    );
  }

  // Success / Completion Screen
  if (genState.status === 'completed' && genState.videoUrl) {
    const isLandscape = genState.aspectRatio === AspectRatio.LANDSCAPE;
    return (
      <div className="flex flex-col min-h-screen bg-background-dark animate-in zoom-in-95 duration-700">
        <header className="p-4 border-b border-white/5 flex justify-between items-center bg-background-dark/50 backdrop-blur-md sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">movie_filter</span>
            <h2 className="text-xl font-bold tracking-[0.2em] uppercase italic text-primary">REELME</h2>
          </div>
          <button onClick={reset} className="text-white/60 hover:text-white font-bold text-xs uppercase tracking-widest flex items-center gap-1 transition-colors group">
            <span className="material-symbols-outlined text-sm group-hover:rotate-180 transition-transform duration-500">restart_alt</span> NEW PROJECT
          </button>
        </header>
        
        <main className="flex-1 flex flex-col items-center p-4 overflow-y-auto pb-24">
          <div className={`w-full ${isLandscape ? 'max-w-4xl aspect-[16/9]' : 'max-w-[420px] aspect-[9/16]'} bg-black rounded-3xl overflow-hidden shadow-[0_0_100px_rgba(43,108,238,0.2)] border border-white/10 relative mb-8 transition-all duration-700 group`}>
            {!videoLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/50 backdrop-blur-lg">
                <div className="w-12 h-12 border-2 border-primary/20 border-t-primary animate-spin rounded-full mb-4"></div>
                <p className="text-[10px] text-primary uppercase tracking-[0.2em] animate-pulse">Loading Master Stream...</p>
              </div>
            )}
            <video 
              ref={videoRef}
              src={genState.videoUrl} 
              className={`w-full h-full object-cover transition-opacity duration-1000 ${videoLoaded ? 'opacity-100' : 'opacity-0'}`} 
              controls 
              autoPlay 
              loop
              muted
              playsInline
              onLoadedData={() => setVideoLoaded(true)}
            />
          </div>

          <div className="w-full max-w-lg bg-white/5 border border-white/10 rounded-2xl p-6 mb-8 backdrop-blur-sm animate-in slide-in-from-bottom-10">
            <h3 className="text-primary text-[10px] font-bold tracking-[0.4em] uppercase mb-4 border-b border-white/5 pb-2">Director's Commentary</h3>
            <p className="text-sm text-slate-300 italic leading-relaxed whitespace-pre-wrap font-light">
              "{analysis?.storyboard_summary}"
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-lg px-4 animate-in slide-in-from-bottom-20">
            <a 
              href={genState.videoUrl} 
              download={`reelme_cinematic_${Date.now()}.mp4`}
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-5 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] generate-glow"
            >
              <span className="material-symbols-outlined">download</span>
              DOWNLOAD MASTER (1080P)
            </a>
            <button 
              onClick={reset}
              className="w-full py-4 border border-white/10 text-white/50 rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/5 hover:text-white transition-all"
            >
              Discard and Retry
            </button>
          </div>
        </main>
      </div>
    );
  }

  const isWorking = genState.status === 'analyzing' || genState.status === 'generating';

  return (
    <div className="flex flex-col min-h-screen bg-background-dark pb-32">
      <header className="sticky top-0 z-50 bg-background-dark/80 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center p-4 pb-3 justify-between max-w-lg mx-auto">
          <div className="text-primary flex size-10 shrink-0 items-center">
            <span className="material-symbols-outlined text-3xl">movie_filter</span>
          </div>
          <h2 className="text-white text-xl font-bold leading-tight tracking-[0.2em] flex-1 text-center uppercase italic">REELME</h2>
          <div className="flex w-10 items-center justify-end">
            <button 
              onClick={handleConnect}
              title="Switch API Key"
              className="flex cursor-pointer items-center justify-center overflow-hidden rounded-full h-9 w-9 bg-primary/10 text-primary transition-all hover:bg-primary/20 border border-primary/20"
            >
              <span className="material-symbols-outlined text-xl">key</span>
            </button>
          </div>
        </div>
      </header>

      {!isWorking ? (
        <main className="flex-1 px-4 max-w-lg mx-auto w-full overflow-y-auto pt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <section className="mb-8">
            <h3 className="text-white text-2xl font-bold leading-tight tracking-tight uppercase font-display">Cinematic Studio</h3>
            <p className="text-slate-400 text-sm mt-1">Transform portraits into high-fidelity video.</p>
          </section>
          
          <section className="mt-8">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary mb-4 flex items-center gap-2">
              <span className="w-4 h-[1px] bg-primary/30"></span> 01 // Choose Visual Genre
            </h4>
            <StyleSelector selected={selectedStyle} onSelect={setSelectedStyle} />
          </section>

          <section className="mt-10">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary mb-4 flex items-center gap-2">
              <span className="w-4 h-[1px] bg-primary/30"></span> 02 // Set Cinematic Frame
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setSelectedRatio(AspectRatio.PORTRAIT)}
                className={`flex flex-col items-center justify-center gap-2 py-5 rounded-2xl border-2 transition-all ${selectedRatio === AspectRatio.PORTRAIT ? 'border-primary bg-primary/10 text-white selected-glow' : 'border-white/5 bg-white/5 text-slate-500 hover:bg-white/10'}`}
              >
                <span className="material-symbols-outlined text-3xl">stay_current_portrait</span>
                <span className="text-[10px] font-bold uppercase tracking-widest">Vertical (9:16)</span>
              </button>
              <button 
                onClick={() => setSelectedRatio(AspectRatio.LANDSCAPE)}
                className={`flex flex-col items-center justify-center gap-2 py-5 rounded-2xl border-2 transition-all ${selectedRatio === AspectRatio.LANDSCAPE ? 'border-primary bg-primary/10 text-white selected-glow' : 'border-white/5 bg-white/5 text-slate-500 hover:bg-white/10'}`}
              >
                <span className="material-symbols-outlined text-3xl">tv</span>
                <span className="text-[10px] font-bold uppercase tracking-widest">Widescreen (16:9)</span>
              </button>
            </div>
          </section>

          <section className="mt-10 mb-12">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary mb-4 flex items-center gap-2">
              <span className="w-4 h-[1px] bg-primary/30"></span> 03 // Upload Facial Identity
            </h4>
            <ImageUploader images={images} onImagesChange={setImages} />
          </section>

          {genState.error && (
            <div className="p-6 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-sm mb-8 animate-in shake-in">
               <div className="flex items-center gap-2 font-bold uppercase tracking-[0.1em] mb-4">
                 <span className="material-symbols-outlined text-lg">warning</span>
                 Engine Failure
               </div>
               <p className="leading-relaxed mb-4 text-xs font-light">{genState.error}</p>
               <button 
                 onClick={handleConnect}
                 className="w-full py-3 bg-red-500/20 hover:bg-red-500/30 text-white font-bold rounded-xl text-[10px] uppercase tracking-widest transition-all"
               >
                 Re-link Cinematic Key
               </button>
            </div>
          )}

          <div className="p-4 rounded-xl bg-white/5 flex items-start gap-3 border border-white/5 mb-12">
            <span className="material-symbols-outlined text-slate-500 text-sm mt-0.5">help</span>
            <p className="text-[10px] text-slate-500 leading-relaxed italic uppercase tracking-wider">
              Synthesis typically requires 60-90 seconds. Do not close the browser during generation.
            </p>
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-background-dark animate-in fade-in zoom-in-95 duration-1000">
          <div className="relative mb-12">
            <div className="w-48 h-48 rounded-full border-[2px] border-primary/10 border-t-primary animate-spin duration-[3000ms]"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="material-symbols-outlined text-7xl text-primary drop-shadow-[0_0_20px_rgba(43,108,238,0.6)] animate-pulse">movie_edit</span>
            </div>
          </div>
          <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-primary via-blue-400 to-primary bg-[length:200%_auto] animate-gradient-x bg-clip-text text-transparent uppercase tracking-[0.3em] font-display">
            {genState.status === 'analyzing' ? 'Decoding DNA' : 'Generating Cinematic'}
          </h2>
          <p className="text-slate-400 max-w-xs h-12 text-xs italic tracking-widest uppercase opacity-70">
            {genState.progressMessage}
          </p>
          
          <div className="mt-12 w-full max-w-xs space-y-4">
             {LOADING_MESSAGES.slice(0, 4).map((msg, i) => (
               <div key={i} className={`flex items-center gap-3 text-[9px] uppercase tracking-[0.3em] text-left transition-all duration-1000 ${i === 0 ? 'text-primary' : 'text-slate-700'}`}>
                 <div className={`w-1 h-1 rounded-full ${i === 0 ? 'bg-primary animate-pulse shadow-[0_0_8px_#2b6cee]' : 'bg-slate-800'}`}></div>
                 {msg}
               </div>
             ))}
          </div>
        </main>
      )}

      {!isWorking && (
        <div className="fixed bottom-0 left-0 w-full p-6 bg-gradient-to-t from-background-dark via-background-dark/95 to-transparent pt-12 z-50 flex flex-col items-center">
          <button 
            onClick={handleGenerate}
            disabled={images.filter(img => img !== null).length < 2}
            className="w-full max-w-lg bg-primary hover:bg-primary/90 disabled:bg-slate-900 disabled:text-slate-700 disabled:cursor-not-allowed text-white font-bold py-5 rounded-2xl flex items-center justify-center gap-3 shadow-[0_15px_50px_rgba(43,108,238,0.3)] transition-all active:scale-[0.98] group"
          >
            <span className="material-symbols-outlined group-hover:rotate-12 transition-transform">auto_fix_high</span>
            <span className="tracking-[0.3em] uppercase text-[10px] font-bold">Generate Cinematic Result</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
