import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { User, UserRole } from '../types';
import { ShieldAlert, UserPlus, Lock } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isFirstRun, setIsFirstRun] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState(''); // Simulated auth
  const [error, setError] = useState('');

  useEffect(() => {
    const users = db.getUsers();
    if (users.length === 0) {
      setIsFirstRun(true);
    }
  }, []);

  const handleFirstRunSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
        setError("Credentials required for Root access.");
        return;
    }
    
    const chief: User = {
      id: 'chief_01',
      username,
      role: UserRole.CHIEF_COMMANDER,
      createdAt: new Date().toISOString()
    };
    
    db.addUser(chief);
    onLogin(chief);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = db.getUsers();
    const user = users.find(u => u.username === username); // Insecure demo password check
    
    if (user) {
        // For demo, any password works if username exists
        onLogin(user);
    } else {
        setError("Access Denied: Invalid Credentials");
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4">
        {/* Matrix-like background effect container */}
      <div className="max-w-md w-full bg-eagle-800 border border-eagle-700 rounded-xl shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 to-purple-600"></div>
        
        <div className="p-8">
            <div className="text-center mb-8">
                <div className="inline-flex p-4 rounded-full bg-eagle-900 border border-eagle-700 mb-4">
                    {isFirstRun ? <UserPlus className="w-8 h-8 text-blue-500" /> : <ShieldAlert className="w-8 h-8 text-blue-500" />}
                </div>
                <h2 className="text-2xl font-bold text-white tracking-tight">
                    {isFirstRun ? "SYSTEM INITIALIZATION" : "RESTRICTED ACCESS"}
                </h2>
                <p className="text-slate-400 text-sm mt-2">
                    {isFirstRun ? "No administrators found. Create Chief Commander account." : "EagleEye Nigeria Intelligence Grid"}
                </p>
            </div>

            <form onSubmit={isFirstRun ? handleFirstRunSignup : handleLogin} className="space-y-6">
                <div>
                    <label className="block text-xs font-mono text-blue-400 mb-1 uppercase tracking-wider">Officer ID / Username</label>
                    <input 
                        type="text" 
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        className="w-full bg-eagle-900 border border-eagle-700 rounded px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder-slate-600"
                        placeholder="e.g. Officer_001"
                    />
                </div>
                <div>
                    <label className="block text-xs font-mono text-blue-400 mb-1 uppercase tracking-wider">Secure Passphrase</label>
                    <input 
                        type="password" 
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full bg-eagle-900 border border-eagle-700 rounded px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder-slate-600"
                        placeholder="••••••••••••"
                    />
                </div>

                {error && (
                    <div className="p-3 bg-red-900/20 border border-red-900/50 rounded flex items-center space-x-2 text-red-400 text-sm">
                        <Lock size={14} />
                        <span>{error}</span>
                    </div>
                )}

                <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center space-x-2"
                >
                    <span>{isFirstRun ? "INITIALIZE SYSTEM" : "AUTHENTICATE"}</span>
                </button>
            </form>
        </div>
        
        <div className="bg-eagle-900 p-4 border-t border-eagle-700 text-center">
            <p className="text-xs text-slate-600 font-mono">SECURE CONNECTION ESTABLISHED • v2.4.1</p>
        </div>
      </div>
    </div>
  );
};