import React, { useState } from 'react';
import { Sparkles, X, Send, Copy, Check, Wand2, RefreshCw, Globe, MessageSquare, ArrowRight } from 'lucide-react';
import { DraftOptions, MessageTone } from '../../types';
import { draftMessage } from '../../services/aiService';

interface SmartDraftModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientName: string;
  chatContext?: any[];
  onApplyDraft: (text: string, sendImmediately?: boolean) => void;
}

const TONES: { id: MessageTone; label: string; emoji: string; desc: string }[] = [
  { id: 'friendly', label: 'Friendly', emoji: '😊', desc: 'Warm & welcoming' },
  { id: 'casual', label: 'Casual', emoji: '🤙', desc: 'Relaxed & everyday' },
  { id: 'witty', label: 'Witty', emoji: '⚡', desc: 'Clever & humorous' },
  { id: 'professional', label: 'Polite / Work', emoji: '👔', desc: 'Clear & respectful' },
  { id: 'concise', label: 'Concise', emoji: '🎯', desc: 'Short & straight to the point' },
  { id: 'empathetic', label: 'Empathetic', emoji: '💛', desc: 'Supportive & understanding' },
  { id: 'enthusiastic', label: 'Enthusiastic', emoji: '🎉', desc: 'High energy & excited' },
];

const LANGUAGES = [
  'English',
  'Spanish (Español)',
  'French (Français)',
  'German (Deutsch)',
  'Mandarin (中文)',
  'Japanese (日本語)',
  'Portuguese (Português)',
  'Italian (Italiano)',
  'Hindi (हिन्दी)',
];

export const SmartDraftModal: React.FC<SmartDraftModalProps> = ({
  isOpen,
  onClose,
  recipientName,
  chatContext = [],
  onApplyDraft,
}) => {
  const [intent, setIntent] = useState('');
  const [selectedTone, setSelectedTone] = useState<MessageTone>('friendly');
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [selectedLength, setSelectedLength] = useState<'short' | 'medium' | 'detailed'>('medium');
  const [isGenerating, setIsGenerating] = useState(false);
  const [primaryDraft, setPrimaryDraft] = useState('');
  const [variations, setVariations] = useState<string[]>([]);
  const [explanation, setExplanation] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!intent.trim()) return;
    setIsGenerating(true);
    try {
      const res = await draftMessage({
        intent: intent.trim(),
        tone: selectedTone,
        language: selectedLanguage,
        length: selectedLength,
        recipientName,
        chatContext: chatContext.slice(-6),
      });
      setPrimaryDraft(res.primaryDraft);
      setVariations(res.variations || []);
      setExplanation(res.explanation || '');
    } catch (err) {
      console.error('Failed to generate draft:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const quickPrompts = [
    `Confirm our upcoming meetup with ${recipientName}`,
    `Politely ask to reschedule for 30 minutes later`,
    `Thank ${recipientName} and check in on how their week is going`,
    `Ask if they can send the location pin or address`,
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#1f2c34] w-full max-w-2xl rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center backdrop-blur-xs">
              <Sparkles className="w-4 h-4 text-emerald-200" />
            </div>
            <div>
              <h3 className="font-bold text-base tracking-tight leading-none">Gemini AI Texting Copilot</h3>
              <p className="text-xs text-emerald-100 mt-1">
                Draft the perfect message for <span className="font-semibold text-white">{recipientName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick prompt ideas */}
          <div>
            <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider block mb-2">
              What do you want to say?
            </label>
            <div className="relative">
              <textarea
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
                placeholder={`e.g. Tell ${recipientName} I'm running 10 mins late due to traffic, but super excited to see them!`}
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 transition-all resize-none"
              />
            </div>

            {/* Quick Chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setIntent(p)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-neutral-600 dark:text-neutral-300 hover:text-emerald-700 dark:hover:text-emerald-300 border border-neutral-200/60 dark:border-neutral-700/60 transition-colors text-left"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Tone Selector */}
          <div>
            <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider block mb-2">
              Select Desired Tone
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TONES.map((t) => {
                const isSelected = selectedTone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTone(t.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 ring-1 ring-emerald-600 text-emerald-900 dark:text-emerald-200'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111b21] text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-600'
                    }`}
                  >
                    <span className="text-base">{t.emoji}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-none">{t.label}</div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">{t.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language and Length row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider block mb-1.5">
                Language
              </label>
              <div className="relative">
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider block mb-1.5">
                Length
              </label>
              <div className="flex rounded-xl bg-neutral-100 dark:bg-[#111b21] p-1 border border-neutral-200 dark:border-neutral-700">
                {(['short', 'medium', 'detailed'] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setSelectedLength(len)}
                    className={`flex-1 py-1 text-xs font-medium capitalize rounded-lg transition-all ${
                      selectedLength === len
                        ? 'bg-white dark:bg-[#202c33] text-emerald-700 dark:text-emerald-300 shadow-xs'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    {len}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !intent.trim()}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99]"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Crafting AI Draft with Gemini...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Generate Smart Message</span>
              </>
            )}
          </button>

          {/* Output section */}
          {primaryDraft && (
            <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-700/80 animate-fadeIn">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Recommended Message
                </span>
                {explanation && (
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 italic">
                    {explanation}
                  </span>
                )}
              </div>

              {/* Primary Draft Box */}
              <div className="p-4 rounded-xl bg-[#d9fdd3] dark:bg-[#005c4b] border border-emerald-300 dark:border-emerald-700 shadow-xs relative group">
                <p className="text-sm text-neutral-900 dark:text-neutral-100 whitespace-pre-wrap leading-relaxed font-sans">
                  {primaryDraft}
                </p>

                <div className="flex items-center justify-end gap-2 mt-3 pt-2 border-t border-emerald-400/30 dark:border-emerald-600/30">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(primaryDraft, 0)}
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-white/70 dark:bg-black/20 hover:bg-white dark:hover:bg-black/40 text-neutral-700 dark:text-neutral-200 transition-colors"
                  >
                    {copiedIndex === 0 ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedIndex === 0 ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onApplyDraft(primaryDraft, false);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-emerald-800 dark:bg-emerald-900 text-white font-medium hover:bg-emerald-900 dark:hover:bg-emerald-950 transition-colors shadow-xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Insert to Input</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onApplyDraft(primaryDraft, true);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Directly</span>
                  </button>
                </div>
              </div>

              {/* Variations */}
              {variations.length > 0 && (
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider block">
                    Alternative Variations
                  </span>
                  {variations.map((v, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all flex items-center justify-between gap-3"
                    >
                      <p className="text-xs text-neutral-800 dark:text-neutral-200 flex-1">{v}</p>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(v, i + 1)}
                          className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 transition-colors"
                          title="Copy variation"
                        >
                          {copiedIndex === i + 1 ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyDraft(v, false);
                            onClose();
                          }}
                          className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900 transition-colors flex items-center gap-1"
                        >
                          <span>Use</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
