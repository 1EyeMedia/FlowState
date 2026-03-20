import React, { useState, useEffect } from 'react';
import { Starscape } from './components/Starscape';
import { SetupScreen } from './components/SetupScreen';
import { MainGrid } from './components/MainGrid';
import { Dashboard } from './components/Dashboard';
import { auth, signInWithGoogle } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { LogIn, Loader2 } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './services/errorService';

interface Sheet {
  id: string;
  name: string;
  folderId: string;
  userId: string;
  startQ: number;
  endQ: number;
  answers?: Record<number, string>;
  timers?: Record<number, number>;
  grading?: Record<number, any>;
  totalTime?: number;
  isFinished?: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'dashboard' | 'setup' | 'grid'>('dashboard');
  const [selectedSheet, setSelectedSheet] = useState<Sheet | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleCreateSheet = (folderId: string) => {
    setActiveFolderId(folderId);
    setView('setup');
  };

  const handleStartSheet = async (config: { sheetName: string; startQ: number; endQ: number; folderId: string }) => {
    if (!user) return;
    try {
      const docRef = await addDoc(collection(db, 'sheets'), {
        name: config.sheetName,
        startQ: config.startQ,
        endQ: config.endQ,
        folderId: config.folderId,
        userId: user.uid,
        answers: {},
        timers: {},
        grading: {},
        totalTime: 0,
        isFinished: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      const newSheet: Sheet = {
        id: docRef.id,
        name: config.sheetName,
        startQ: config.startQ,
        endQ: config.endQ,
        folderId: config.folderId,
        userId: user.uid,
        isFinished: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      setSelectedSheet(newSheet);
      setView('grid');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sheets');
    }
  };

  const handleSelectSheet = (sheet: Sheet) => {
    setSelectedSheet(sheet);
    setView('grid');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050508]">
        <Starscape />
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050508] p-6">
        <Starscape />
        <div className="glass-panel p-12 rounded-3xl max-w-md w-full text-center space-y-8">
          <div className="space-y-2">
            <h1 className="text-5xl font-bold tracking-tighter text-white uppercase">FlowState</h1>
            <p className="text-slate-500 text-xs tracking-[0.4em] uppercase font-mono">Precision Answer Suit</p>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">
            Sign in to access your synchronized workspace, organize chapters, and track your performance across subjects.
          </p>
          <button
            onClick={() => signInWithGoogle()}
            className="w-full py-4 bg-white text-black rounded-xl font-bold uppercase tracking-widest transition-all flex items-center justify-center space-x-3 hover:bg-slate-200"
          >
            <LogIn className="w-5 h-5" />
            <span>Sign in with Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#050508]">
      <Starscape />
      
      {view === 'dashboard' && (
        <Dashboard 
          onSelectSheet={handleSelectSheet}
          onCreateSheet={handleCreateSheet}
        />
      )}

      {view === 'setup' && activeFolderId && (
        <SetupScreen 
          folderId={activeFolderId}
          onStart={handleStartSheet}
          onCancel={() => setView('dashboard')}
        />
      )}

      {view === 'grid' && selectedSheet && (
        <MainGrid 
          sheetId={selectedSheet.id}
          initialData={{
            name: selectedSheet.name,
            startQ: selectedSheet.startQ,
            endQ: selectedSheet.endQ,
            answers: selectedSheet.answers,
            timers: selectedSheet.timers,
            grading: selectedSheet.grading,
            totalTime: selectedSheet.totalTime,
            isFinished: selectedSheet.isFinished
          }}
          onBack={() => setView('dashboard')}
        />
      )}
    </div>
  );
}
