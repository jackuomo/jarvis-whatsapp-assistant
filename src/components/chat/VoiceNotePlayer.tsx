import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Mic } from 'lucide-react';

interface VoiceNotePlayerProps {
  duration?: number; // duration in seconds
  isSent?: boolean;
}

export const VoiceNotePlayer: React.FC<VoiceNotePlayerProps> = ({
  duration = 18,
  isSent = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentProgress, setCurrentProgress] = useState(0);
  const timerRef = useRef<any>(null);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentProgress((prev) => {
          if (prev >= duration) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 0.25;
        });
      }, 250);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, duration]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  // Generate a fake audio waveform bar heights
  const bars = [4, 8, 14, 20, 12, 18, 24, 16, 10, 14, 22, 18, 12, 6, 10, 16, 20, 14, 8, 12, 18, 14, 8, 4];
  const progressRatio = currentProgress / duration;

  return (
    <div className="flex items-center gap-3 py-1 px-1 min-w-[220px] max-w-[280px]">
      <button
        type="button"
        onClick={togglePlay}
        className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-95 flex-shrink-0 shadow-sm ${
          isSent
            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
            : 'bg-emerald-600 text-white hover:bg-emerald-700'
        }`}
        title={isPlaying ? 'Pause voice message' : 'Play voice message'}
      >
        {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 flex flex-col justify-center gap-1.5">
        {/* Waveform bars */}
        <div
          className="flex items-center gap-[3px] h-6 cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const ratio = Math.max(0, Math.min(1, clickX / rect.width));
            setCurrentProgress(ratio * duration);
          }}
        >
          {bars.map((height, i) => {
            const barRatio = i / bars.length;
            const isPlayed = barRatio <= progressRatio;
            return (
              <div
                key={i}
                style={{ height: `${height}px` }}
                className={`w-[3px] rounded-full transition-colors ${
                  isPlayed
                    ? isSent
                      ? 'bg-emerald-900 dark:bg-emerald-200'
                      : 'bg-emerald-600 dark:bg-emerald-400'
                    : isSent
                    ? 'bg-emerald-300 dark:bg-emerald-800/60'
                    : 'bg-neutral-300 dark:bg-neutral-600'
                }`}
              />
            );
          })}
        </div>

        <div className="flex justify-between items-center text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
          <span>{formatTime(isPlaying ? currentProgress : duration)}</span>
          <div className="flex items-center gap-1 text-[10px]">
            <Mic className="w-3 h-3 text-emerald-500" />
            <span>Voice</span>
          </div>
        </div>
      </div>
    </div>
  );
};
