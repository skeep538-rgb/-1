
import React, { useState, useEffect, useRef } from 'react';
import { Timer as TimerIcon, X, Volume2 } from 'lucide-react';

interface TimerProps {
  initialSeconds: number;
  onClose: () => void;
}

const Timer: React.FC<TimerProps> = ({ initialSeconds, onClose }) => {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [chimeType, setChimeType] = useState<number>(0); // 0: High, 1: Mid, 2: Deep
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (timeLeft <= 0) {
      if (!hasPlayedRef.current) {
        playChime(chimeType);
        hasPlayedRef.current = true;
      }
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, chimeType]);

  const playChime = (type: number) => {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    // Metallic sound synthesis
    const frequencies = [880, 440, 220]; // High, Mid, Deep
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequencies[type], audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(frequencies[type] * 2, audioCtx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 1.5);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed bottom-24 left-4 right-4 z-50">
      <div className="bg-slate-900 text-white p-5 rounded-[32px] shadow-2xl flex items-center justify-between border border-white/10 backdrop-blur-xl bg-opacity-95">
        <div className="flex items-center space-x-4">
          <div className={`p-3 rounded-2xl ${timeLeft === 0 ? 'bg-green-500 animate-pulse' : 'bg-blue-600'}`}>
            <TimerIcon size={24} />
          </div>
          <div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rest Timer</div>
            <span className="text-2xl font-black font-mono tracking-tighter">
              {timeLeft === 0 ? "START NOW!" : formatTime(timeLeft)}
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => {
              const next = (chimeType + 1) % 3;
              setChimeType(next);
              playChime(next);
            }}
            className="p-3 bg-slate-800 rounded-2xl hover:bg-slate-700 transition-colors flex items-center space-x-1"
          >
            <Volume2 size={16} />
            <span className="text-[10px] font-bold">벨 {chimeType + 1}</span>
          </button>
          <button onClick={onClose} className="p-3 bg-red-500/20 text-red-500 rounded-2xl">
            <X size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Timer;
