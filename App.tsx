
import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { SearchPage } from './pages/Search';
import { ResultsPage } from './pages/Results';
import { Crawler } from './pages/Crawler';
import { Settings } from './pages/Settings';
import { Enrollment } from './pages/Enrollment';
import { GlobalMap } from './pages/GlobalMap';
import { User, SearchResult, Biometrics, Suspect } from './types';
import { db } from './services/db';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState('search');
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);
  const [probeImage, setProbeImage] = useState<string>('');
  const [analysisData, setAnalysisData] = useState<string>('');
  const [biometrics, setBiometrics] = useState<Biometrics | null>(null);
  
  // New: State for the Right Inspector Panel content
  const [rightPanelContent, setRightPanelContent] = useState<React.ReactNode>(null);
  
  // New: State for Editing Suspects via Map/Dashboard
  const [editingSuspect, setEditingSuspect] = useState<Suspect | null>(null);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setCurrentPage(loggedInUser.role === 'CHIEF_COMMANDER' ? 'dashboard' : 'search');
  };

  const handleLogout = () => {
    setUser(null);
    setSearchResults(null);
    setBiometrics(null);
    setCurrentPage('login');
    setRightPanelContent(null);
    setEditingSuspect(null);
  };

  const handleSearchResults = (results: SearchResult[], image: string, analysis: string, telemetry: Biometrics | null) => {
    setSearchResults(results);
    setProbeImage(image);
    setAnalysisData(analysis);
    setBiometrics(telemetry);
    setCurrentPage('results');
  };
  
  // Navigation Handler to support Edit Workflow
  const handleEditSuspect = (suspect: Suspect) => {
      setEditingSuspect(suspect);
      setCurrentPage('enrollment');
  };

  const renderContent = () => {
    if (!user) return <Login onLogin={handleLogin} />;

    switch (currentPage) {
        case 'dashboard':
            return <Dashboard />;
        case 'search':
            return <SearchPage user={user} onResults={handleSearchResults} setRightPanel={setRightPanelContent} />;
        case 'results':
            if (!searchResults) return <SearchPage user={user} onResults={handleSearchResults} setRightPanel={setRightPanelContent} />;
            return <ResultsPage 
                results={searchResults} 
                probeImage={probeImage} 
                analysis={analysisData} 
                telemetry={biometrics}
                onReset={() => setCurrentPage('search')} 
                setRightPanel={setRightPanelContent}
            />;
        case 'global_map':
            return <GlobalMap onEditSuspect={handleEditSuspect} />;
        case 'crawler':
            return <Crawler />;
        case 'enrollment':
            return <Enrollment initialData={editingSuspect} />;
        case 'settings':
            return <Settings />;
        case 'history':
            return (
                <div className="flex items-center justify-center h-full text-slate-500">
                    <div className="text-center">
                        <h2 className="text-xl text-white mb-2">My Search History</h2>
                        <p>Feature restricted in demo mode. See Master Audit Log in Dashboard.</p>
                    </div>
                </div>
            );
        default:
            return <SearchPage user={user} onResults={handleSearchResults} setRightPanel={setRightPanelContent} />;
    }
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout 
        user={user} 
        onLogout={handleLogout} 
        currentPage={currentPage}
        onNavigate={(page) => { 
            setCurrentPage(page); 
            setRightPanelContent(null); 
            // Clear editing state if navigating away from enrollment explicitly
            if (page !== 'enrollment') setEditingSuspect(null);
        }} 
        rightPanel={rightPanelContent}
    >
      {renderContent()}
    </Layout>
  );
}
