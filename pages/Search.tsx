
import React, { useState, useRef, useCallback } from 'react';
import { User, Biometrics } from '../types';
import { searchCriminalDatabase, analyzeSuspectImage } from '../services/faceEngine';
import { db } from '../services/db';
import { Search as SearchIcon, Upload, Aperture, Loader2, AlertTriangle, FileUp, Scan } from 'lucide-react';

interface SearchPageProps {
  user: User;
  onResults: (results: any[], probeImage: string, analysis: string, telemetry: Biometrics | null) => void;
  setRightPanel: (panel: React.ReactNode) => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({ user, onResults, setRightPanel }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [deepSearch, setDeepSearch] = useState(false);
  const [loadingText, setLoadingText] = useState('Initializing...');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clear right panel on mount
  React.useEffect(() => {
    setRightPanel(null);
  }, []);

  const handleFile = async (file: File) => {
    setIsProcessing(true);
    setError(null);
    setLoadingText('Uploading to Secure Node...');
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Img = e.target?.result as string;
      try {
        setLoadingText(deepSearch ? 'Crawling Clearview Index & Face++ API...' : 'Querying Criminal Database...');
        const { results, telemetry } = await searchCriminalDatabase(file, deepSearch);
        
        // Save FORENSIC EVIDENCE (Base64) to log for playback
        db.logSearch({
            logId: Date.now().toString(),
            officerId: user.username,
            searchImagePath: base64Img, // Actual image data
            timestamp: new Date().toISOString(),
            resultCount: results.length,
            searchType: deepSearch ? 'DEEP_WEB' : 'LOCAL'
        });

        setLoadingText('Activating Neural Intelligence (Gemini)...');
        const analysis = await analyzeSuspectImage(base64Img);

        onResults(results, base64Img, analysis, telemetry);
      } catch (err: any) {
        setError(err.message || "Search Failed. Check API Configuration.");
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
    }
  }, [deepSearch]);

  return (
    <div className="flex items-center justify-center h-full w-full">
      <div className="w-[600px] bg-eagle-900 border border-eagle-800 rounded-xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 bg-eagle-950 border-b border-eagle-800 flex items-center space-x-3">
            <Scan className="text-blue-500 animate-pulse" />
            <div>
                <h2 className="text-lg font-bold text-white tracking-wide">New Investigation</h2>
                <p className="text-xs text-slate-500">Select source media to begin graph analysis.</p>
            </div>
        </div>

        {/* Content */}
        <div className="p-8">
            {error ? (
                 <div className="flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-red-900/50 bg-red-900/10 rounded-lg">
                    <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
                    <h3 className="text-lg font-bold text-red-400">SEARCH PROTOCOL FAILED</h3>
                    <p className="text-slate-400 text-sm mt-2 mb-6">{error}</p>
                    <button 
                        onClick={() => setError(null)}
                        className="px-6 py-2 bg-eagle-800 hover:bg-eagle-700 text-white rounded text-sm font-bold border border-eagle-700"
                    >
                        RESET SYSTEM
                    </button>
                </div>
            ) : isProcessing ? (
                <div className="flex flex-col items-center justify-center py-12">
                     <Loader2 className="w-16 h-16 text-blue-500 animate-spin mb-6" />
                     <h3 className="text-lg font-mono font-bold text-white tracking-widest uppercase">{loadingText}</h3>
                     <div className="w-64 h-1 bg-eagle-800 mt-4 rounded overflow-hidden">
                        <div className="h-full bg-blue-500 animate-progress"></div>
                     </div>
                </div>
            ) : (
                <div 
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={onDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`h-64 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group ${isDragOver ? 'border-blue-500 bg-blue-900/10' : 'border-eagle-700 hover:border-blue-500/50 hover:bg-eagle-800'}`}
                >
                    <div className="p-4 bg-eagle-950 rounded-full mb-4 border border-eagle-800 group-hover:scale-110 transition-transform">
                        <FileUp className="w-8 h-8 text-slate-400 group-hover:text-blue-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-300">Drop Source Image</h3>
                    <p className="text-xs text-slate-500 mt-1">or click to browse local drive</p>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={(e) => e.target.files && handleFile(e.target.files[0])} 
                        className="hidden" 
                        accept="image/*"
                    />
                </div>
            )}

            {/* Parameters Footer */}
            {!isProcessing && !error && (
                <div className="mt-6 flex items-center justify-between pt-6 border-t border-eagle-800">
                    <label className="flex items-center space-x-3 cursor-pointer group">
                        <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${deepSearch ? 'bg-purple-600' : 'bg-slate-700'}`}>
                            <div className={`w-3 h-3 bg-white rounded-full transition-transform ${deepSearch ? 'translate-x-4' : ''}`} />
                        </div>
                        <span className="text-xs font-medium text-slate-400 group-hover:text-white transition-colors">Include Web Deep Search</span>
                    </label>
                    <div className="text-xs text-slate-500 font-mono flex items-center">
                        <Aperture size={12} className="mr-1" /> ENGINE: FACE++ V3
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
