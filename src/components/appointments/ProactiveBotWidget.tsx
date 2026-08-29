import React, { useState } from 'react';
import {
  Sun,
  UtensilsCrossed,
  Sparkles,
  Send,
  Calendar,
  Clock,
  MapPin,
  Users,
  Check,
  RefreshCw,
  BellRing,
  PhoneCall,
  CheckCircle2,
  ChevronRight,
  Coffee,
} from 'lucide-react';
import { Appointment, MorningRoutineBriefing, DinnerPlanOption } from '../../types';
import { getDailyBriefing, planDinnerWithFriends } from '../../services/aiService';

interface ProactiveBotWidgetProps {
  appointments: Appointment[];
  isGoogleConnected: boolean;
  onSendWhatsAppMessage: (text: string) => void;
  onAddAppointment: (apt: Appointment) => void;
}

export const ProactiveBotWidget: React.FC<ProactiveBotWidgetProps> = ({
  appointments,
  isGoogleConnected,
  onSendWhatsAppMessage,
  onAddAppointment,
}) => {
  const [activeTab, setActiveTab] = useState<'morning' | 'dinner'>('morning');
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState(false);
  const [briefing, setBriefing] = useState<MorningRoutineBriefing | null>(null);
  const [isPlanningDinner, setIsPlanningDinner] = useState(false);
  const [dinnerOptions, setDinnerOptions] = useState<DinnerPlanOption[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<string[]>([
    'Sarah Jenkins',
    'Mike Chen',
    'Elena Rostova',
  ]);
  const [targetDate, setTargetDate] = useState<string>('2026-08-30');
  const [cuisine, setCuisine] = useState<string>('Italian or Modern Asian');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dispatchedSuccess, setDispatchedSuccess] = useState<string | null>(null);

  const availableFriends = [
    'Sarah Jenkins',
    'Mike Chen',
    'Elena Rostova',
    'Priya Sharma',
    'Alex Rivera',
    'David Kim',
  ];

  const handleGenerateMorningBriefing = async () => {
    setIsGeneratingBriefing(true);
    setDispatchedSuccess(null);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const result = await getDailyBriefing(todayStr, appointments, 'JC');
      setBriefing(result);
    } catch (e) {
      console.error('Failed to get daily briefing:', e);
    } finally {
      setIsGeneratingBriefing(false);
    }
  };

  const handleGenerateDinnerPlans = async () => {
    setIsPlanningDinner(true);
    setDispatchedSuccess(null);
    try {
      const result = await planDinnerWithFriends(
        targetDate,
        selectedFriends,
        appointments,
        cuisine
      );
      setDinnerOptions(result.options || []);
    } catch (e) {
      console.error('Failed to plan dinner:', e);
    } finally {
      setIsPlanningDinner(false);
    }
  };

  const handleSendToWhatsApp = (text: string, label: string) => {
    onSendWhatsAppMessage(text);
    setDispatchedSuccess(`Dispatched ${label} to WhatsApp (+601137327302)!`);
    setTimeout(() => setDispatchedSuccess(null), 4000);
  };

  const handleBookDinnerToCalendar = (opt: DinnerPlanOption) => {
    const newApt: Appointment = {
      id: `apt-dinner-${Date.now()}`,
      title: `Dinner with Friends @ ${opt.restaurantName}`,
      description: `${opt.cuisine} • ${opt.vibes}`,
      date: opt.suggestedDate,
      time: opt.suggestedTime,
      durationMinutes: 90,
      location: opt.location,
      participants: [...opt.friendsInvited, 'Me'],
      category: 'social',
      status: 'confirmed',
      isGoogleSynced: isGoogleConnected,
      createdAt: new Date().toISOString(),
    };
    onAddAppointment(newApt);
    setDispatchedSuccess(`Scheduled "${newApt.title}" in Calendar!`);
    setTimeout(() => setDispatchedSuccess(null), 4000);
  };

  const toggleFriend = (name: string) => {
    setSelectedFriends((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    );
  };

  return (
    <div className="bg-white dark:bg-[#202c33] rounded-2xl border border-neutral-200 dark:border-neutral-700/80 shadow-xs overflow-hidden">
      {/* Top Banner / Bot Status */}
      <div className="px-5 py-4 bg-gradient-to-r from-emerald-800 via-teal-900 to-emerald-950 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
            <BellRing className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm leading-none">WhatsApp AI Proactive Engine</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                +601137327302
              </span>
            </div>
            <p className="text-xs text-emerald-200/80 mt-1">
              Automated morning routine agenda & social dinner coordinator with Google Calendar sync
            </p>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center bg-black/30 p-1 rounded-xl border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('morning')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'morning'
                ? 'bg-emerald-500 text-neutral-950 font-bold shadow-xs'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Morning Routine</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dinner')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
              activeTab === 'dinner'
                ? 'bg-emerald-500 text-neutral-950 font-bold shadow-xs'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Dinner Plans</span>
          </button>
        </div>
      </div>

      {dispatchedSuccess && (
        <div className="px-5 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {dispatchedSuccess}
          </span>
          <span className="text-[11px] opacity-75">WhatsApp Bot Connected</span>
        </div>
      )}

      {/* Content Area */}
      <div className="p-5">
        {activeTab === 'morning' ? (
          /* Morning Routine Briefing Tab */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-500" />
                  Daily Morning Routine & Agenda Briefing
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Sends scheduled at 8:00 AM: Today's calendar schedule, traffic alerts, and mindfulness cue
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerateMorningBriefing}
                disabled={isGeneratingBriefing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs transition-all shadow-xs"
              >
                {isGeneratingBriefing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{isGeneratingBriefing ? 'Generating Briefing...' : 'Generate Today’s Briefing'}</span>
              </button>
            </div>

            {briefing ? (
              <div className="bg-neutral-50 dark:bg-[#111b21] rounded-xl p-4 border border-neutral-200 dark:border-neutral-700/70 space-y-3">
                {/* Greeting & Weather */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800">
                  <div>
                    <h5 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
                      {briefing.greeting}
                    </h5>
                    <span className="text-xs text-neutral-600 dark:text-neutral-300">
                      {briefing.weatherSummary}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-neutral-400">
                    Google Calendar Synced 📅
                  </span>
                </div>

                {/* Agenda Items */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                    Today's Schedule ({briefing.agendaItems.length} events)
                  </span>
                  {briefing.agendaItems.length === 0 ? (
                    <div className="text-xs text-neutral-500 py-2">
                      No meetings scheduled for today. Great day for deep focus!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {briefing.agendaItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-white dark:bg-[#202c33] border border-neutral-200 dark:border-neutral-700 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-neutral-900 dark:text-neutral-100">
                              {item.title}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-mono text-[10px]">
                              {item.time}
                            </span>
                          </div>
                          {item.location && (
                            <div className="text-neutral-500 dark:text-neutral-400 flex items-center gap-1 text-[11px] truncate">
                              <MapPin className="w-3 h-3 text-rose-500 flex-shrink-0" />
                              <span className="truncate">{item.location}</span>
                            </div>
                          )}
                          {item.prepTip && (
                            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 italic">
                              💡 {item.prepTip}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Focus / Commute */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {briefing.travelAlert && (
                    <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
                      <span className="font-bold block">🚗 Commute Alert:</span>
                      {briefing.travelAlert}
                    </div>
                  )}
                  {briefing.mindfulFocusTip && (
                    <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 text-xs text-indigo-900 dark:text-indigo-200">
                      <span className="font-bold block">⚡ Mindful Habit:</span>
                      {briefing.mindfulFocusTip}
                    </div>
                  )}
                </div>

                {/* Dispatch Button */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() =>
                      handleSendToWhatsApp(briefing.formattedWhatsAppText, 'Morning Briefing')
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Morning Briefing to WhatsApp (+601137327302)</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-2">
                <Coffee className="w-8 h-8 text-neutral-400 mx-auto" />
                <h5 className="font-semibold text-xs text-neutral-700 dark:text-neutral-300">
                  Ready for your 8:00 AM Morning Schedule Briefing
                </h5>
                <p className="text-[11px] text-neutral-500 max-w-sm mx-auto">
                  Click "Generate Today's Briefing" above to assemble your real-time Google Calendar agenda, weather updates, and morning habit reminders!
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Dinner Plans Coordinator Tab */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Proactive Dinner Coordinator with Friends
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Finds open calendar slots, proposes restaurant picks, and drafts ready-to-send group invitations
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerateDinnerPlans}
                disabled={isPlanningDinner}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs transition-all shadow-xs"
              >
                {isPlanningDinner ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{isPlanningDinner ? 'Checking Slots...' : 'Propose Dinner Plans'}</span>
              </button>
            </div>

            {/* Config row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-xs">
              <div>
                <label className="font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Target Dinner Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#202c33] border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Cuisine & Vibe
                </label>
                <input
                  type="text"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  placeholder="e.g. Italian, Sushi, Tapas"
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#202c33] border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                  Invite Friends ({selectedFriends.length})
                </label>
                <div className="flex flex-wrap gap-1">
                  {availableFriends.slice(0, 4).map((name) => {
                    const isSelected = selectedFriends.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => toggleFriend(name)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-[#202c33] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700'
                        }`}
                      >
                        {name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Dinner Options Cards */}
            {dinnerOptions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dinnerOptions.map((opt, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-white dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700/80 shadow-xs flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                          {opt.restaurantName}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-mono text-[10px] font-semibold">
                          {opt.suggestedTime} • {opt.estimatedPrice}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-neutral-300">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {opt.cuisine}
                        </span>{' '}
                        — {opt.vibes}
                      </p>

                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-rose-500 flex-shrink-0" />
                        <span className="truncate">{opt.location}</span>
                      </div>

                      {/* Draft Invitation Message */}
                      <div className="p-2.5 rounded-lg bg-neutral-50 dark:bg-[#202c33] border border-neutral-200 dark:border-neutral-700 text-xs font-mono text-neutral-800 dark:text-neutral-200">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1 font-sans">
                          WhatsApp Invite Draft:
                        </span>
                        "{opt.draftInviteText}"
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800">
                      <button
                        type="button"
                        onClick={() => handleBookDinnerToCalendar(opt)}
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Add to Calendar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleSendToWhatsApp(
                            opt.draftInviteText,
                            `Dinner Invite to ${opt.restaurantName}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send WhatsApp Invite</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-2">
                <UtensilsCrossed className="w-8 h-8 text-neutral-400 mx-auto" />
                <h5 className="font-semibold text-xs text-neutral-700 dark:text-neutral-300">
                  Coordinate Weekend Dinner Plans with Friends
                </h5>
                <p className="text-[11px] text-neutral-500 max-w-sm mx-auto">
                  Click "Propose Dinner Plans" to find available calendar slots and craft instant WhatsApp group invitations!
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
