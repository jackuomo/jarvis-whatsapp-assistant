import React, { useEffect, useRef } from 'react';
import { Message, Appointment, SmartReplySuggestion } from '../../types';
import { MessageBubble } from './MessageBubble';
import { SmartReplyBar } from './SmartReplyBar';
import { Lock, Sparkles } from 'lucide-react';

interface MessageListProps {
  messages: Message[];
  isGroup?: boolean;
  onAddAppointment?: (apt: Appointment) => void;
  onViewAppointment?: (apt: Appointment) => void;
  onReaction?: (messageId: string, emoji: string) => void;
  onReply?: (message: Message) => void;
  smartReplies: SmartReplySuggestion[];
  isLoadingSmartReplies?: boolean;
  onSelectSmartReply: (replyText: string) => void;
  onRefreshSmartReplies: () => void;
  isBotChat?: boolean;
  pendingDelegation?: any;
  onConfirmDelegation?: (delegation: any) => void;
  onCancelDelegation?: () => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  isGroup = false,
  onAddAppointment,
  onViewAppointment,
  onReaction,
  onReply,
  smartReplies,
  isLoadingSmartReplies = false,
  onSelectSmartReply,
  onRefreshSmartReplies,
  isBotChat = false,
  pendingDelegation,
  onConfirmDelegation,
  onCancelDelegation,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, smartReplies.length, pendingDelegation]);

  const botQuickPrompts = [
    'Ask Cindy whether free for dinner tonight',
    'Ask Sarah for coffee this Sunday 3:30pm',
    'Run Morning Routine & Schedule Briefing',
    'What are my appointments today?',
  ];

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden relative bg-[#efeae2] dark:bg-[#0c1317]">
      {/* WhatsApp Subtle Background Pattern Overlay */}
      <div
        className="absolute inset-0 opacity-[0.06] dark:opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#00a884 1px, transparent 1px), radial-gradient(#00a884 1px, #efeae2 1px)`,
          backgroundSize: '24px 24px',
          backgroundPosition: '0 0, 12px 12px',
        }}
      />

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 space-y-1 relative z-10">
        {/* End-to-End Encryption / Privacy Banner */}
        <div className="flex justify-center my-3">
          <div className="px-3.5 py-1.5 rounded-lg bg-[#ffeecd] dark:bg-[#182229] border border-amber-300/40 dark:border-neutral-800 text-[10px] text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5 shadow-2xs text-center max-w-sm">
            <Lock className="w-3 h-3 text-amber-700 dark:text-amber-400 flex-shrink-0" />
            <span>Messages are encrypted. Jarvis PA (+601137327302) Google Calendar sync active.</span>
          </div>
        </div>

        {/* Date Divider */}
        <div className="flex justify-center my-3">
          <span className="px-3 py-1 rounded-lg bg-white/90 dark:bg-[#182229]/90 backdrop-blur-xs text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 shadow-2xs">
            TODAY
          </span>
        </div>

        {/* Messages */}
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isGroup={isGroup}
            onAddAppointment={onAddAppointment}
            onViewAppointment={onViewAppointment}
            onReaction={onReaction}
            onReply={onReply}
          />
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Pending Delegation Action Banner for Jarvis */}
      {isBotChat && pendingDelegation && (
        <div className="px-4 py-2.5 bg-emerald-50/95 dark:bg-[#122822]/95 border-t border-emerald-300 dark:border-emerald-700/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-2 animate-fadeIn z-20">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
            <div className="text-xs">
              <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                {pendingDelegation.targetContactName} confirmed {pendingDelegation.task.proposedTime || '7:00 PM'} tonight!
              </span>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block">
                Confirm to reply to {pendingDelegation.targetContactName.split(' ')[0]} and sync to Google Calendar
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirmDelegation?.(pendingDelegation)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-semibold rounded-lg shadow-xs transition-all flex items-center gap-1.5"
            >
              <span>✅ Confirm {pendingDelegation.task.proposedTime || '7:00 PM'}</span>
            </button>
            <button
              type="button"
              onClick={onCancelDelegation}
              className="px-2.5 py-1.5 text-xs text-neutral-600 dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Jarvis Bot Quick Suggestions */}
      {isBotChat && !pendingDelegation && (
        <div className="px-4 py-2 bg-[#f0f2f5]/90 dark:bg-[#111b21]/90 backdrop-blur-md border-t border-black/5 dark:border-white/5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 pl-1 pr-2 flex-shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="text-[11px] uppercase tracking-wider hidden sm:inline">PA Commands</span>
          </div>
          <div className="flex items-center gap-1.5 flex-1 overflow-x-auto py-0.5 no-scrollbar">
            {botQuickPrompts.map((promptText, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectSmartReply(promptText)}
                className="flex-shrink-0 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-full bg-white dark:bg-[#202c33] text-neutral-800 dark:text-neutral-200 border border-neutral-200/80 dark:border-neutral-700 hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 active:scale-95 transition-all shadow-xs"
              >
                <span>{promptText}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Smart Reply Bar (shown if not in direct bot chat) */}
      {!isBotChat && smartReplies.length > 0 && (
        <SmartReplyBar
          suggestions={smartReplies}
          isLoading={isLoadingSmartReplies}
          onSelectReply={onSelectSmartReply}
          onRefreshSuggestions={onRefreshSmartReplies}
        />
      )}
    </div>
  );
};
