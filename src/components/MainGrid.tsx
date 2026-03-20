import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Clipboard, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  LayoutGrid,
  ChevronRight,
  Target,
  Save,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../services/errorService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MainGridProps {
  sheetId: string;
  initialData: {
    name: string;
    startQ: number;
    endQ: number;
    answers?: Record<number, string>;
    timers?: Record<number, number>;
    grading?: Record<number, GradeStatus>;
    totalTime?: number;
    isFinished?: boolean;
  };
  onBack: () => void;
}

type GradeStatus = 'correct' | 'wrong' | null;

export const MainGrid: React.FC<MainGridProps> = ({ sheetId, initialData, onBack }) => {
  const [answers, setAnswers] = useState<Record<number, string>>(initialData.answers || {});
  const [timers, setTimers] = useState<Record<number, number>>(initialData.timers || {});
  const [grading, setGrading] = useState<Record<number, GradeStatus>>(initialData.grading || {});
  const [isGradingMode, setIsGradingMode] = useState(false);
  const [isFinished, setIsFinished] = useState(initialData.isFinished || false);
  const [activeIndex, setActiveIndex] = useState(initialData.startQ);
  const [globalTime, setGlobalTime] = useState(initialData.totalTime || 0);
  const [isSaving, setIsSaving] = useState(false);

  const activeIndexRef = useRef(initialData.startQ);
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const globalIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const questions = useMemo(() => {
    const q = [];
    for (let i = initialData.startQ; i <= initialData.endQ; i++) {
      q.push(i);
    }
    return q;
  }, [initialData.startQ, initialData.endQ]);

  // Global Timer
  useEffect(() => {
    if (isGradingMode || isFinished) {
      if (globalIntervalRef.current) clearInterval(globalIntervalRef.current);
      return;
    }

    globalIntervalRef.current = setInterval(() => {
      setGlobalTime(prev => prev + 1);
    }, 1000);
    return () => {
      if (globalIntervalRef.current) clearInterval(globalIntervalRef.current);
    };
  }, [isGradingMode]);

  // Individual Question Timers
  useEffect(() => {
    if (isGradingMode || isFinished) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      return;
    }

    timerIntervalRef.current = setInterval(() => {
      const currentIdx = activeIndexRef.current;
      setTimers(prev => ({
        ...prev,
        [currentIdx]: (prev[currentIdx] || 0) + 1
      }));
    }, 1000);
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isGradingMode]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    if (inputRefs.current[activeIndex]) {
      inputRefs.current[activeIndex]?.focus();
      inputRefs.current[activeIndex]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, [activeIndex]);

  // Auto-save every 30 seconds
  useEffect(() => {
    const saveInterval = setInterval(() => {
      saveData();
    }, 30000);
    return () => clearInterval(saveInterval);
  }, [answers, timers, grading, globalTime]);

  const saveData = async () => {
    if (!sheetId) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'sheets', sheetId), {
        answers,
        timers,
        grading,
        totalTime: globalTime,
        isFinished,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sheets/${sheetId}`);
    } finally {
      setIsSaving(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatShortTime = (seconds: number) => {
    if (!seconds) return '0s';
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const handleKeyDown = (e: React.KeyboardEvent, qNum: number) => {
    if (isGradingMode) {
      if (e.key.toLowerCase() === 'c') {
        setGrading(prev => ({ ...prev, [qNum]: 'correct' }));
        const next = qNum + 1;
        if (next <= initialData.endQ) setActiveIndex(next);
      } else if (e.key.toLowerCase() === 'x') {
        setGrading(prev => ({ ...prev, [qNum]: 'wrong' }));
        const next = qNum + 1;
        if (next <= initialData.endQ) setActiveIndex(next);
      } else if (e.key === 'Enter') {
        const next = qNum + 1;
        if (next <= initialData.endQ) setActiveIndex(next);
      }
      return;
    }

    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = qNum + 1;
      if (next <= initialData.endQ) setActiveIndex(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = qNum - 1;
      if (prev >= initialData.startQ) setActiveIndex(prev);
    }
  };

  const handleInputChange = (val: string, qNum: number) => {
    setAnswers(prev => ({ ...prev, [qNum]: val.toUpperCase() }));
  };

  const toggleGrading = () => {
    setIsGradingMode(!isGradingMode);
  };

  const copyToClipboard = () => {
    const text = questions.map(q => {
      const ans = answers[q] || '-';
      const time = formatShortTime(timers[q] || 0);
      const status = grading[q] === 'correct' ? '✓' : grading[q] === 'wrong' ? '✗' : '';
      return `${q}. ${ans} (${time}) ${status ? `[${status}]` : ''}`;
    }).join('\n');
    
    navigator.clipboard.writeText(text);
  };

  const handleFinish = async () => {
    setIsFinished(true);
    setIsGradingMode(true);
    // Save immediately
    if (!sheetId) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'sheets', sheetId), {
        answers,
        timers,
        grading,
        totalTime: globalTime,
        isFinished: true,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sheets/${sheetId}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResume = () => {
    setIsFinished(false);
    setIsGradingMode(false);
  };

  const stats = {
    filled: Object.values(answers).filter(v => v).length,
    correct: Object.values(grading).filter(v => v === 'correct').length,
    wrong: Object.values(grading).filter(v => v === 'wrong').length,
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header Bar */}
      <header className="sticky top-0 z-20 glass-panel border-x-0 border-t-0 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <button 
            onClick={() => { saveData(); onBack(); }}
            className="p-2 text-slate-500 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-white font-bold tracking-tighter uppercase text-lg">{initialData.name}</h2>
            <p className="text-[10px] text-slate-500 font-mono tracking-widest uppercase">
              RANGE: {initialData.startQ} — {initialData.endQ}
            </p>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div className="flex items-center space-x-4">
            <div className="flex flex-col">
              <span className="text-[10px] text-cyan-400 font-bold tracking-widest uppercase">Session Time</span>
              <span className={cn(
                "font-mono text-xl leading-none transition-colors",
                isGradingMode ? "text-slate-500" : "text-white"
              )}>
                {formatTime(globalTime)}
                {isGradingMode && <span className="text-[10px] ml-2 uppercase opacity-50">Paused</span>}
              </span>
            </div>
            <div className="flex items-center space-x-3 bg-white/5 px-4 py-2 rounded-lg border border-white/5">
              <div className="flex flex-col items-center">
                <span className="text-[9px] text-slate-500 uppercase font-bold">Filled</span>
                <span className="text-white font-mono text-sm">{stats.filled}</span>
              </div>
              {isGradingMode && (
                <>
                  <div className="w-px h-4 bg-white/10" />
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-emerald-500 uppercase font-bold">Correct</span>
                    <span className="text-emerald-400 font-mono text-sm">{stats.correct}</span>
                  </div>
                  <div className="w-px h-4 bg-white/10" />
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-red-500 uppercase font-bold">Wrong</span>
                    <span className="text-red-500 font-mono text-sm">{stats.wrong}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {isFinished ? (
            <button
              onClick={handleResume}
              className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/50 text-cyan-400 rounded-lg font-bold text-[10px] uppercase tracking-widest transition-all hover:bg-cyan-500/30"
            >
              Resume Sheet
            </button>
          ) : (
            <button
              onClick={handleFinish}
              className="px-4 py-2 bg-rose-500/20 border border-rose-500/50 text-rose-400 rounded-lg font-bold text-[10px] uppercase tracking-widest transition-all hover:bg-rose-500/30"
            >
              Finish Sheet
            </button>
          )}
          <button
            onClick={saveData}
            disabled={isSaving}
            className="p-2 text-slate-500 hover:text-cyan-400 transition-colors disabled:opacity-50"
          >
            <Save className={cn("w-5 h-5", isSaving && "animate-pulse")} />
          </button>
            <button
              onClick={toggleGrading}
              className={cn(
                "px-4 py-2 rounded-lg font-bold text-[10px] uppercase tracking-widest transition-all flex items-center space-x-2 border",
                isGradingMode 
                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400" 
                  : "bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10"
              )}
            >
              <Target className="w-3 h-3" />
              <span>{isGradingMode ? "Grading ON" : "Run Eval"}</span>
            </button>
          <button
            onClick={copyToClipboard}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 font-bold text-[10px] uppercase tracking-widest transition-all flex items-center space-x-2"
          >
            <Clipboard className="w-3 h-3" />
            <span>Copy</span>
          </button>
        </div>
      </header>

      {/* Grid Container */}
      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {questions.map((q) => {
            const isActive = activeIndex === q;
            const status = grading[q];

            return (
              <motion.div
                key={q}
                layout
                className={cn(
                  "relative glass-panel rounded-xl p-4 transition-all duration-300",
                  isActive && "cyan-glow border-cyan-500/50 bg-cyan-500/5",
                  status === 'correct' && "border-emerald-500 bg-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.2)]",
                  status === 'wrong' && "border-red-500 bg-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.2)]"
                )}
                onClick={() => setActiveIndex(q)}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] font-mono text-slate-500 font-bold">#{q.toString().padStart(2, '0')}</span>
                  <span className="text-[9px] font-mono text-slate-600">{formatShortTime(timers[q] || 0)}</span>
                </div>

                <div className="relative">
                  <input
                    ref={el => { inputRefs.current[q] = el; }}
                    type="text"
                    maxLength={10}
                    value={answers[q] || ''}
                    readOnly={isGradingMode || isFinished}
                    onChange={(e) => handleInputChange(e.target.value, q)}
                    onKeyDown={(e) => handleKeyDown(e, q)}
                    className={cn(
                      "w-full bg-transparent text-center text-2xl font-bold text-white focus:outline-none placeholder:text-white/5 uppercase",
                      (isGradingMode || isFinished) && "cursor-default"
                    )}
                    placeholder="—"
                  />
                  {isActive && !isGradingMode && (
                    <motion.div 
                      layoutId="active-indicator"
                      className="absolute -bottom-1 left-0 right-0 h-0.5 bg-cyan-400"
                    />
                  )}
                </div>

                <AnimatePresence>
                  {isGradingMode && status && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute top-2 right-2"
                    >
                      {status === 'correct' ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3 h-3 text-red-500" />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </main>

      {/* Footer Hint */}
      {isGradingMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 glass-panel px-6 py-2 rounded-full text-[9px] uppercase tracking-[0.2em] text-slate-500 font-bold flex items-center space-x-4">
          <span className="flex items-center space-x-1"><kbd className="bg-white/10 px-1 rounded">C</kbd> <span>Correct</span></span>
          <span className="flex items-center space-x-1"><kbd className="bg-white/10 px-1 rounded">X</kbd> <span>Wrong</span></span>
          <span className="flex items-center space-x-1"><kbd className="bg-white/10 px-1 rounded">ENTER</kbd> <span>Next</span></span>
        </div>
      )}
    </div>
  );
};
