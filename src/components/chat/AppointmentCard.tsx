import React from 'react';
import { Calendar, Clock, MapPin, Users, CheckCircle2, AlertCircle, CalendarPlus, Share2 } from 'lucide-react';
import { Appointment } from '../../types';

interface AppointmentCardProps {
  appointment: Appointment;
  isSent?: boolean;
  onAddToAgenda?: (apt: Appointment) => void;
  onViewInAgenda?: (apt: Appointment) => void;
  isSaved?: boolean;
}

export const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  isSent = false,
  onAddToAgenda,
  onViewInAgenda,
  isSaved = false,
}) => {
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'work':
        return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'social':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'health':
        return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case 'travel':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      default:
        return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className={`rounded-xl border transition-all overflow-hidden my-1 ${
        isSent
          ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-neutral-900 dark:text-neutral-100'
          : 'bg-white/95 dark:bg-neutral-850 border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-sm'
      }`}
    >
      {/* Header bar */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-emerald-100" />
          <span className="text-xs font-semibold uppercase tracking-wider">WhatsApp Event Invitation</span>
        </div>
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded-full capitalize bg-white/20 text-white backdrop-blur-sm`}
        >
          {appointment.category || 'General'}
        </span>
      </div>

      {/* Main content */}
      <div className="p-3.5 space-y-2.5">
        <div>
          <h4 className="font-bold text-sm tracking-tight text-neutral-900 dark:text-white flex items-center gap-1.5">
            {appointment.title}
          </h4>
          {appointment.description && (
            <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5 line-clamp-2">
              {appointment.description}
            </p>
          )}
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-1 gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-800/60 p-2.5 rounded-lg border border-neutral-200/60 dark:border-neutral-700/50">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="font-medium text-neutral-900 dark:text-neutral-100">{formatDate(appointment.date)}</span>
          </div>

          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>
              {appointment.time} ({appointment.durationMinutes} mins)
            </span>
          </div>

          {appointment.location && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
              <span className="truncate">{appointment.location}</span>
            </div>
          )}

          {appointment.participants && appointment.participants.length > 0 && (
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
              <span className="truncate">{appointment.participants.join(', ')}</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-1 flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{appointment.status === 'confirmed' ? 'Confirmed' : 'Proposal'}</span>
          </div>

          {isSaved ? (
            <button
              type="button"
              onClick={() => onViewInAgenda?.(appointment)}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              In Calendar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAddToAgenda?.(appointment)}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white transition-all shadow-xs"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Add to Agenda
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
