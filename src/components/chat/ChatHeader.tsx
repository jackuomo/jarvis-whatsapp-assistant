import React, { useState } from 'react';
import {
  Phone,
  Video,
  Search,
  MoreVertical,
  Sparkles,
  FileText,
  Calendar,
  Wand2,
  Info,
  CalendarPlus,
  ArrowLeft,
} from 'lucide-react';
import { Chat } from '../../types';
import { Avatar } from '../common/Avatar';

interface ChatHeaderProps {
  chat: Chat;
  onOpenSummary: () => void;
  onOpenDraft: () => void;
  onDetectAppointments: () => void;
  onToggleInfoDrawer: () => void;
  onStartCall: (isVideo: boolean) => void;
  onBackMobile?: () => void;
  onOpenPhoneModal?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  chat,
  onOpenSummary,
  onOpenDraft,
  onDetectAppointments,
  onToggleInfoDrawer,
  onStartCall,
  onBackMobile,
  onOpenPhoneModal,
}) => {
  const [showAiMenu, setShowAiMenu] = useState(false);
  const isBot = chat.type === 'bot';
  const isGroup = chat.type === 'group';

  const getSubtitle = () => {
    if (isBot) return '✨ Jarvis (Jack Chow\'s PA) • +601137327302 • Google Calendar Synced';
    if (chat.isTyping) {
      return `${chat.typingUser ? chat.typingUser : 'Someone'} is typing...`;
    }
    if (isGroup) {
      return chat.participants.map((p) => p.name.split(' ')[0]).join(', ');
    }
    return chat.participants[0]?.isOnline ? 'Online' : chat.participants[0]?.lastSeen || 'Offline';
  };

  return (
    <div className="h-16 px-4 bg-[#f0f2f5] dark:bg-[#202c33] flex items-center justify-between border-b border-black/5 dark:border-white/5 select-none relative z-20">
      {/* Contact / Group Info */}
      <div className="flex items-center gap-3 min-w-0">
        {onBackMobile && (
          <button
            type="button"
            onClick={onBackMobile}
            className="md:hidden p-1.5 -ml-1 text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}

        <div
          onClick={onToggleInfoDrawer}
          className="flex items-center gap-3 cursor-pointer min-w-0 group"
        >
          <Avatar
            name={chat.name}
            src={chat.avatar}
            size="md"
            isBot={isBot}
            isOnline={!isGroup && chat.participants[0]?.isOnline}
          />
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1.5 leading-none">
              {chat.name}
            </h3>
            <span
              className={`text-[11px] truncate block mt-1 ${
                chat.isTyping
                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {getSubtitle()}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
        {/* Real Phone Connection / Webhook Status */}
        {onOpenPhoneModal && (
          <button
            type="button"
            onClick={onOpenPhoneModal}
            title="Real Phone WhatsApp Connection & Webhook"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold transition-all active:scale-95 shadow-2xs"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="hidden sm:inline">+601137327302</span>
            <span className="sm:hidden">Gateway</span>
          </button>
        )}

        {/* Gemini AI Action Suite */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAiMenu(!showAiMenu)}
            title="Gemini AI Tools"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all active:scale-95 shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>

          {showAiMenu && (
            <div
              className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#202c33] rounded-2xl shadow-xl border border-neutral-200 dark:border-neutral-700 py-1.5 z-50 animate-fadeIn"
              onClick={() => setShowAiMenu(false)}
            >
              {onOpenPhoneModal && (
                <button
                  type="button"
                  onClick={onOpenPhoneModal}
                  className="w-full px-4 py-2.5 text-xs text-left text-neutral-800 dark:text-neutral-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2.5 border-b border-neutral-100 dark:border-neutral-800"
                >
                  <span className="w-4 h-4 text-emerald-600 dark:text-emerald-400 text-center font-bold">📱</span>
                  <div>
                    <div className="font-semibold leading-none text-emerald-700 dark:text-emerald-400">Phone Webhook & Gateway</div>
                    <div className="text-[10px] text-neutral-400 mt-0.5">Real WhatsApp link status</div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSummary}
                className="w-full px-4 py-2.5 text-xs text-left text-neutral-800 dark:text-neutral-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2.5"
              >
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-semibold leading-none">Summarize Thread</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">TL;DR, decisions & tasks</div>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenDraft}
                className="w-full px-4 py-2.5 text-xs text-left text-neutral-800 dark:text-neutral-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2.5"
              >
                <Wand2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-semibold leading-none">Draft Smart Message</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">Customize tone & language</div>
                </div>
              </button>

              <button
                type="button"
                onClick={onDetectAppointments}
                className="w-full px-4 py-2.5 text-xs text-left text-neutral-800 dark:text-neutral-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2.5"
              >
                <CalendarPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-semibold leading-none">Extract Appointments</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">Detect dates & meetings</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Video Call */}
        {!isBot && (
          <button
            type="button"
            onClick={() => onStartCall(true)}
            title="Video Call"
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300 transition-colors"
          >
            <Video className="w-4 h-4" />
          </button>
        )}

        {/* Audio Call */}
        {!isBot && (
          <button
            type="button"
            onClick={() => onStartCall(false)}
            title="Voice Call"
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300 transition-colors"
          >
            <Phone className="w-4 h-4" />
          </button>
        )}

        {/* Info Drawer Toggle */}
        <button
          type="button"
          onClick={onToggleInfoDrawer}
          title="Contact & Chat Info"
          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300 transition-colors"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
