
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { db } from '../services/db';
import { 
    Shield, LayoutDashboard, Search, Users, LogOut, Terminal, 
    Database, Settings, UserPlus, Bell, ChevronDown, 
    Layers, Command, Menu, Save, Download, Trash2, ChevronLeft, ChevronRight,
    PanelLeftClose, PanelLeftOpen, Map as MapIcon
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  onLogout: () => void;
  currentPage: string;
  onNavigate: (page: string) => void;
  rightPanel?: React.ReactNode; // Optional inspector panel
}

export const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, currentPage, onNavigate, rightPanel }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Functional: Export Data (Simulating "File > Save")
  const handleExportCase = () => {
    const data = {
        exportedAt: new Date().toISOString(),
        officer: user.username,
        suspects: db.getSuspects(),
        auditLogs: db.getAuditLogs()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CASE_FILE_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert("Case File Exported to Local Drive.");
  };

  return (
    <div className="flex flex-col h-screen bg-eagle-950 text-slate-200 font-sans selection:bg-blue-500/30">
      
      {/* 1. Desktop Top Bar */}
      <header className="h-12 bg-eagle-900 border-b border-eagle-800 flex items-center justify-between px-4 select-none shrink-0 z-50">
        <div className="flex items-center">
            {/* Logo Area */}
            <div className="flex items-center space-x-3 text-blue-500 mr-8 w-56">
                <Shield size={20} fill="currentColor" />
                <span className="font-bold tracking-wider text-base">EAGLE EYE <span className="text-slate-500 font-normal">| INTEL</span></span>
            </div>
            
            {/* Functional Menu Bar */}
            <div className="flex items-center space-x-1 border-l border-eagle-800 pl-4 h-6">
                <MenuButton label="Export Case" icon={<Save size={14} />} onClick={handleExportCase} />
                <MenuButton label="Toggle Panel" icon={isSidebarOpen ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />} onClick={() => setIsSidebarOpen(!isSidebarOpen)} />
                <div className="w-px h-4 bg-eagle-700 mx-2" />
                <div className="text-xs text-slate-500 font-mono flex items-center">
                    <span className="bg-eagle-950 px-2 py-0.5 rounded border border-eagle-800">SECURE: {user.role === UserRole.CHIEF_COMMANDER ? 'COMMANDER' : 'OFFICER'} ACCESS</span>
                </div>
            </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-eagle-950 border border-eagle-800 rounded px-3 py-1.5 transition-colors focus-within:border-blue-500/50">
                <Command size={14} className="text-slate-500" />
                <input 
                    type="text" 
                    placeholder="Search Intelligence Grid..." 
                    className="bg-transparent border-none outline-none text-xs w-64 text-slate-300 placeholder-slate-600"
                />
            </div>
            
            <button className="text-slate-400 hover:text-white relative p-1.5 hover:bg-eagle-800 rounded">
                <Bell size={18} />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-eagle-900"></span>
            </button>
            
            <div className="flex items-center space-x-3 pl-4 border-l border-eagle-800">
                <div className="flex flex-col items-end">
                    <span className="text-xs font-bold text-slate-200 leading-none">{user.username}</span>
                    <span className="text-[10px] text-blue-400 font-mono leading-none mt-1">{user.id}</span>
                </div>
                <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-blue-900/50">
                    {user.username.charAt(0)}
                </div>
                <button onClick={onLogout} className="text-slate-500 hover:text-red-400 transition-colors ml-2" title="End Session">
                    <LogOut size={18} />
                </button>
            </div>
        </div>
      </header>

      {/* 2. Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Tool Palette (Collapsible Sidebar) */}
        <aside className={`${isSidebarOpen ? 'w-64' : 'w-16'} bg-eagle-900 border-r border-eagle-800 flex flex-col transition-all duration-300 ease-in-out shrink-0 z-40 relative`}>
             
             {/* Toggle Handle (Optional overlay style) */}
             <div className="absolute -right-3 top-4 z-50">
                 <button 
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="bg-eagle-800 border border-eagle-700 text-slate-400 hover:text-white rounded-full p-1 shadow-lg"
                 >
                     {isSidebarOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
                 </button>
             </div>

             <div className="flex-1 py-4 overflow-y-auto scrollbar-thin">
                 <div className="space-y-1 px-2">
                    <ToolItem 
                        icon={<Search size={20} />} 
                        label="Investigation" 
                        isOpen={isSidebarOpen}
                        active={currentPage === 'search' || currentPage === 'results'} 
                        onClick={() => onNavigate('search')} 
                    />
                    <ToolItem 
                        icon={<MapIcon size={20} />} 
                        label="Intel Map" 
                        isOpen={isSidebarOpen}
                        active={currentPage === 'global_map'} 
                        onClick={() => onNavigate('global_map')} 
                    />
                    <ToolItem 
                        icon={<UserPlus size={20} />} 
                        label="Enroll Subject" 
                        isOpen={isSidebarOpen}
                        active={currentPage === 'enrollment'} 
                        onClick={() => onNavigate('enrollment')} 
                    />
                    <ToolItem 
                        icon={<Database size={20} />} 
                        label="Criminal History" 
                        isOpen={isSidebarOpen}
                        active={currentPage === 'history'} 
                        onClick={() => onNavigate('history')} 
                    />
                 </div>
                 
                 {user.role === UserRole.CHIEF_COMMANDER && (
                     <>
                        <div className={`my-4 px-4 ${!isSidebarOpen && 'hidden'}`}>
                            <div className="h-px bg-eagle-800 w-full" />
                            <span className="text-[10px] font-bold text-slate-600 mt-2 block uppercase tracking-widest">Administration</span>
                        </div>
                        <div className={`my-2 h-px bg-eagle-800 mx-4 ${isSidebarOpen && 'hidden'}`} />

                        <div className="space-y-1 px-2">
                            <ToolItem 
                                icon={<LayoutDashboard size={20} />} 
                                label="Command Center" 
                                isOpen={isSidebarOpen}
                                active={currentPage === 'dashboard'} 
                                onClick={() => onNavigate('dashboard')} 
                            />
                            <ToolItem 
                                icon={<Users size={20} />} 
                                label="Officer Mgmt" 
                                isOpen={isSidebarOpen}
                                active={currentPage === 'users'} 
                                onClick={() => onNavigate('users')} 
                            />
                            <ToolItem 
                                icon={<Terminal size={20} />} 
                                label="Web Crawler" 
                                isOpen={isSidebarOpen}
                                active={currentPage === 'crawler'} 
                                onClick={() => onNavigate('crawler')} 
                            />
                            <ToolItem 
                                icon={<Settings size={20} />} 
                                label="Configuration" 
                                isOpen={isSidebarOpen}
                                active={currentPage === 'settings'} 
                                onClick={() => onNavigate('settings')} 
                            />
                        </div>
                     </>
                 )}
             </div>

             <div className="p-4 border-t border-eagle-800">
                <div className={`flex items-center ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
                    <div className="text-eagle-600 flex items-center space-x-2">
                        <Layers size={20} />
                        {isSidebarOpen && <span className="text-xs font-bold">System v2.4.1</span>}
                    </div>
                </div>
             </div>
        </aside>

        {/* Central Canvas / Stage */}
        <main className="flex-1 relative bg-eagle-950 overflow-hidden flex flex-col shadow-inner">
            {/* Grid Pattern Background */}
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ 
                backgroundImage: 'linear-gradient(#334155 1px, transparent 1px), linear-gradient(90deg, #334155 1px, transparent 1px)', 
                backgroundSize: '40px 40px' 
            }}></div>
            
            {/* Context Toolbar */}
            <div className="h-8 bg-eagle-900/90 border-b border-eagle-800 backdrop-blur flex items-center justify-between px-4 shrink-0 z-10">
                 <div className="flex items-center space-x-2 text-xs text-slate-500">
                    <span className="uppercase font-bold text-blue-500">{currentPage}</span>
                    <span className="text-eagle-700">/</span>
                    <span>WORKSPACE</span>
                 </div>
                 <div className="flex items-center space-x-3 text-xs text-slate-500 font-mono">
                    <span className="flex items-center"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 animate-pulse"></div> LIVE</span>
                 </div>
            </div>

            {/* Actual Content */}
            <div className="flex-1 overflow-auto scrollbar-thin relative z-0 p-6">
                {children}
            </div>

             {/* Footer Status Bar */}
            <div className="h-6 bg-eagle-900 border-t border-eagle-800 flex items-center justify-between px-4 text-[10px] font-mono text-slate-500 shrink-0 select-none z-20">
                <div className="flex space-x-4">
                    <span>STATUS: ONLINE</span>
                    <span>LATENCY: 24ms</span>
                    <span>ENCRYPTION: AES-256</span>
                </div>
                <div className="flex space-x-4">
                    <span>RAM: 14%</span>
                    <span>CPU: 4%</span>
                    <span>SERVER: US-EAST-1</span>
                </div>
            </div>
        </main>

        {/* Right Inspector Panel (Collapsible) */}
        {rightPanel && (
            <aside className="w-80 bg-eagle-900 border-l border-eagle-800 flex flex-col shrink-0 z-40 shadow-2xl animate-in slide-in-from-right duration-300">
                 {rightPanel}
            </aside>
        )}
      </div>
    </div>
  );
};

const MenuButton = ({ label, icon, onClick }: { label: string, icon: any, onClick: () => void }) => (
    <button 
        onClick={onClick}
        className="flex items-center space-x-1.5 px-3 py-1 text-xs text-slate-400 hover:text-white hover:bg-eagle-800 rounded transition-colors"
    >
        {icon}
        <span>{label}</span>
    </button>
);

const ToolItem = ({ icon, label, active, onClick, isOpen }: { icon: any, label: string, active: boolean, onClick: () => void, isOpen: boolean }) => (
    <button 
        onClick={onClick}
        className={`w-full flex items-center p-2.5 rounded-lg transition-all duration-200 group relative mb-1 overflow-hidden whitespace-nowrap
            ${active 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30 border border-blue-500' 
                : 'text-slate-400 hover:text-white hover:bg-eagle-800 border border-transparent'
            }`}
    >
        <div className="min-w-[20px] flex items-center justify-center">
            {icon}
        </div>
        <span className={`ml-3 text-sm font-medium transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 w-0'}`}>
            {label}
        </span>
        
        {/* Tooltip only when closed */}
        {!isOpen && (
            <div className="absolute left-14 top-1/2 -translate-y-1/2 bg-eagle-800 text-white text-xs px-2 py-1 rounded border border-eagle-700 opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity shadow-xl">
                {label}
            </div>
        )}
    </button>
);
