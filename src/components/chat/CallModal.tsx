import React, { useState, useEffect } from 'react';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Volume2, Sparkles, User } from 'lucide-react';
import { Chat } from '../../types';
import { Avatar } from '../common/Avatar';

interface CallModalProps {
  isOpen: boolean;
  isVideo: boolean;
  chat: Chat;
  onEndCall: () => void;
}

export const CallModal: React.FC<CallModalProps> = ({
  isOpen,
  isVideo,
  chat,
  onEndCall,
}) => {
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(!isVideo);
  const [callStatus, setCallStatus] = useState<'Ringing...' | 'Connected'>('Ringing...');

  useEffect(() => {
    if (!isOpen) return;

    setCallDuration(0);
    setCallStatus('Ringing...');

    const connectTimeout = setTimeout(() => {
      setCallStatus('Connected');
    }, 2000);

    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);

    return () => {
      clearTimeout(connectTimeout);
      clearInterval(timer);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const formatCallTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="w-full max-w-md h-[550px] bg-gradient-to-b from-[#111b21] via-[#1f2c34] to-[#0c1317] rounded-3xl shadow-2xl border border-neutral-700/80 flex flex-col justify-between p-8 text-white relative overflow-hidden">
        {/* Top bar info */}
        <div className="flex flex-col items-center text-center pt-4 z-10">
          <span className="text-xs font-semibold tracking-wider uppercase text-emerald-400 flex items-center gap-1.5 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            WhatsApp {isVideo ? 'Video' : 'Voice'} Call • End-to-End Encrypted
          </span>

          <Avatar
            name={chat.name}
            src={chat.avatar}
            size="xl"
            className="w-24 h-24 my-4 ring-4 ring-emerald-500/30"
          />

          <h3 className="font-bold text-xl tracking-tight">{chat.name}</h3>

          <span className="text-xs text-neutral-300 mt-1 font-mono">
            {callStatus === 'Ringing...' ? 'Ringing...' : formatCallTime(callDuration)}
          </span>
        </div>

        {/* Middle decorative / video placeholder */}
        {isVideo && !isVideoOff ? (
          <div className="absolute inset-0 opacity-40 bg-cover bg-center pointer-events-none" style={{ backgroundImage: `url(${chat.avatar})` }} />
        ) : (
          <div className="flex flex-col items-center justify-center text-center my-4 text-xs text-neutral-400 z-10">
            <Sparkles className="w-5 h-5 text-emerald-400 mb-1" />
            <span>Gemini AI Call Assistant is listening for appointment notes...</span>
          </div>
        )}

        {/* Controls bar */}
        <div className="flex items-center justify-center gap-5 pb-4 z-10">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              isMuted ? 'bg-rose-600 text-white' : 'bg-neutral-800 hover:bg-neutral-700 text-white'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setIsVideoOff(!isVideoOff)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              isVideoOff ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-emerald-600 text-white'
            }`}
            title={isVideoOff ? 'Turn video on' : 'Turn video off'}
          >
            {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>

          {/* End Call */}
          <button
            type="button"
            onClick={onEndCall}
            className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-95 text-white flex items-center justify-center shadow-lg transition-transform"
            title="End Call"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
