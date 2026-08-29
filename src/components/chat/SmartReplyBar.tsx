import React from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { SmartReplySuggestion } from '../../types';

interface SmartReplyBarProps {
  suggestions: SmartReplySuggestion[];
  isLoading?: boolean;
  onSelectReply: (replyText: string) => void;
  onRefreshSuggestions: () => void;
}

export const SmartReplyBar: React.FC<SmartReplyBarProps> = ({
  suggestions,
  isLoading = false,
  onSelectReply,
  onRefreshSuggestions,
}) => {
  if (suggestions.length === 0 && !isLoading) {
    return null;
  }

  return (
    <div className="px-4 py-2 bg-[#f0f2f5]/90 dark:bg-[#111b21]/90 backdrop-blur-md border-t border-black/5 dark:border-white/5 flex items-center gap-2 overflow-x-auto no-scrollbar animate-fadeIn">
      <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 pl-1 pr-2 flex-shrink-0">
        <Sparkles className="w-3.5 h-3.5" />
        <span className="text-[11px] uppercase tracking-wider hidden sm:inline">AI Replies</span>
      </div>

      <div className="flex items-center gap-2 flex-1 overflow-x-auto py-0.5 no-scrollbar">
        {isLoading ? (
          <div className="flex items-center gap-2 py-1 px-2 text-xs text-neutral-500 dark:text-neutral-400">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
            <span>Generating context replies...</span>
          </div>
        ) : (
          suggestions.map((suggestion, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectReply(suggestion.text)}
              className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-white dark:bg-[#202c33] text-neutral-800 dark:text-neutral-200 border border-neutral-200/80 dark:border-neutral-700 hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 active:scale-95 transition-all shadow-xs"
            >
              <span>{suggestion.text}</span>
            </button>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={onRefreshSuggestions}
        disabled={isLoading}
        title="Regenerate smart replies"
        className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-400 flex-shrink-0 transition-colors"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
      </button>
    </div>
  );
};
