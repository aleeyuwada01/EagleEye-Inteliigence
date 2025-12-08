
import React, { useEffect, useRef, useState } from 'react';
import { db } from '../services/db';
import { Suspect } from '../types';
import { Target, Map as MapIcon, Filter, Layers, Navigation, RefreshCw, UserCheck, AlertTriangle } from 'lucide-react';

declare const L: any;

interface GlobalMapProps {
    onEditSuspect?: (suspect: Suspect) => void;
}

export const GlobalMap: React.FC<GlobalMapProps> = ({ onEditSuspect }) => {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstance = useRef<any>(null);
    const routeLineRef = useRef<any>(null);
    
    const [suspects, setSuspects] = useState<Suspect[]>([]);
    const [filter, setFilter] = useState<'ALL' | 'WANTED' | 'CUSTODY' | 'CLEARED' | 'CRAWLED'>('ALL');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [lastRefresh, setLastRefresh] = useState(new Date());

    // HQ Coordinates (Simulated Abuja)
    const HQ_COORDS = [9.0765, 7.3986];

    const loadData = () => {
        const allSuspects = db.getSuspects();
        setSuspects(allSuspects);
        setLastRefresh(new Date());
    };

    // Initial Load & Auto Refresh
    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000); // 30s refresh
        return () => clearInterval(interval);
    }, []);

    // Interactive Popup Logic (Delegation)
    useEffect(() => {
        const handlePopupClick = (e: any) => {
            const target = e.target as HTMLElement;
            // Handle "Update Profile"
            const editBtn = target.closest('.popup-edit-btn');
            if (editBtn && onEditSuspect) {
                const token = editBtn.getAttribute('data-token');
                const suspect = suspects.find(s => s.faceToken === token);
                if (suspect) onEditSuspect(suspect);
            }

            // Handle "Draw Route"
            const routeBtn = target.closest('.popup-route-btn');
            if (routeBtn && mapInstance.current) {
                const lat = parseFloat(routeBtn.getAttribute('data-lat') || '0');
                const lng = parseFloat(routeBtn.getAttribute('data-lng') || '0');
                
                if (routeLineRef.current) routeLineRef.current.remove();
                
                routeLineRef.current = L.polyline([HQ_COORDS, [lat, lng]], {
                    color: '#3b82f6',
                    weight: 3,
                    opacity: 0.7,
                    dashArray: '10, 10'
                }).addTo(mapInstance.current);
                
                mapInstance.current.fitBounds(routeLineRef.current.getBounds().pad(0.1));
            }
        };

        document.addEventListener('click', handlePopupClick);
        return () => document.removeEventListener('click', handlePopupClick);
    }, [suspects, onEditSuspect]);

    useEffect(() => {
        if (!mapRef.current) return;
        if (!L) return;

        // Cleanup existing map
        if (mapInstance.current) {
            mapInstance.current.remove();
            mapInstance.current = null;
        }

        // Initialize Map
        const map = L.map(mapRef.current, {
            zoomControl: false,
            attributionControl: false
        }).setView(HQ_COORDS, 6);
        
        mapInstance.current = map;

        // Dark Mode Map Tiles
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(map);

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        // Plot HQ
        const hqIcon = L.divIcon({
            className: 'hq-icon',
            html: `<div class="relative flex items-center justify-center">
                    <div class="w-4 h-4 bg-blue-500 border-2 border-white rounded-full shadow-lg z-20"></div>
                    <div class="absolute w-12 h-12 bg-blue-500/20 rounded-full animate-ping"></div>
                   </div>`,
            iconSize: [20, 20]
        });
        L.marker(HQ_COORDS, { icon: hqIcon }).addTo(map).bindPopup("<strong>HQ: Abuja</strong><br>Operational Center");

        // Filter Logic
        const displayedSuspects = suspects.filter(s => {
            if (!s.coordinates) return false;
            if (filter === 'WANTED') return s.status === 'WANTED';
            if (filter === 'CUSTODY') return s.status === 'IN_CUSTODY';
            if (filter === 'CLEARED') return s.status === 'CLEARED';
            if (filter === 'CRAWLED') return s.sourceUrl !== 'police_db' && s.sourceUrl !== 'Manual Enrollment';
            return true;
        });

        const markers: any[] = [];

        displayedSuspects.forEach(s => {
            if (!s.coordinates) return;
            const { lat, lng } = s.coordinates;

            // Styling based on Status
            let color = '#3b82f6';
            let borderColor = 'border-blue-500';
            
            if (s.status === 'WANTED') { color = '#ef4444'; borderColor = 'border-red-500'; }
            if (s.status === 'IN_CUSTODY') { color = '#f59e0b'; borderColor = 'border-amber-500'; }
            if (s.status === 'CLEARED') { color = '#10b981'; borderColor = 'border-green-500'; }

            const iconHtml = s.imageUrl 
                ? `<div class="relative group cursor-pointer transition-transform hover:scale-110 hover:z-50">
                        <div class="w-10 h-10 rounded-full border-2 ${borderColor} overflow-hidden bg-black shadow-[0_0_15px_${color}] relative z-10">
                            <img src="${s.imageUrl}" class="w-full h-full object-cover" />
                        </div>
                        <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px]" style="border-top-color: ${color}"></div>
                    </div>`
                : `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 8px ${color};"></div>`;

            const icon = L.divIcon({
                className: 'custom-div-icon',
                html: iconHtml,
                iconSize: [40, 40],
                iconAnchor: [20, 44]
            });

            const marker = L.marker([lat, lng], { icon }).addTo(map);
            
            // Interactive Popup Content
            const popupContent = `
                <div style="min-width: 220px; font-family: 'JetBrains Mono', monospace;">
                    <div style="background: #0f172a; border-bottom: 2px solid ${color}; padding: 8px; margin: -1px -1px 8px -1px; border-radius: 4px 4px 0 0;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <strong style="color: white; font-size: 13px;">${s.name}</strong>
                            <span style="font-size: 10px; background:${color}; color:white; padding: 2px 4px; border-radius: 2px;">${s.status || 'UNK'}</span>
                        </div>
                    </div>
                    <div style="display: flex; gap: 10px;">
                        <div style="width: 60px; height: 60px; background: black; border-radius: 4px; overflow: hidden; flex-shrink: 0; border:1px solid #334155;">
                            <img src="${s.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;" />
                        </div>
                        <div style="flex: 1;">
                            <div style="font-size: 11px; color: #94a3b8; font-weight:bold; margin-bottom: 2px;">${s.crime}</div>
                            <div style="font-size: 10px; color: #64748b;">${s.location}</div>
                            <div style="font-size: 9px; color: #475569; margin-top: 4px;">ID: ${s.nin}</div>
                        </div>
                    </div>
                    <div style="margin-top: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                        <button class="popup-route-btn" data-lat="${lat}" data-lng="${lng}" style="background: #1e293b; color: #60a5fa; border: 1px solid #334155; padding: 4px; font-size: 10px; cursor: pointer; border-radius: 2px; font-weight: bold;">
                            TRACE ROUTE
                        </button>
                        <button class="popup-edit-btn" data-token="${s.faceToken}" style="background: #1e293b; color: #ffffff; border: 1px solid #334155; padding: 4px; font-size: 10px; cursor: pointer; border-radius: 2px; font-weight: bold;">
                            UPDATE PROFILE
                        </button>
                    </div>
                </div>
            `;
            
            marker.bindPopup(popupContent);
            markers.push(marker);
        });

        // Fit bounds on first load
        if (markers.length > 0 && !routeLineRef.current) {
            const group = L.featureGroup(markers);
            map.fitBounds(group.getBounds().pad(0.1));
        }

    }, [suspects, filter]);

    return (
        <div className="w-full h-full relative rounded-lg overflow-hidden border border-eagle-800 shadow-2xl flex">
            
            {/* Left Sidebar Filter Panel */}
            <div className={`absolute left-4 top-4 bottom-4 z-20 bg-eagle-900/95 backdrop-blur border border-eagle-800 rounded-lg shadow-xl transition-all duration-300 flex flex-col ${isSidebarOpen ? 'w-64' : 'w-12 overflow-hidden'}`}>
                <div className="p-4 border-b border-eagle-800 flex justify-between items-center bg-eagle-950/50">
                    {isSidebarOpen ? (
                        <h2 className="text-white font-bold text-sm flex items-center">
                            <Layers className="text-blue-500 mr-2" size={16} /> INTEL LAYERS
                        </h2>
                    ) : (
                        <Layers className="text-blue-500 mx-auto cursor-pointer" size={20} onClick={() => setIsSidebarOpen(true)} />
                    )}
                    {isSidebarOpen && (
                        <button onClick={() => setIsSidebarOpen(false)} className="text-slate-500 hover:text-white">
                            <Filter size={14} />
                        </button>
                    )}
                </div>

                {isSidebarOpen && (
                    <div className="p-4 space-y-2 flex-1 overflow-y-auto">
                        <FilterOption label="ALL SUBJECTS" count={suspects.length} active={filter === 'ALL'} onClick={() => setFilter('ALL')} color="bg-slate-600" />
                        <div className="h-px bg-eagle-800 my-2" />
                        <FilterOption label="WANTED (HVT)" count={suspects.filter(s => s.status === 'WANTED').length} active={filter === 'WANTED'} onClick={() => setFilter('WANTED')} color="bg-red-500" />
                        <FilterOption label="IN CUSTODY" count={suspects.filter(s => s.status === 'IN_CUSTODY').length} active={filter === 'CUSTODY'} onClick={() => setFilter('CUSTODY')} color="bg-amber-500" />
                        <FilterOption label="CLEARED" count={suspects.filter(s => s.status === 'CLEARED').length} active={filter === 'CLEARED'} onClick={() => setFilter('CLEARED')} color="bg-emerald-500" />
                        <div className="h-px bg-eagle-800 my-2" />
                        <FilterOption label="CRAWLED DATA" count={suspects.filter(s => s.sourceUrl !== 'police_db').length} active={filter === 'CRAWLED'} onClick={() => setFilter('CRAWLED')} color="bg-purple-500" />
                    </div>
                )}
                
                {isSidebarOpen && (
                    <div className="p-4 bg-eagle-950/50 text-[10px] text-slate-500 border-t border-eagle-800">
                         <div className="flex justify-between items-center mb-1">
                             <span>AUTO-REFRESH</span>
                             <span className="text-green-500">ACTIVE</span>
                         </div>
                         <div className="flex items-center space-x-2">
                             <RefreshCw size={10} className="animate-spin" /> 
                             <span>Last: {lastRefresh.toLocaleTimeString()}</span>
                         </div>
                    </div>
                )}
            </div>

            <div ref={mapRef} className="flex-1 h-full bg-eagle-950 z-0" />
            
            {/* Map Legend Overlay */}
            <div className="absolute bottom-4 right-4 z-10 bg-eagle-900/80 backdrop-blur p-2 rounded border border-eagle-800 text-[10px] font-mono text-slate-300">
                <div className="flex items-center space-x-3">
                    <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-500 mr-1"></span> Wanted</div>
                    <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-amber-500 mr-1"></span> Custody</div>
                    <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-1"></span> Other</div>
                </div>
            </div>
        </div>
    );
};

const FilterOption = ({ label, count, active, onClick, color }: any) => (
    <button 
        onClick={onClick}
        className={`w-full flex justify-between items-center p-2 rounded text-xs transition-colors ${active ? 'bg-blue-900/40 border border-blue-500/50' : 'hover:bg-eagle-800 border border-transparent'}`}
    >
        <div className="flex items-center">
            <div className={`w-2 h-2 rounded-full mr-2 ${color}`}></div>
            <span className={`font-bold ${active ? 'text-white' : 'text-slate-400'}`}>{label}</span>
        </div>
        <span className="bg-eagle-950 px-1.5 py-0.5 rounded text-slate-500 font-mono">{count}</span>
    </button>
);
