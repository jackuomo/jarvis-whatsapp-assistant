import React, { useState } from 'react';
import { Check, CheckCheck, Sparkles, Smile, CornerUpLeft, CalendarPlus, Copy } from 'lucide-react';
import { Message, Appointment } from '../../types';
import { VoiceNotePlayer } from './VoiceNotePlayer';
import { AppointmentCard } from './AppointmentCard';

interface MessageBubbleProps {
  message: Message;
  isGroup?: boolean;
  onAddAppointment?: (apt: Appointment) => void;
  onViewAppointment?: (apt: Appointment) => void;
  onReaction?: (messageId: string, emoji: string) => void;
  onReply?: (message: Message) => void;
}

const EMOJI_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '🎉'];

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isGroup = false,
  onAddAppointment,
  onViewAppointment,
  onReaction,
  onReply,
}) => {
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const isMe = message.senderId === 'me';
  const isBot = message.senderId === 'gemini-bot';
  const isSystem = message.type === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-3">
        <div className="px-4 py-1.5 rounded-lg bg-[#e1f3fb] dark:bg-[#182229] border border-blue-200/50 dark:border-blue-900/40 text-[11px] text-neutral-600 dark:text-neutral-300 shadow-2xs text-center max-w-md">
          {message.text}
        </div>
      </div>
    );
  }

  const formatTextWithMarkdown = (text: string) => {
    // Basic Markdown formatting for WhatsApp (bold *text*, italic _text_, code `text`)
    const parts = text.split('\n');
    return parts.map((line, lineIdx) => {
      // Parse bold **text** or *text*
      const renderedLine = line
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<strong>$1</strong>')
        .replace(/`(.*?)`/g, '<code class="bg-black/10 dark:bg-white/10 px-1 py-0.5 rounded text-[11px] font-mono">$1</code>');

      return (
        <span
          key={lineIdx}
          className="block"
          dangerouslySetInnerHTML={{ __html: renderedLine || '&nbsp;' }}
        />
      );
    });
  };

  const getStatusIcon = () => {
    switch (message.status) {
      case 'sending':
        return <span className="w-2.5 h-2.5 rounded-full border-1 border-neutral-400 border-t-transparent animate-spin inline-block" />;
      case 'sent':
        return <Check className="w-3.5 h-3.5 text-neutral-400" />;
      case 'delivered':
        return <CheckCheck className="w-3.5 h-3.5 text-neutral-400" />;
      case 'read':
        return <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`group relative flex flex-col mb-1.5 select-text ${
        isMe ? 'items-end' : 'items-start'
      }`}
    >
      {/* Sender name for group chats if incoming */}
      {!isMe && isGroup && !isBot && (
        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 ml-3 mb-0.5">
          {message.senderName}
        </span>
      )}

      {/* Bubble Container */}
      <div className="relative max-w-[85%] sm:max-w-[70%]">
        {/* Hover Quick Actions */}
        <div
          className={`absolute top-0 -mt-7 hidden group-hover:flex items-center gap-1 bg-white dark:bg-[#202c33] rounded-full px-2 py-0.5 shadow-md border border-neutral-200 dark:border-neutral-700 z-10 ${
            isMe ? 'right-0' : 'left-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowReactionPicker(!showReactionPicker)}
            className="p-1 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
            title="React"
          >
            <Smile className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onReply?.(message)}
            className="p-1 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
            title="Reply"
          >
            <CornerUpLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(message.text)}
            className="p-1 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
            title="Copy Text"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Reaction Popover */}
        {showReactionPicker && (
          <div
            className={`absolute -top-10 flex items-center gap-1.5 bg-white dark:bg-[#202c33] p-1.5 rounded-full shadow-xl border border-neutral-200 dark:border-neutral-700 z-30 animate-fadeIn ${
              isMe ? 'right-0' : 'left-0'
            }`}
          >
            {EMOJI_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onReaction?.(message.id, emoji);
                  setShowReactionPicker(false);
                }}
                className="hover:scale-125 transition-transform p-1 text-sm active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Message Bubble Card */}
        <div
          className={`rounded-2xl px-3.5 py-2 shadow-xs transition-colors relative ${
            isMe
              ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-neutral-900 dark:text-neutral-100 rounded-tr-xs'
              : isBot
              ? 'bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/90 dark:from-[#11241f] dark:via-[#1a2e26] dark:to-[#0f1f1a] text-neutral-900 dark:text-neutral-100 border border-emerald-300/80 dark:border-emerald-700/60 rounded-tl-xs'
              : 'bg-white dark:bg-[#202c33] text-neutral-900 dark:text-neutral-100 rounded-tl-xs'
          }`}
        >
          {/* AI Badge header if AI generated */}
          {(message.isAiGenerated || isBot) && (
            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 pb-1 mb-1 border-b border-emerald-200/50 dark:border-emerald-800/40">
              <div className="flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>{isBot ? 'Jarvis • Jack Chow\'s PA (+601137327302)' : 'Sent via Jarvis (Jack\'s PA 🤖)'}</span>
              </div>
              {isBot && (
                <span className="text-[9px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-900/50 px-1.5 py-0.2 rounded">
                  📅 Google Calendar
                </span>
              )}
            </div>
          )}

          {/* Reply-to quote preview */}
          {message.replyTo && (
            <div className="mb-2 p-2 rounded-lg bg-black/5 dark:bg-white/5 border-l-3 border-emerald-600 text-xs">
              <span className="font-bold text-[11px] text-emerald-700 dark:text-emerald-400 block">
                {message.replyTo.senderName}
              </span>
              <p className="text-neutral-600 dark:text-neutral-300 line-clamp-2 text-[11px]">
                {message.replyTo.text}
              </p>
            </div>
          )}

          {/* Content by type */}
          {message.type === 'voice' ? (
            <VoiceNotePlayer duration={message.audioDuration || 18} isSent={isMe} />
          ) : message.type === 'appointment' && message.appointmentData ? (
            <AppointmentCard
              appointment={message.appointmentData}
              isSent={isMe}
              onAddToAgenda={onAddAppointment}
              onViewInAgenda={onViewAppointment}
            />
          ) : (
            <div className="text-sm font-normal leading-relaxed break-words">
              {formatTextWithMarkdown(message.text)}
            </div>
          )}

          {/* Timestamp & Delivery Status */}
          <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-neutral-400 dark:text-neutral-400 select-none">
            <span>{message.timestamp}</span>
            {isMe && <span>{getStatusIcon()}</span>}
          </div>
        </div>

        {/* Reaction Badges Below Bubble */}
        {message.reactions && Object.keys(message.reactions).length > 0 && (
          <div
            className={`flex items-center gap-1 -mt-2 z-10 ${
              isMe ? 'justify-end mr-2' : 'justify-start ml-2'
            }`}
          >
            {Object.entries(message.reactions).map(([emoji, users]) => {
              const userList = (users || []) as string[];
              return (
                <span
                  key={emoji}
                  title={`Reacted by: ${userList.join(', ')}`}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#1f2c34] border border-neutral-200 dark:border-neutral-700 shadow-2xs text-xs"
                >
                  <span>{emoji}</span>
                  {userList.length > 1 && (
                    <span className="text-[10px] font-bold text-neutral-600 dark:text-neutral-300">
                      {userList.length}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
