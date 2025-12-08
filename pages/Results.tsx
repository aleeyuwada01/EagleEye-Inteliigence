
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { SearchResult, Biometrics } from '../types';
import { 
    Activity, Fingerprint, MapPin, ExternalLink, RefreshCw, 
    Share2, User, FileText, AlertTriangle, ShieldCheck, Minimize2,
    Network, Map as MapIcon, Siren, Printer, Target, X
} from 'lucide-react';

// Declare Leaflet global type
declare const L: any;

interface ResultsPageProps {
  results: SearchResult[];
  probeImage: string;
  analysis: string;
  telemetry: Biometrics | null;
  onReset: () => void;
  setRightPanel: (panel: React.ReactNode) => void;
}

export const ResultsPage: React.FC<ResultsPageProps> = ({ results, probeImage, analysis, telemetry, onReset, setRightPanel }) => {
  const [viewMode, setViewMode] = useState<'GRAPH' | 'MAP'>('GRAPH');
  const [showAlertOverlay, setShowAlertOverlay] = useState(false);
  const [showRelativeWarning, setShowRelativeWarning] = useState(false);
  
  // Watchlist Logic
  const highValueTarget = results.find(r => r.suspect.status === 'WANTED' && r.matchType === 'EXACT');
  const hasRelativeMatch = results.some(r => r.matchType === 'RELATIVE');

  // Trigger alert overlay on mount if target found
  useEffect(() => {
    if (highValueTarget) {
        setShowAlertOverlay(true);
        const timer = setTimeout(() => setShowAlertOverlay(false), 3000); // 3s full screen alert
        return () => clearTimeout(timer);
    }
  }, [highValueTarget]);

  // Trigger Relative Warning on mount if applicable
  useEffect(() => {
    if (hasRelativeMatch) {
        setShowRelativeWarning(true);
    }
  }, [hasRelativeMatch]);

  // Prepare data for the graph visualization
  const exactMatches = results.filter(r => r.matchType === 'EXACT');
  const relativeMatches = results.filter(r => r.matchType === 'RELATIVE');
  
  // Calculate stats for histogram
  const stats = useMemo(() => {
    return {
        total: results.length,
        exact: exactMatches.length,
        relative: relativeMatches.length,
        locations: [...new Set(results.map(r => r.suspect.location))].length
    };
  }, [results]);

  // Handle Print / Export
  const handlePrint = () => {
    window.print();
  };

  // Set the Right Panel content on mount (Sidebar Inspector)
  React.useEffect(() => {
    setRightPanel(
        <div className="h-full flex flex-col no-print">
            {/* Header */}
            <div className="p-3 border-b border-eagle-800 flex justify-between items-center bg-eagle-800/50">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Histogram</span>
                <Minimize2 size={14} className="text-slate-500 cursor-pointer" />
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-6">
                
                {/* Object Types Section */}
                <div>
                    <h4 className="text-xxs font-bold text-slate-500 uppercase mb-3 flex items-center">
                        <User size={10} className="mr-1" /> Object Types
                    </h4>
                    <div className="space-y-2">
                        <BarItem label="Person" value={stats.total} total={stats.total} color="bg-blue-500" />
                        <BarItem label="Location" value={stats.locations} total={stats.total} color="bg-emerald-500" />
                        <BarItem label="Evidence" value={1} total={5} color="bg-purple-500" />
                    </div>
                </div>

                {/* Biometrics Section */}
                {telemetry && (
                    <div className="border-t border-eagle-800 pt-4">
                        <h4 className="text-xxs font-bold text-slate-500 uppercase mb-3 flex items-center">
                            <Activity size={10} className="mr-1" /> Biometric Properties
                        </h4>
                        
                        <div className="bg-eagle-950 rounded p-3 space-y-3 border border-eagle-800">
                             <div className="flex justify-between">
                                <span className="text-xs text-slate-400">Est. Age</span>
                                <span className="text-xs font-mono text-white">{telemetry.age.value}</span>
                             </div>
                             <div className="w-full bg-eagle-800 h-1 rounded overflow-hidden">
                                <div className="bg-blue-500 h-full" style={{width: `${(telemetry.age.value / 100) * 100}%`}}></div>
                             </div>

                             <div className="flex justify-between">
                                <span className="text-xs text-slate-400">Gender</span>
                                <span className="text-xs font-mono text-white">{telemetry.gender.value}</span>
                             </div>
                             
                             <div className="flex justify-between">
                                <span className="text-xs text-slate-400">Emotion</span>
                                <span className="text-xs font-mono text-white uppercase">{Object.keys(telemetry.emotion).reduce((a, b) => telemetry.emotion[a] > telemetry.emotion[b] ? a : b)}</span>
                             </div>
                        </div>
                    </div>
                )}

                {/* AI Analysis Section */}
                <div className="border-t border-eagle-800 pt-4">
                     <h4 className="text-xxs font-bold text-slate-500 uppercase mb-3 flex items-center">
                        <FileText size={10} className="mr-1" /> Forensic Notes
                    </h4>
                    <div className="text-xs font-mono text-slate-400 bg-eagle-950 p-2 rounded border border-eagle-800 leading-relaxed max-h-60 overflow-y-auto">
                        {analysis}
                    </div>
                </div>

                {/* Actions */}
                <div className="border-t border-eagle-800 pt-4 space-y-2">
                     <button onClick={handlePrint} className="w-full py-2 bg-eagle-800 hover:bg-eagle-700 border border-eagle-700 text-white text-xs font-bold rounded flex items-center justify-center">
                        <Printer size={12} className="mr-2" /> Print Case File
                     </button>
                     <button onClick={onReset} className="w-full py-2 bg-transparent hover:bg-eagle-800 border border-eagle-700 text-slate-400 text-xs font-bold rounded flex items-center justify-center">
                        <RefreshCw size={12} className="mr-2" /> New Investigation
                     </button>
                </div>
            </div>
        </div>
    );
    return () => setRightPanel(null); // Cleanup on unmount
  }, [analysis, telemetry, stats, onReset]);

  return (
    <div className="h-full w-full relative flex flex-col printable-report">
        
        {/* Full Screen Red Alert Overlay */}
        {showAlertOverlay && (
            <div className="fixed inset-0 z-50 bg-red-950/90 flex flex-col items-center justify-center animate-in fade-in duration-300 no-print">
                <Siren className="w-32 h-32 text-red-500 animate-bounce mb-8" />
                <h1 className="text-6xl font-bold text-white tracking-widest animate-pulse">RED ALERT</h1>
                <h2 className="text-2xl text-red-300 mt-4 font-mono">HIGH VALUE TARGET IDENTIFIED</h2>
                <div className="mt-8 text-xl font-bold text-white bg-red-900 border-2 border-red-500 px-8 py-4 rounded-lg">
                    {highValueTarget?.suspect.name} - {highValueTarget?.suspect.status}
                </div>
            </div>
        )}

        {/* Print Header (Visible only in Print Mode) */}
        <div className="print-header hidden">
            <h1 className="text-2xl font-bold">CONFIDENTIAL INTELLIGENCE REPORT</h1>
            <div className="text-sm">EagleEye Nigeria | Generated: {new Date().toLocaleDateString()}</div>
        </div>

        {/* Watchlist Alert Banner */}
        {highValueTarget && (
            <div className="bg-red-900/90 border-b border-red-700 p-3 flex items-center justify-between animate-pulse no-print shrink-0">
                <div className="flex items-center space-x-3 text-white font-bold">
                    <Siren className="animate-bounce" />
                    <span>HIGH VALUE TARGET IDENTIFIED: {highValueTarget.suspect.name} ({highValueTarget.suspect.status})</span>
                </div>
                <button className="px-3 py-1 bg-white text-red-900 text-xs font-bold rounded">NOTIFY COMMAND</button>
            </div>
        )}

        {/* Relative Match Warning Banner */}
        {showRelativeWarning && !highValueTarget && (
            <div className="bg-yellow-900/90 border-b border-yellow-700 p-3 flex items-center justify-between animate-in slide-in-from-top duration-500 no-print shrink-0 relative z-30">
                 <div className="flex items-center space-x-3 text-white">
                    <AlertTriangle className="text-yellow-500 animate-pulse" size={20} />
                    <div>
                        <span className="font-bold text-yellow-400 block text-sm">POTENTIAL FAMILIAL LINK DETECTED</span>
                        <span className="text-xs text-yellow-200/80">Genetic similarity indicates possible kinship. Investigate known associates and relatives.</span>
                    </div>
                </div>
                <button 
                    onClick={() => setShowRelativeWarning(false)}
                    className="p-1 hover:bg-yellow-800 rounded text-yellow-500"
                >
                    <X size={16} />
                </button>
            </div>
        )}

        {/* View Toggle Bar (Hidden on Print) */}
        <div className="absolute top-4 left-4 z-20 flex space-x-1 bg-eagle-900 border border-eagle-800 rounded-lg p-1 shadow-xl no-print">
             <button 
                onClick={() => setViewMode('GRAPH')}
                className={`px-3 py-1.5 rounded flex items-center space-x-2 text-xs font-bold transition-colors ${viewMode === 'GRAPH' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-eagle-800'}`}
             >
                <Network size={14} />
                <span>Link Graph</span>
             </button>
             <button 
                onClick={() => setViewMode('MAP')}
                className={`px-3 py-1.5 rounded flex items-center space-x-2 text-xs font-bold transition-colors ${viewMode === 'MAP' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-eagle-800'}`}
             >
                <MapIcon size={14} />
                <span>Geo Map</span>
             </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 relative overflow-hidden bg-eagle-950">
            {viewMode === 'GRAPH' ? (
                <GraphView results={results} probeImage={probeImage} />
            ) : (
                <MapView results={results} probeImage={probeImage} />
            )}
        </div>

        {/* Print Footer Details (Visible only in Print) */}
        <div className="hidden print-block mt-4 p-4 border-t border-gray-300 text-sm">
            <h3 className="font-bold mb-2">Forensic Summary</h3>
            <p className="mb-2">{analysis}</p>
            {telemetry && <p>Biometrics: {telemetry.gender.value}, {telemetry.age.value} years</p>}
        </div>
    </div>
  );
};

// --- Sub Components ---

const GraphView: React.FC<{ results: SearchResult[], probeImage: string }> = ({ results, probeImage }) => {
    return (
        <div className="absolute inset-0 flex items-center justify-center p-10">
            {/* SVG Connections Layer */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                <defs>
                    <marker id="head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" fill="#334155" />
                    </marker>
                </defs>
                {results.map((_, i) => {
                    const yOffset = (i - (results.length - 1) / 2) * 120;
                    return (
                        <line 
                            key={i} 
                            x1="50%" y1="50%" 
                            x2="70%" y2={`calc(50% + ${yOffset}px)`} 
                            stroke={_.matchType === 'EXACT' ? '#ef4444' : '#eab308'} 
                            strokeWidth="1" 
                            strokeOpacity="0.5"
                        />
                    );
                })}
            </svg>

            <div className="relative z-10 flex items-center justify-center w-full h-full">
                {/* Center Probe Node */}
                <div className="absolute left-[30%] top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center group cursor-grab active:cursor-grabbing">
                    <div className="w-24 h-24 rounded-full border-4 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.5)] overflow-hidden relative bg-black print:border-black">
                        <img src={probeImage.startsWith('data:') ? probeImage : `data:image/jpeg;base64,${probeImage}`} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 ring-1 ring-white/20 rounded-full"></div>
                    </div>
                    <div className="mt-3 bg-eagle-900/80 backdrop-blur px-3 py-1 rounded border border-blue-500/50 text-center no-print">
                        <div className="text-xs font-bold text-blue-400">PROBE_TARGET</div>
                        <div className="text-[10px] text-slate-500 font-mono">IMG_SOURCE_001</div>
                    </div>
                </div>

                {/* Result Nodes */}
                <div className="absolute right-[20%] top-1/2 -translate-y-1/2 w-64 flex flex-col items-center justify-center space-y-6">
                    {results.length === 0 && (
                        <div className="text-slate-500 text-sm italic">No Entities Linked</div>
                    )}
                    
                    {results.map((res, idx) => (
                        <div key={idx} className="relative group flex items-center transform transition-all hover:scale-105 hover:z-50">
                            <div className="w-2 h-2 rounded-full bg-slate-600 mr-2 no-print"></div>
                            <div className={`w-64 bg-eagle-900 border rounded-lg p-2 flex items-start space-x-3 shadow-xl ${res.matchType === 'EXACT' ? 'border-red-500/50 shadow-red-900/20' : 'border-yellow-500/50 shadow-yellow-900/20'} print:border-black print:shadow-none`}>
                                <div className="w-12 h-12 rounded bg-black shrink-0 overflow-hidden border border-slate-700">
                                    <img src={res.suspect.imageUrl} className="w-full h-full object-cover" />
                                </div>
                                <div className="overflow-hidden">
                                    <div className="flex justify-between items-center w-full">
                                        <h4 className="text-xs font-bold text-white truncate print:text-black">{res.suspect.name}</h4>
                                        <span className={`text-[10px] font-mono px-1 rounded ${res.matchType === 'EXACT' ? 'bg-red-900 text-red-400' : 'bg-yellow-900 text-yellow-400'} print:border print:border-black`}>
                                            {res.confidence.toFixed(0)}%
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 truncate mt-0.5 print:text-black">{res.suspect.crime}</p>
                                    <div className="flex items-center space-x-2 mt-1">
                                        <span className="text-[10px] text-slate-500 flex items-center print:text-black"><Fingerprint size={8} className="mr-0.5"/> {res.suspect.nin}</span>
                                        <span className="text-[10px] text-slate-500 flex items-center print:text-black"><MapPin size={8} className="mr-0.5"/> {res.suspect.location}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Legend */}
            <div className="absolute bottom-4 left-4 pointer-events-none no-print">
                <div className="bg-eagle-900/80 backdrop-blur border border-eagle-800 p-3 rounded">
                    <h3 className="text-xs font-bold text-slate-300 mb-2">LINK ANALYSIS</h3>
                    <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                            <div className="w-3 h-0.5 bg-red-500"></div>
                            <span className="text-[10px] text-slate-400">Confirmed Match ({'>'}90%)</span>
                        </div>
                        <div className="flex items-center space-x-2">
                            <div className="w-3 h-0.5 bg-yellow-500"></div>
                            <span className="text-[10px] text-slate-400">Genetic/Kinship ({'>'}60%)</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const MapView: React.FC<{ results: SearchResult[], probeImage: string }> = ({ results, probeImage }) => {
    const mapRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!mapRef.current) return;
        if (!L) return;

        // Cleanup existing map if strict mode renders twice
        const container = L.DomUtil.get(mapRef.current);
        if(container != null){
          container._leaflet_id = null;
        }

        // Default Center (Abuja)
        const ABUJA = [9.0765, 7.3986];

        // Initialize Map
        const map = L.map(mapRef.current, {
            zoomControl: false,
            attributionControl: false
        }).setView(ABUJA, 6);

        // Dark Mode Map Tiles (CartoDB Dark Matter)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(map);

        // Add Zoom Control at bottom right
        L.control.zoom({ position: 'bottomright' }).addTo(map);

        // 1. Plot "Crime Scene" / Search Origin (Mocked for Demo as Abuja Center)
        const crimeSceneIcon = L.divIcon({
            className: 'custom-div-icon',
            html: `<div class="relative flex items-center justify-center">
                    <div class="absolute w-12 h-12 bg-blue-500/20 rounded-full animate-ping"></div>
                    <div class="relative w-4 h-4 bg-blue-500 border-2 border-white rounded-full shadow-lg"></div>
                   </div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        });

        const sceneMarker = L.marker(ABUJA, { icon: crimeSceneIcon }).addTo(map);
        sceneMarker.bindPopup(`
            <div class="text-xs font-mono p-1 text-slate-900">
                <strong class="text-blue-600 block mb-1">INVESTIGATION CENTER</strong>
                <span>Abuja, FCT (Simulated)</span>
            </div>
        `);

        // Add Radius Circle (500km Operation Range)
        L.circle(ABUJA, {
            color: '#3b82f6',
            fillColor: '#3b82f6',
            fillOpacity: 0.05,
            radius: 200000,
            weight: 1,
            dashArray: '5, 10'
        }).addTo(map);

        // 2. Plot Suspects
        const markers: any[] = [sceneMarker];

        results.forEach(res => {
            if (res.suspect.coordinates) {
                const { lat, lng } = res.suspect.coordinates;
                const isExact = res.matchType === 'EXACT';
                const color = isExact ? '#ef4444' : '#eab308'; // Red or Amber
                const borderColor = isExact ? 'border-red-500' : 'border-yellow-500';

                // Tactical Icon with Image Thumbnail if available
                const iconHtml = res.suspect.imageUrl 
                    ? `<div class="relative group">
                         <div class="w-8 h-8 rounded-full border-2 ${borderColor} overflow-hidden bg-black shadow-[0_0_15px_${color}] relative z-10">
                            <img src="${res.suspect.imageUrl}" class="w-full h-full object-cover" />
                         </div>
                         <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-${isExact ? 'red-500' : 'yellow-500'}"></div>
                       </div>`
                    : `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 10px ${color};"></div>`;

                const icon = L.divIcon({
                    className: 'custom-div-icon',
                    html: iconHtml,
                    iconSize: [32, 32],
                    iconAnchor: [16, 36] // Anchor tip to location
                });

                const marker = L.marker([lat, lng], { icon }).addTo(map);
                
                // Draw line to Crime Scene
                const latlngs = [ABUJA, [lat, lng]];
                const polyline = L.polyline(latlngs, {
                    color: color, 
                    weight: 1, 
                    opacity: 0.3, 
                    dashArray: '4, 4'
                }).addTo(map);

                marker.bindPopup(`
                    <div style="min-width: 180px; font-family: 'JetBrains Mono', monospace;">
                        <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                            <div style="width: 40px; height: 40px; background: #000; border-radius: 4px; overflow: hidden;">
                                <img src="${res.suspect.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;" />
                            </div>
                            <div>
                                <strong style="color: #0f172a; display:block; font-size: 12px;">${res.suspect.name}</strong>
                                <div style="font-size:10px; color: #64748b;">${res.suspect.crime}</div>
                            </div>
                        </div>
                        <div style="font-size:10px; padding-top: 4px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between;">
                             <span style="color: #64748b;">Confidence</span>
                             <strong style="color: ${color}">${res.confidence.toFixed(1)}%</strong>
                        </div>
                    </div>
                `);
                markers.push(marker);
            }
        });

        // Fit bounds if markers exist
        if (markers.length > 0) {
            const group = L.featureGroup(markers);
            map.fitBounds(group.getBounds().pad(0.1));
        }

        return () => {
            map.remove();
        };
    }, [results]);

    return (
        <div className="w-full h-full bg-eagle-950 relative">
             <div ref={mapRef} className="w-full h-full z-10" />
             
             {/* Map Overlay HUD */}
             <div className="absolute top-4 right-4 z-20 bg-eagle-900/90 backdrop-blur p-3 rounded border border-eagle-800 text-xs text-slate-400 font-mono no-print shadow-xl">
                 <div className="font-bold text-white mb-2 flex items-center">
                    <Target size={14} className="mr-2 text-blue-500" />
                    GEO-INTEL LAYER
                 </div>
                 <div className="space-y-1">
                     <div className="flex justify-between w-40">
                         <span>Suspects Plot:</span>
                         <span className="text-white">{results.filter(r => r.suspect.coordinates).length}</span>
                     </div>
                     <div className="flex justify-between w-40">
                         <span>Op. Radius:</span>
                         <span className="text-blue-400">200KM</span>
                     </div>
                 </div>
             </div>

             <div className="absolute bottom-4 right-4 z-20 bg-eagle-900/80 backdrop-blur p-3 rounded border border-eagle-800 text-xs text-slate-400 font-mono no-print">
                 <div className="flex items-center space-x-2 mb-1">
                     <div className="w-3 h-3 rounded-full border-2 border-red-500 bg-black"></div>
                     <span>Exact Match</span>
                 </div>
                 <div className="flex items-center space-x-2">
                     <div className="w-3 h-3 rounded-full border-2 border-yellow-500 bg-black"></div>
                     <span>Relative</span>
                 </div>
                 <div className="flex items-center space-x-2 mt-1 pt-1 border-t border-eagle-700">
                     <div className="w-3 h-3 rounded-full bg-blue-500 border-2 border-white"></div>
                     <span>Investigation Center</span>
                 </div>
             </div>
        </div>
    );
};

const BarItem = ({ label, value, total, color }: { label: string, value: number, total: number, color: string }) => (
    <div className="flex items-center space-x-2 text-xxs group cursor-pointer hover:bg-eagle-800 p-1 rounded">
        <div className="w-4 h-4 flex items-center justify-center">
            {label === 'Person' ? <User size={10} className="text-slate-400" /> : <ShieldCheck size={10} className="text-slate-400" />}
        </div>
        <div className="flex-1">
            <div className="flex justify-between mb-0.5">
                <span className="text-slate-300 font-medium">{label}</span>
                <span className="text-slate-500">{value}</span>
            </div>
            <div className="w-full h-1.5 bg-eagle-950 rounded-full overflow-hidden">
                <div className={`h-full ${color}`} style={{ width: `${(value / (total || 1)) * 100}%` }}></div>
            </div>
        </div>
    </div>
);
