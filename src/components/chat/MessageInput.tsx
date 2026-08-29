import React, { useState, useRef, useEffect } from 'react';
import {
  Smile,
  Paperclip,
  Mic,
  Send,
  Sparkles,
  CalendarPlus,
  Image,
  FileText,
  X,
  Radio,
  StopCircle,
} from 'lucide-react';
import { Message } from '../../types';

interface MessageInputProps {
  onSendMessage: (text: string, isAiPrompt?: boolean) => void;
  onSendVoiceNote: (duration: number) => void;
  onOpenDraftAssistant: () => void;
  onOpenAppointmentPicker: () => void;
  replyingTo?: Message | null;
  onCancelReply?: () => void;
  isBotChat?: boolean;
}

const COMMON_EMOJIS = ['😊', '😂', '👍', '❤️', '🙌', '🎉', '🔥', '☕', '🗓️', '✨', '🏖️', '💪', '🚀', '🍕', '👋'];

export const MessageInput: React.FC<MessageInputProps> = ({
  onSendMessage,
  onSendVoiceNote,
  onOpenDraftAssistant,
  onOpenAppointmentPicker,
  replyingTo,
  onCancelReply,
  isBotChat = false,
}) => {
  const [text, setText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recordingTimer = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isRecording) {
      setRecordingSeconds(0);
      recordingTimer.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (recordingTimer.current) clearInterval(recordingTimer.current);
    }
    return () => {
      if (recordingTimer.current) clearInterval(recordingTimer.current);
    };
  }, [isRecording]);

  const handleSend = () => {
    if (!text.trim()) return;
    const isAi = isBotChat || text.trim().toLowerCase().startsWith('@gemini');
    onSendMessage(text.trim(), isAi);
    setText('');
    setShowEmojiPicker(false);
    setShowAttachMenu(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStopRecording = (send: boolean) => {
    setIsRecording(false);
    if (send && recordingSeconds >= 1) {
      onSendVoiceNote(recordingSeconds);
    }
  };

  const addEmoji = (emoji: string) => {
    setText((prev) => prev + emoji);
    setShowEmojiPicker(false);
    textareaRef.current?.focus();
  };

  return (
    <div className="bg-[#f0f2f5] dark:bg-[#202c33] border-t border-black/5 dark:border-white/5 select-none relative z-20">
      {/* Replying banner */}
      {replyingTo && (
        <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800 flex items-center justify-between animate-fadeIn">
          <div className="text-xs">
            <span className="font-bold text-emerald-700 dark:text-emerald-300">
              Replying to {replyingTo.senderName}:
            </span>
            <p className="text-neutral-600 dark:text-neutral-300 truncate max-w-lg mt-0.5">
              {replyingTo.text}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Emoji Picker Popover */}
      {showEmojiPicker && (
        <div className="absolute bottom-full left-4 mb-2 p-3 bg-white dark:bg-[#1f2c34] rounded-2xl shadow-xl border border-neutral-200 dark:border-neutral-700 z-50 animate-fadeIn w-64">
          <span className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider block mb-2">
            Frequent Emojis
          </span>
          <div className="grid grid-cols-5 gap-2 text-xl">
            {COMMON_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => addEmoji(em)}
                className="hover:scale-125 transition-transform p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {em}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Attachment Popover */}
      {showAttachMenu && (
        <div className="absolute bottom-full left-12 mb-2 p-2 bg-white dark:bg-[#1f2c34] rounded-2xl shadow-xl border border-neutral-200 dark:border-neutral-700 z-50 animate-fadeIn space-y-1 w-48">
          <button
            type="button"
            onClick={() => {
              setShowAttachMenu(false);
              onOpenAppointmentPicker();
            }}
            className="w-full px-3 py-2 text-xs text-left text-neutral-800 dark:text-neutral-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl flex items-center gap-2.5 transition-colors"
          >
            <CalendarPlus className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">Share Appointment</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowAttachMenu(false);
              onOpenDraftAssistant();
            }}
            className="w-full px-3 py-2 text-xs text-left text-neutral-800 dark:text-neutral-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl flex items-center gap-2.5 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">Gemini AI Drafter</span>
          </button>
        </div>
      )}

      {/* Input Bar */}
      <div className="px-4 py-2.5 flex items-center gap-2">
        {isRecording ? (
          /* Voice Recording Mode */
          <div className="flex-1 flex items-center justify-between px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 animate-pulse">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              <Radio className="w-4 h-4" />
              <span>Recording Voice Note: {recordingSeconds}s</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStopRecording(false)}
                className="px-3 py-1 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleStopRecording(true)}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
              >
                Send Voice Note
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Emoji Trigger */}
            <button
              type="button"
              onClick={() => {
                setShowEmojiPicker(!showEmojiPicker);
                setShowAttachMenu(false);
              }}
              className="p-2 rounded-full text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors"
              title="Add Emoji"
            >
              <Smile className="w-5 h-5" />
            </button>

            {/* Attachment Trigger */}
            <button
              type="button"
              onClick={() => {
                setShowAttachMenu(!showAttachMenu);
                setShowEmojiPicker(false);
              }}
              className="p-2 rounded-full text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors"
              title="Attach Event or Media"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            {/* AI Sparks Quick Launcher inside input */}
            <button
              type="button"
              onClick={onOpenDraftAssistant}
              className="p-1.5 rounded-full text-emerald-700 dark:text-emerald-400 bg-emerald-100/60 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900 transition-all"
              title="AI Message Drafter (Tones & Languages)"
            >
              <Sparkles className="w-4 h-4" />
            </button>

            {/* Main Text Input */}
            <div className="flex-1 relative flex items-center">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={
                  isBotChat
                    ? 'Ask Gemini anything, draft texts, or schedule appointments...'
                    : 'Type a message or "@gemini" to ask AI...'
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#2a3942] border-none text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 max-h-24 resize-none leading-relaxed"
              />
            </div>

            {/* Send or Voice Record Button */}
            {text.trim() ? (
              <button
                type="button"
                onClick={handleSend}
                className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white transition-all shadow-xs flex-shrink-0"
                title="Send Message"
              >
                <Send className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRecording(true)}
                className="p-2.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-400 transition-colors flex-shrink-0"
                title="Hold to Record Voice Message"
              >
                <Mic className="w-5 h-5" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
