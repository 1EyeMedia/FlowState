import React, { useState, useEffect } from 'react';
import { 
  Folder as FolderIcon, 
  FileText, 
  Plus, 
  ChevronRight, 
  LogOut, 
  FolderPlus, 
  Search, 
  Clock, 
  Trash2,
  LayoutGrid
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import { db, auth, logOut } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../services/errorService';

interface Folder {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
}

interface Sheet {
  id: string;
  name: string;
  folderId: string;
  userId: string;
  startQ: number;
  endQ: number;
  createdAt: string;
  updatedAt: string;
  totalTime: number;
  isFinished?: boolean;
}

interface DashboardProps {
  onSelectSheet: (sheet: Sheet) => void;
  onCreateSheet: (folderId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectSheet, onCreateSheet }) => {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;

    const foldersQuery = query(
      collection(db, 'folders'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const sheetsQuery = query(
      collection(db, 'sheets'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubFolders = onSnapshot(foldersQuery, (snapshot) => {
      setFolders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Folder)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'folders');
    });

    const unsubSheets = onSnapshot(sheetsQuery, (snapshot) => {
      setSheets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sheet)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'sheets');
    });

    return () => {
      unsubFolders();
      unsubSheets();
    };
  }, []);

  const handleCreateFolder = async () => {
    if (!newFolderName.trim() || !auth.currentUser) return;
    try {
      await addDoc(collection(db, 'folders'), {
        name: newFolderName,
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
      setNewFolderName('');
      setIsCreatingFolder(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'folders');
    }
  };

  const handleDeleteFolder = async (e: React.MouseEvent, folderId: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this folder and all its contents?')) return;
    try {
      await deleteDoc(doc(db, 'folders', folderId));
      // Optionally delete sheets in this folder too
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `folders/${folderId}`);
    }
  };

  const filteredSheets = selectedFolderId 
    ? sheets.filter(s => s.folderId === selectedFolderId)
    : sheets;

  return (
    <div className="min-h-screen flex flex-col p-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tighter text-white uppercase">FlowState Suit</h1>
          <p className="text-slate-500 text-xs tracking-[0.3em] uppercase font-mono">Central Intelligence Dashboard</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3 bg-white/5 px-4 py-2 rounded-xl border border-white/10">
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
              {auth.currentUser?.displayName?.[0] || 'U'}
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-white font-bold">{auth.currentUser?.displayName}</span>
              <span className="text-[10px] text-slate-500 font-mono">{auth.currentUser?.email}</span>
            </div>
          </div>
          <button 
            onClick={() => logOut()}
            className="p-2 text-slate-500 hover:text-rose-400 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-8">
        {/* Sidebar: Folders */}
        <aside className="col-span-3 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold">Folders</h2>
            <button 
              onClick={() => setIsCreatingFolder(true)}
              className="p-1 hover:bg-white/5 rounded text-cyan-400"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setSelectedFolderId(null)}
              className={cn(
                "w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all font-medium text-sm",
                selectedFolderId === null ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30" : "text-slate-400 hover:bg-white/5"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>All Sheets</span>
            </button>

            {folders.map(folder => (
              <button
                key={folder.id}
                onClick={() => setSelectedFolderId(folder.id)}
                className={cn(
                  "w-full flex items-center justify-between group px-4 py-3 rounded-xl transition-all font-medium text-sm",
                  selectedFolderId === folder.id ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30" : "text-slate-400 hover:bg-white/5"
                )}
              >
                <div className="flex items-center space-x-3">
                  <FolderIcon className="w-4 h-4" />
                  <span>{folder.name}</span>
                </div>
                <Trash2 
                  onClick={(e) => handleDeleteFolder(e, folder.id)}
                  className="w-3 h-3 opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-400 transition-all" 
                />
              </button>
            ))}
          </div>

          <AnimatePresence>
            {isCreatingFolder && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 glass-panel rounded-xl space-y-3"
              >
                <input 
                  autoFocus
                  placeholder="Folder Name..."
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50"
                />
                <div className="flex space-x-2">
                  <button 
                    onClick={handleCreateFolder}
                    className="flex-1 py-2 bg-cyan-600 text-white text-[10px] font-bold uppercase rounded-lg"
                  >
                    Create
                  </button>
                  <button 
                    onClick={() => setIsCreatingFolder(false)}
                    className="flex-1 py-2 bg-white/5 text-slate-400 text-[10px] font-bold uppercase rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>

        {/* Main Content: Sheets */}
        <main className="col-span-9 space-y-6">
          <div className="flex items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input 
                placeholder="Search sheets..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            {selectedFolderId && (
              <button 
                onClick={() => onCreateSheet(selectedFolderId)}
                className="flex items-center space-x-2 px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-all cyan-glow"
              >
                <Plus className="w-4 h-4" />
                <span>New Sheet</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSheets.map(sheet => (
              <motion.div
                key={sheet.id}
                whileHover={{ y: -4 }}
                onClick={() => onSelectSheet(sheet)}
                className="glass-panel p-6 rounded-2xl cursor-pointer hover:border-cyan-500/30 transition-all group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400 group-hover:bg-cyan-500 group-hover:text-white transition-all">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col items-end">
                    {sheet.isFinished && (
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[8px] font-bold uppercase tracking-widest mb-1">
                        Finished
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Q: {sheet.startQ}-{sheet.endQ}</span>
                    <div className="flex items-center space-x-1 text-[10px] font-mono text-slate-600">
                      <Clock className="w-3 h-3" />
                      <span>{Math.floor(sheet.totalTime / 60)}m</span>
                    </div>
                  </div>
                </div>
                <h3 className="text-white font-bold group-hover:text-cyan-400 transition-colors">{sheet.name}</h3>
                <p className="text-[10px] text-slate-500 font-mono mt-1">
                  LAST UPDATED: {new Date(sheet.updatedAt).toLocaleDateString()}
                </p>
                <div className="mt-4 flex items-center text-cyan-400 text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">
                  <span>Open Sheet</span>
                  <ChevronRight className="w-3 h-3 ml-1" />
                </div>
              </motion.div>
            ))}
            {filteredSheets.length === 0 && (
              <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-500 space-y-4">
                <FileText className="w-12 h-12 opacity-20" />
                <p className="text-sm font-mono uppercase tracking-widest">No sheets found in this category</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
