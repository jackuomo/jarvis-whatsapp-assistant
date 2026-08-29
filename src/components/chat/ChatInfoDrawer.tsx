import React from 'react';
import {
  X,
  Phone,
  Video,
  FileText,
  Calendar,
  Users,
  Shield,
  Trash2,
  Sparkles,
  MapPin,
  CalendarPlus,
  Share2,
} from 'lucide-react';
import { Chat, Appointment } from '../../types';
import { Avatar } from '../common/Avatar';

interface ChatInfoDrawerProps {
  chat: Chat;
  appointments: Appointment[];
  onClose: () => void;
  onOpenSummary: () => void;
  onOpenDraft: () => void;
  onDetectAppointments: () => void;
  onAddAppointment: (apt: Appointment) => void;
  onStartCall: (isVideo: boolean) => void;
}

export const ChatInfoDrawer: React.FC<ChatInfoDrawerProps> = ({
  chat,
  appointments,
  onClose,
  onOpenSummary,
  onOpenDraft,
  onDetectAppointments,
  onAddAppointment,
  onStartCall,
}) => {
  const isGroup = chat.type === 'group';
  const isBot = chat.type === 'bot';

  const relatedAppointments = appointments.filter(
    (a) =>
      a.sourceChatId === chat.id ||
      a.participants.some((p) => p.toLowerCase().includes(chat.name.toLowerCase()))
  );

  return (
    <div className="w-full sm:w-[340px] md:w-[380px] h-full bg-white dark:bg-[#111b21] border-l border-neutral-200 dark:border-neutral-800 flex flex-col z-30 select-none animate-fadeIn">
      {/* Header */}
      <div className="h-16 px-4 bg-[#f0f2f5] dark:bg-[#202c33] flex items-center justify-between border-b border-black/5 dark:border-white/5">
        <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
          {isGroup ? 'Group Info' : 'Contact Info'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Profile Card */}
        <div className="flex flex-col items-center text-center">
          <Avatar
            name={chat.name}
            src={chat.avatar}
            size="xl"
            isBot={isBot}
            isOnline={!isGroup && chat.participants[0]?.isOnline}
            className="mb-3"
          />
          <h4 className="font-bold text-base text-neutral-900 dark:text-neutral-100">
            {chat.name}
          </h4>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {isGroup
              ? `Group • ${chat.participants.length} participants`
              : chat.participants[0]?.phone || 'AI Copilot'}
          </span>

          {/* Quick Call Actions */}
          {!isBot && (
            <div className="flex items-center gap-4 mt-4">
              <button
                type="button"
                onClick={() => onStartCall(false)}
                className="flex flex-col items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 hover:text-emerald-800"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <span>Audio</span>
              </button>

              <button
                type="button"
                onClick={() => onStartCall(true)}
                className="flex flex-col items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 hover:text-emerald-800"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center">
                  <Video className="w-4 h-4" />
                </div>
                <span>Video</span>
              </button>

              <button
                type="button"
                onClick={onOpenDraft}
                className="flex flex-col items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 hover:text-emerald-800"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span>AI Draft</span>
              </button>
            </div>
          )}
        </div>

        {/* Gemini AI Tools Section */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-[#13241f] dark:to-[#0f1d19] border border-emerald-200 dark:border-emerald-800 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Gemini AI Tools for This Chat
            </span>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onOpenSummary}
              className="w-full p-2.5 rounded-xl bg-white dark:bg-[#1f2c34] hover:bg-emerald-100/50 dark:hover:bg-emerald-900/40 text-left flex items-center justify-between transition-colors border border-emerald-200/50 dark:border-emerald-800/40 shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  Summarize All Messages
                </span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold">TL;DR</span>
            </button>

            <button
              type="button"
              onClick={onDetectAppointments}
              className="w-full p-2.5 rounded-xl bg-white dark:bg-[#1f2c34] hover:bg-emerald-100/50 dark:hover:bg-emerald-900/40 text-left flex items-center justify-between transition-colors border border-emerald-200/50 dark:border-emerald-800/40 shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  Scan for Appointments
                </span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold">Detect</span>
            </button>
          </div>
        </div>

        {/* Scheduled Appointments in this chat */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Calendar Events ({relatedAppointments.length})
            </h5>
          </div>

          {relatedAppointments.length === 0 ? (
            <p className="text-xs text-neutral-400 dark:text-neutral-500 italic p-3 bg-neutral-50 dark:bg-[#1f2c34] rounded-xl text-center">
              No appointments linked to this chat yet.
            </p>
          ) : (
            <div className="space-y-2">
              {relatedAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1f2c34] border border-neutral-200 dark:border-neutral-700 text-xs space-y-1"
                >
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {apt.title}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                    <span>📅 {apt.date}</span>
                    <span>⏰ {apt.time}</span>
                  </div>
                  {apt.location && (
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-rose-500" />
                      <span>{apt.location}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Description or Status message */}
        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
            {isGroup ? 'Group Description' : 'About'}
          </h5>
          <p className="text-xs text-neutral-800 dark:text-neutral-200 bg-neutral-50 dark:bg-[#1f2c34] p-3 rounded-xl">
            {chat.groupDescription || chat.participants[0]?.statusMessage || 'Hey there! I am using WhatsGemini.'}
          </p>
        </div>

        {/* Participants for Groups */}
        {isGroup && (
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              {chat.participants.length} Participants
            </h5>
            <div className="space-y-1.5">
              {chat.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <Avatar name={p.name} src={p.avatar} size="sm" isOnline={p.isOnline} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-xs text-neutral-900 dark:text-neutral-100 truncate">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate">{p.statusMessage}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Privacy notice */}
        <div className="flex items-center gap-2 p-3 rounded-xl bg-neutral-100 dark:bg-[#1f2c34] text-[11px] text-neutral-500">
          <Shield className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>End-to-end encrypted with zero background data retention.</span>
        </div>
      </div>
    </div>
  );
};
