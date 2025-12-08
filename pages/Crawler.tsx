
import React, { useState, useEffect, useRef } from 'react';
import { CrawlerStatus } from '../types';
import { CrawlerService } from '../services/crawler';
import { Square, Play, Activity, Globe } from 'lucide-react';

export const Crawler: React.FC = () => {
    const [isRunning, setIsRunning] = useState(false);
    const [facesIndexed, setFacesIndexed] = useState(0);
    const [logs, setLogs] = useState<string[]>(['Ready to initialize...']);
    const [urls, setUrls] = useState('https://punchng.com\nhttps://www.vanguardngr.com');
    
    // Service Ref
    const crawlerRef = useRef<CrawlerService | null>(null);

    useEffect(() => {
        crawlerRef.current = new CrawlerService((msg) => {
            setLogs(prev => [msg, ...prev]);
            if (msg.includes('Indexed Successfully')) {
                setFacesIndexed(prev => prev + 1);
            }
        });
        return () => crawlerRef.current?.stop();
    }, []);

    const toggleCrawler = () => {
        if (isRunning) {
            crawlerRef.current?.stop();
            setIsRunning(false);
        } else {
            const urlList = urls.split('\n').filter(u => u.trim());
            setIsRunning(true);
            crawlerRef.current?.start(urlList).then(() => setIsRunning(false));
        }
    };

    return (
        <div className="h-full flex flex-col space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white">Crawler Command</h2>
                    <p className="text-slate-400 text-sm">Automated Scraping & Indexing Daemon</p>
                </div>
                 <div className="flex items-center space-x-4 bg-eagle-800 px-4 py-2 rounded border border-eagle-700">
                    <Activity className={`w-5 h-5 ${isRunning ? 'text-green-500 animate-pulse' : 'text-slate-500'}`} />
                    <span className="font-mono text-xl font-bold text-white">{facesIndexed}</span>
                    <span className="text-xs text-slate-500 uppercase">Faces Added to DB</span>
                 </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
                {/* Configuration */}
                <div className="lg:col-span-1 bg-eagle-800 border border-eagle-700 rounded-lg p-4 flex flex-col">
                    <h3 className="text-sm font-bold text-slate-300 mb-4 flex items-center">
                        <Globe size={16} className="mr-2" /> Target Sources
                    </h3>
                    <textarea 
                        value={urls}
                        onChange={(e) => setUrls(e.target.value)}
                        className="flex-1 bg-eagle-900 border border-eagle-700 rounded p-3 text-sm font-mono text-blue-300 focus:outline-none focus:border-blue-500 mb-4 resize-none"
                    />
                     <div className="text-xs text-slate-500 mb-4 bg-eagle-900/50 p-2 rounded">
                        Note: Due to Browser Security (CORS), image extraction is simulated using a preset list of public test images, but they are <strong>actually indexed</strong> into your Face++ Database.
                    </div>
                    <button 
                        onClick={toggleCrawler}
                        className={`w-full py-3 rounded font-bold flex items-center justify-center space-x-2 transition-all ${isRunning ? 'bg-red-900/50 text-red-400 hover:bg-red-900/70' : 'bg-green-600 text-white hover:bg-green-500'}`}
                    >
                        {isRunning ? <><Square size={16} fill="currentColor" /> <span>HALT SEQUENCE</span></> : <><Play size={16} fill="currentColor" /> <span>INITIATE CRAWL</span></>}
                    </button>
                </div>

                {/* Terminal */}
                <div className="lg:col-span-2 bg-black border border-eagle-700 rounded-lg p-4 font-mono text-xs flex flex-col relative overflow-hidden">
                    <div className="absolute top-2 right-4 text-eagle-700 font-bold text-4xl opacity-20 pointer-events-none">TTY-1</div>
                    <div className="flex-1 overflow-y-auto space-y-1 z-10 scrollbar-hide">
                        {logs.map((log, i) => (
                            <div key={i} className={`${i === 0 ? 'text-white' : 'text-green-900'}`}>
                                <span className="mr-2 opacity-50">{'>'}</span>{log}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
