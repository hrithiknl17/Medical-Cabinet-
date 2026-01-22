
import React, { useState, useRef, useEffect } from 'react';
import { VideoGenerationState } from '../types';
import { generateHealthVideo } from '../geminiService';

const loadingMessages = [
  "Preparing cinematic visualization...",
  "Analyzing report structure...",
  "Synthesizing medical animation...",
  "Applying soft medical studio lighting...",
  "Almost there, finalizing frames...",
  "Checking for visual clarity...",
  "Ready to visualize your health data."
];

const HealthAnimator: React.FC = () => {
  const [state, setState] = useState<VideoGenerationState>({ status: 'idle', progress: 0 });
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Animate this medical data with smooth floating transitions and clinical aesthetics.');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [msgIndex, setMsgIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: any;
    if (state.status === 'processing') {
      interval = setInterval(() => {
        setMsgIndex(prev => (prev + 1) % loadingMessages.length);
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [state.status]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startGeneration = async () => {
    if (!previewImage) return;

    setState({ status: 'checking_key', progress: 10 });
    
    // Check for API Key
    try {
      // @ts-ignore: window.aistudio is pre-configured and valid in the execution context
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        // @ts-ignore: window.aistudio is pre-configured and valid in the execution context
        await window.aistudio.openSelectKey();
        // Proceed after opening dialog to mitigate race conditions
      }
    } catch (e) {
      console.error("Key selection failed", e);
    }

    setState({ status: 'processing', progress: 30 });
    
    try {
      const base64 = previewImage.split(',')[1];
      const videoUrl = await generateHealthVideo(base64, prompt, aspectRatio);
      setState({ status: 'completed', progress: 100, videoUrl });
    } catch (error: any) {
      if (error.message === 'API_KEY_ERROR') {
        setState({ 
          status: 'error', 
          progress: 0, 
          error: 'Paid API key required. Please select one with billing enabled.' 
        });
      } else {
        setState({ 
          status: 'error', 
          progress: 0, 
          error: error.message || 'Generation failed. Please try again.' 
        });
      }
    }
  };

  const reset = () => {
    setState({ status: 'idle', progress: 0 });
    setPreviewImage(null);
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="bg-white rounded-3xl shadow-xl border overflow-hidden">
        {/* Header Section */}
        <div className="p-8 border-b bg-gradient-to-r from-blue-600 to-indigo-700 text-white relative">
          <div className="relative z-10">
            <h2 className="text-3xl font-bold mb-2">Health Record Animator</h2>
            <p className="text-blue-100 opacity-90 max-w-xl">
              Turn your static medical reports, prescriptions, or medicine photos into a professional cinematic visualization using Veo AI.
            </p>
          </div>
          <div className="absolute top-0 right-0 p-8 opacity-20 transform translate-x-4 -translate-y-4">
             <svg className="w-48 h-48" fill="currentColor" viewBox="0 0 24 24">
               <path d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" />
             </svg>
          </div>
        </div>

        <div className="p-8">
          {state.status === 'idle' && (
            <div className="space-y-8 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">1. Upload Source Image</label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-200 rounded-2xl h-64 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all group overflow-hidden bg-slate-50 relative"
                    >
                      {previewImage ? (
                        <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform mb-4">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <p className="text-gray-500 font-medium">Click to select health record image</p>
                          <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 10MB</p>
                        </>
                      )}
                    </div>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">2. Animation Style</label>
                    <textarea 
                      className="w-full h-32 p-4 border rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm leading-relaxed text-gray-700 bg-slate-50"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Describe how you want to animate the image..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">3. Aspect Ratio</label>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => setAspectRatio('16:9')}
                        className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all border-2 ${aspectRatio === '16:9' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-slate-100 hover:border-blue-200'}`}
                      >
                        Landscape (16:9)
                      </button>
                      <button 
                        onClick={() => setAspectRatio('9:16')}
                        className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all border-2 ${aspectRatio === '9:16' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-slate-100 hover:border-blue-200'}`}
                      >
                        Portrait (9:16)
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-col items-center">
                <button 
                  onClick={startGeneration}
                  disabled={!previewImage}
                  className="w-full max-w-sm bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 px-8 rounded-2xl font-bold text-lg shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none flex items-center justify-center gap-3"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" />
                  </svg>
                  Generate AI Video
                </button>
                <p className="mt-4 text-xs text-gray-400 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Requires a paid API key from a billing-enabled GCP project.
                </p>
              </div>
            </div>
          )}

          {state.status === 'processing' && (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-8">
              <div className="relative">
                <div className="w-32 h-32 border-8 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                   <svg className="w-12 h-12 text-blue-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" />
                  </svg>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-gray-800 transition-opacity duration-500">{loadingMessages[msgIndex]}</h3>
                <p className="text-gray-500 max-w-md mx-auto">This usually takes 1-3 minutes. We are creating high-quality animation frames for you.</p>
              </div>
              <div className="w-full max-w-md bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full animate-progress" style={{ width: '80%' }}></div>
              </div>
            </div>
          )}

          {state.status === 'completed' && (
            <div className="space-y-8 animate-fade-in flex flex-col items-center">
              <div className={`w-full max-w-2xl bg-black rounded-3xl overflow-hidden shadow-2xl ${aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'}`}>
                <video src={state.videoUrl} controls autoPlay loop className="w-full h-full" />
              </div>
              
              <div className="flex gap-4 w-full max-w-sm">
                <button 
                  onClick={reset}
                  className="flex-1 py-4 border border-gray-300 rounded-2xl font-bold text-gray-600 hover:bg-gray-50 transition-all"
                >
                  Create Another
                </button>
                <a 
                  href={state.videoUrl} 
                  download="health-visualization.mp4"
                  className="flex-1 py-4 bg-green-600 text-white rounded-2xl font-bold text-center hover:bg-green-700 shadow-lg transition-all"
                >
                  Download
                </a>
              </div>
            </div>
          )}

          {state.status === 'error' && (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-6">
              <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-gray-800">Something went wrong</h3>
                <p className="text-red-600 font-medium max-w-md">{state.error}</p>
                {state.error?.includes("Paid API key") && (
                  <p className="text-gray-500 text-sm mt-4">
                    Veo requires a paid tier API key. Check your 
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-blue-600 underline mx-1">billing docs</a> 
                    and re-select your key.
                  </p>
                )}
              </div>
              <button 
                onClick={reset}
                className="bg-gray-800 text-white py-3 px-8 rounded-xl font-bold hover:bg-gray-700 transition-all"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes progress {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(0); }
        }
        .animate-progress {
          animation: progress 60s ease-out forwards;
        }
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default HealthAnimator;
