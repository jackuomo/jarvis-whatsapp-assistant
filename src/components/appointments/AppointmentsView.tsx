import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Plus,
  Trash2,
  Share2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Filter,
  X,
  Send,
  CalendarCheck,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Appointment, Chat } from '../../types';
import { extractAppointmentFromText } from '../../services/aiService';
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  fetchGoogleCalendarEvents,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  isGoogleCalendarConnected,
  getSavedGoogleUser,
  GoogleCalendarUser,
} from '../../services/googleCalendarService';
import { ProactiveBotWidget } from './ProactiveBotWidget';

interface AppointmentsViewProps {
  appointments: Appointment[];
  chats: Chat[];
  onAddAppointment: (apt: Appointment) => void;
  onDeleteAppointment: (id: string) => void;
  onShareToChat: (apt: Appointment, targetChatId: string) => void;
  onSendWhatsAppMessage?: (text: string) => void;
  onClose?: () => void;
}

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  appointments,
  chats,
  onAddAppointment,
  onDeleteAppointment,
  onShareToChat,
  onSendWhatsAppMessage,
  onClose,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddingManually, setIsAddingManually] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isParsingAi, setIsParsingAi] = useState(false);
  const [shareModalApt, setShareModalApt] = useState<Appointment | null>(null);
  const [selectedTargetChatId, setSelectedTargetChatId] = useState<string>(chats[0]?.id || '');

  // Google Calendar Integration State
  const [isGCalConnected, setIsGCalConnected] = useState<boolean>(false);
  const [gcalUser, setGcalUser] = useState<GoogleCalendarUser | null>(null);
  const [isSyncingGCal, setIsSyncingGCal] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  // Form state for manual creation
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    time: '14:00',
    durationMinutes: 60,
    location: '',
    participants: '',
    category: 'social' as Appointment['category'],
    syncToGoogle: true,
  });

  useEffect(() => {
    const connected = isGoogleCalendarConnected();
    setIsGCalConnected(connected);
    if (connected) {
      setGcalUser(getSavedGoogleUser());
    }
  }, []);

  const handleConnectGoogle = async () => {
    setIsSyncingGCal(true);
    setSyncFeedback(null);
    try {
      const res = await connectGoogleCalendar();
      if (res.success) {
        setIsGCalConnected(true);
        setGcalUser(res.user || null);
        setSyncFeedback('Google Calendar connected successfully!');
        // Trigger auto fetch
        await handlePullGoogleEvents();
      } else {
        setSyncFeedback(res.error || 'Could not connect to Google Calendar.');
      }
    } catch (e: any) {
      setSyncFeedback('Google Calendar authentication failed.');
    } finally {
      setIsSyncingGCal(false);
      setTimeout(() => setSyncFeedback(null), 5000);
    }
  };

  const handleDisconnectGoogle = () => {
    disconnectGoogleCalendar();
    setIsGCalConnected(false);
    setGcalUser(null);
    setSyncFeedback('Disconnected from Google Calendar.');
    setTimeout(() => setSyncFeedback(null), 4000);
  };

  const handlePullGoogleEvents = async () => {
    setIsSyncingGCal(true);
    try {
      const gEvents = await fetchGoogleCalendarEvents();
      let importedCount = 0;
      for (const gEvent of gEvents) {
        const alreadyExists = appointments.some(
          (a) => a.googleEventId === gEvent.googleEventId || a.title === gEvent.title && a.date === gEvent.date
        );
        if (!alreadyExists) {
          onAddAppointment(gEvent);
          importedCount++;
        }
      }
      setSyncFeedback(
        importedCount > 0
          ? `Synced ${importedCount} event(s) from your Google Calendar!`
          : 'Calendar is already up to date.'
      );
    } catch (e) {
      console.error('Error fetching Google events:', e);
      setSyncFeedback('Failed to pull events from Google.');
    } finally {
      setIsSyncingGCal(false);
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const handlePushToGoogle = async (apt: Appointment) => {
    if (!isGCalConnected) {
      handleConnectGoogle();
      return;
    }

    try {
      setSyncFeedback(`Syncing "${apt.title}" to Google Calendar...`);
      const res = await createGoogleCalendarEvent(apt);
      if (res.success) {
        apt.isGoogleSynced = true;
        apt.googleEventId = res.googleEventId;
        apt.googleHtmlLink = res.htmlLink;
        setSyncFeedback(`Added "${apt.title}" to your primary Google Calendar!`);
      } else {
        setSyncFeedback(res.error || 'Failed to sync to Google Calendar.');
      }
    } catch (e) {
      console.error('Push to Google error:', e);
      setSyncFeedback('Google Calendar push error.');
    } finally {
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const categories = [
    { id: 'all', label: 'All Events' },
    { id: 'social', label: 'Social & Hangouts ☕' },
    { id: 'work', label: 'Work & Meetings 💼' },
    { id: 'health', label: 'Health & Medical 🩺' },
    { id: 'travel', label: 'Travel & Trips 🏕️' },
    { id: 'personal', label: 'Personal 🌟' },
  ];

  const filteredAppointments = appointments
    .filter((a) => (selectedCategory === 'all' ? true : a.category === selectedCategory))
    .sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time || '00:00'}`).getTime();
      const dateB = new Date(`${b.date}T${b.time || '00:00'}`).getTime();
      return dateA - dateB;
    });

  // Check for time conflicts
  const getConflictWarning = (apt: Appointment) => {
    const aptStart = new Date(`${apt.date}T${apt.time || '00:00'}`).getTime();
    const aptEnd = aptStart + (apt.durationMinutes || 60) * 60 * 1000;

    const conflicts = appointments.filter((other) => {
      if (other.id === apt.id) return false;
      const otherStart = new Date(`${other.date}T${other.time || '00:00'}`).getTime();
      const otherEnd = otherStart + (other.durationMinutes || 60) * 60 * 1000;
      return aptStart < otherEnd && aptEnd > otherStart;
    });

    if (conflicts.length > 0) {
      return `Overlaps with "${conflicts[0].title}"`;
    }
    return null;
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      title: formData.title.trim(),
      description: formData.description.trim(),
      date: formData.date,
      time: formData.time,
      durationMinutes: formData.durationMinutes,
      location: formData.location.trim() || undefined,
      participants: formData.participants
        ? formData.participants.split(',').map((p) => p.trim()).filter(Boolean)
        : ['Me'],
      category: formData.category,
      status: 'confirmed',
      reminderMinutesBefore: 30,
      createdAt: new Date().toISOString(),
      isGoogleSynced: isGCalConnected && formData.syncToGoogle,
    };

    onAddAppointment(newApt);

    if (isGCalConnected && formData.syncToGoogle) {
      await createGoogleCalendarEvent(newApt);
    }

    setIsAddingManually(false);
    setFormData({
      title: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      time: '14:00',
      durationMinutes: 60,
      location: '',
      participants: '',
      category: 'social',
      syncToGoogle: true,
    });
  };

  const handleAiSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;

    setIsParsingAi(true);
    try {
      const extracted = await extractAppointmentFromText(aiPrompt);
      if (extracted && extracted.title) {
        const newApt: Appointment = {
          id: `apt-${Date.now()}`,
          title: extracted.title,
          description: extracted.description || `Created via AI from: "${aiPrompt}"`,
          date: extracted.date || new Date().toISOString().split('T')[0],
          time: extracted.time || '10:00',
          durationMinutes: extracted.durationMinutes || 60,
          location: extracted.location,
          participants: extracted.participants || ['Me'],
          category: extracted.category || 'social',
          status: 'confirmed',
          reminderMinutesBefore: 30,
          createdAt: new Date().toISOString(),
          isGoogleSynced: isGCalConnected,
        };
        onAddAppointment(newApt);

        if (isGCalConnected) {
          await createGoogleCalendarEvent(newApt);
        }

        setAiPrompt('');
        setSyncFeedback(`✨ Scheduled "${newApt.title}" and synced to Google Calendar!`);
        setTimeout(() => setSyncFeedback(null), 4000);
      }
    } catch (error) {
      console.error('Error parsing AI schedule:', error);
    } finally {
      setIsParsingAi(false);
    }
  };

  const handleExecuteShare = () => {
    if (!shareModalApt || !selectedTargetChatId) return;
    onShareToChat(shareModalApt, selectedTargetChatId);
    setShareModalApt(null);
  };

  const handleDispatchWhatsAppText = (text: string) => {
    if (onSendWhatsAppMessage) {
      onSendWhatsAppMessage(text);
    } else {
      // Find the bot chat or first chat
      const botChat = chats.find((c) => c.type === 'bot') || chats[0];
      if (botChat) {
        onShareToChat(
          {
            id: `temp-${Date.now()}`,
            title: 'WhatsApp Assistant Dispatch',
            date: new Date().toISOString().split('T')[0],
            time: '08:00',
            durationMinutes: 30,
            participants: ['Me'],
            category: 'personal',
            status: 'confirmed',
            description: text,
            createdAt: new Date().toISOString(),
          },
          botChat.id
        );
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f0f2f5] dark:bg-[#111b21] overflow-y-auto">
      {/* Top Header Bar */}
      <div className="p-4 bg-white dark:bg-[#202c33] border-b border-neutral-200 dark:border-neutral-700/80 flex items-center justify-between shadow-xs sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-xs">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <span>Appointment & Google Calendar Manager</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-300/40">
                +601137327302
              </span>
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Bi-directional Google Calendar sync, automated morning briefings & dinner coordinator
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddingManually(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white transition-all shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Appointment</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-6 max-w-5xl mx-auto w-full space-y-6 flex-1">
        {/* Google Calendar Connection Card */}
        <div className="bg-white dark:bg-[#202c33] rounded-2xl border border-neutral-200 dark:border-neutral-700/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 flex-shrink-0">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Google Calendar OAuth 2.0
                </h3>
                {isGCalConnected ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Connected ({gcalUser?.email || 'jackuomo.cn@gmail.com'})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    Ready to Connect
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Authorized for Project <code className="font-mono text-[11px]">gen-lang-client-0670218036</code> (JC's Apps)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isGCalConnected ? (
              <>
                <button
                  type="button"
                  onClick={handlePullGoogleEvents}
                  disabled={isSyncingGCal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 transition-colors shadow-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGCal ? 'animate-spin' : ''}`} />
                  <span>{isSyncingGCal ? 'Syncing...' : 'Sync Calendar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDisconnectGoogle}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-neutral-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={isSyncingGCal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 active:scale-95 text-white transition-all shadow-xs"
              >
                <CalendarIcon className="w-4 h-4" />
                <span>{isSyncingGCal ? 'Connecting...' : 'Connect Google Calendar'}</span>
              </button>
            )}
          </div>
        </div>

        {syncFeedback && (
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-xs font-medium flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-500" />
              {syncFeedback}
            </span>
          </div>
        )}

        {/* Proactive Morning Routine & Dinner Planning Engine */}
        <ProactiveBotWidget
          appointments={appointments}
          isGoogleConnected={isGCalConnected}
          onSendWhatsAppMessage={handleDispatchWhatsAppText}
          onAddAppointment={onAddAppointment}
        />

        {/* Gemini Quick Schedule Box */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white shadow-md border border-emerald-700/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Natural Language Calendar Scheduler
              </span>
            </div>
            <span className="text-[11px] text-emerald-300/80 font-mono">
              Auto-syncs to Google Calendar 📅
            </span>
          </div>
          <form onSubmit={handleAiSchedule} className="flex gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. 'Coffee with Sarah at Blue Bottle this Sunday at 3:30pm' or 'Dentist cleaning next Tuesday 2pm'"
              className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 dark:bg-black/30 border border-white/20 text-white placeholder-emerald-200/60 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-400 backdrop-blur-xs"
            />
            <button
              type="submit"
              disabled={isParsingAi || !aiPrompt.trim()}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-neutral-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs flex-shrink-0"
            >
              {isParsingAi ? (
                <span>Scheduling...</span>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Schedule</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((c) => {
            const isSelected = selectedCategory === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-[#202c33] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Appointments Grid */}
        {filteredAppointments.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-[#202c33] rounded-2xl border border-neutral-200 dark:border-neutral-700/80 p-8">
            <CalendarIcon className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-3" />
            <h3 className="font-semibold text-sm text-neutral-800 dark:text-neutral-200">No appointments found</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
              Use Gemini AI scheduling above, connect Google Calendar, or extract appointments directly from your WhatsApp conversations!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAppointments.map((apt) => {
              const conflict = getConflictWarning(apt);
              return (
                <div
                  key={apt.id}
                  className="bg-white dark:bg-[#202c33] rounded-2xl border border-neutral-200 dark:border-neutral-700/80 p-4 shadow-xs hover:border-emerald-500/50 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    {/* Category & Status */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 capitalize">
                          {apt.category}
                        </span>
                        {apt.isGoogleSynced && (
                          <span
                            title="Synced with Google Calendar"
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-800"
                          >
                            <CalendarCheck className="w-3 h-3 text-blue-500" />
                            <span>Google Calendar</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {conflict && (
                          <span
                            title={conflict}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800"
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                            <span>Conflict</span>
                          </span>
                        )}
                        <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-mono">
                          {apt.durationMinutes}m
                        </span>
                      </div>
                    </div>

                    {/* Title */}
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 leading-snug">
                        {apt.title}
                      </h4>
                      {apt.description && (
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2">
                          {apt.description}
                        </p>
                      )}
                    </div>

                    {/* Meta info */}
                    <div className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300 pt-1">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">{apt.date}</span>
                        <span className="text-neutral-400">•</span>
                        <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <span>{apt.time}</span>
                      </div>

                      {apt.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                          <span className="truncate">{apt.location}</span>
                        </div>
                      )}

                      {apt.participants && apt.participants.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                          <span className="truncate">{apt.participants.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions row */}
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-neutral-100 dark:border-neutral-700/80">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShareModalApt(apt)}
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share in Chat</span>
                      </button>

                      {!apt.isGoogleSynced && (
                        <button
                          type="button"
                          onClick={() => handlePushToGoogle(apt)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                          title="Sync to Google Calendar"
                        >
                          <CalendarCheck className="w-3.5 h-3.5" />
                          <span>Google Sync</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (apt.googleEventId) {
                          deleteGoogleCalendarEvent(apt.googleEventId);
                        }
                        onDeleteAppointment(apt.id);
                      }}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      title="Remove appointment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Add Appointment Modal */}
      {isAddingManually && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#1f2c34] w-full max-w-lg rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
            <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Create New Appointment</h3>
              <button
                type="button"
                onClick={() => setIsAddingManually(false)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Dinner with Sarah & Mike"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Description / Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Add details, packing list, or agenda"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Time (HH:mm) *
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) || 60 })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                  >
                    <option value="social">Social & Hangout</option>
                    <option value="work">Work & Meeting</option>
                    <option value="health">Health & Medical</option>
                    <option value="travel">Travel & Trip</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Location / Meeting Link
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Mint Plaza Cafe or Google Meet"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Participants (comma separated)
                </label>
                <input
                  type="text"
                  value={formData.participants}
                  onChange={(e) => setFormData({ ...formData, participants: e.target.value })}
                  placeholder="e.g. Sarah Jenkins, Mike Chen"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
                />
              </div>

              {isGCalConnected && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200">
                  <input
                    type="checkbox"
                    id="syncGoogleCheckbox"
                    checked={formData.syncToGoogle}
                    onChange={(e) => setFormData({ ...formData, syncToGoogle: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="syncGoogleCheckbox" className="font-semibold cursor-pointer">
                    Sync directly to Google Calendar ({gcalUser?.email || 'jackuomo.cn@gmail.com'})
                  </label>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingManually(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  Save Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share to Chat Picker Modal */}
      {shareModalApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#1f2c34] w-full max-w-md rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
            <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Send Event Card to WhatsApp Chat</h3>
              <button
                type="button"
                onClick={() => setShareModalApt(null)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <span className="text-xs text-neutral-500 block mb-1">Sending Invitation for:</span>
                <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#111b21] text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  {shareModalApt.title} ({shareModalApt.date} at {shareModalApt.time})
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 block mb-2">
                  Select Chat Destination
                </label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {chats.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setSelectedTargetChatId(c.id)}
                      className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all border ${
                        selectedTargetChatId === c.id
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                          : 'border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <img
                        src={c.avatar}
                        alt={c.name}
                        className="w-8 h-8 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="text-xs font-medium truncate flex-1">{c.name}</span>
                      {selectedTargetChatId === c.id && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShareModalApt(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-600 dark:text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteShare}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Event Card</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
