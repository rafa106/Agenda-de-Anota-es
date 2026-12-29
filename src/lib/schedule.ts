import type {
  CalendarEvent,
  Habit,
  HabitLog,
  Medication,
  MedicationLog,
  TaskItem,
} from '../types/routine';

export function getLocalDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTimeStr(date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateStr(dt);
}

export function formatDatePtBr(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export function formatCurrencyBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function isMedicationScheduledForDate(med: Medication, dateStr: string): boolean {
  if (!med.active) return false;
  if (med.startDate && dateStr < med.startDate) return false;
  if (med.endDate && med.endDate.length === 10 && dateStr > med.endDate) return false;

  const [y, m, d] = dateStr.split('-').map(Number);
  const targetDay = new Date(y, m - 1, d).getDay();

  if (med.frequencyType === 'weekdays') {
    return (med.weekDays || []).includes(targetDay);
  }
  if (med.frequencyType === 'specific_dates') {
    return (med.specificDates || []).includes(dateStr);
  }
  return true;
}

export function getMedicationTimesForDate(med: Medication, dateStr: string): string[] {
  if (!isMedicationScheduledForDate(med, dateStr)) return [];

  if (med.frequencyType === 'interval' && med.intervalHours && med.intervalHours >= 1) {
    const first = med.scheduleTimes[0] || '08:00';
    const [fh, fm] = first.split(':').map(Number);
    const startMin = fh * 60 + fm;
    const stepMin = Math.round(med.intervalHours * 60);
    const times: string[] = [];
    for (let cur = startMin; cur < 1440 && times.length < 8; cur += stepMin) {
      const hh = String(Math.floor(cur / 60)).padStart(2, '0');
      const mm = String(cur % 60).padStart(2, '0');
      times.push(`${hh}:${mm}`);
    }
    return times.sort();
  }

  return [...new Set(med.scheduleTimes || [])].filter((t) => /^\d{2}:\d{2}$/.test(t)).sort();
}

export function eventOccursOnDate(ev: CalendarEvent, dateStr: string): boolean {
  if (ev.date === dateStr) return true;
  if (dateStr < ev.date) return false;
  if (ev.recurrence === 'daily') return true;

  const [sy, sm, sd] = ev.date.split('-').map(Number);
  const [ty, tm, td] = dateStr.split('-').map(Number);
  const startDt = new Date(sy, sm - 1, sd);
  const targetDt = new Date(ty, tm - 1, td);

  if (ev.recurrence === 'weekly') {
    return startDt.getDay() === targetDt.getDay();
  }
  if (ev.recurrence === 'monthly') {
    return sd === td;
  }
  return false;
}

export function computeHabitStreak(habit: Habit, logs: HabitLog[], todayStr: string): number {
  const completedSet = new Set(
    logs.filter((l) => l.habitId === habit.id && l.completed).map((l) => l.date),
  );
  let streak = 0;
  let cursor = completedSet.has(todayStr) ? todayStr : addDaysToDateStr(todayStr, -1);
  while (completedSet.has(cursor) && streak < 365) {
    streak += 1;
    cursor = addDaysToDateStr(cursor, -1);
  }
  return streak;
}

export interface TimelineEntry {
  id: string;
  time: string;
  type: 'medication' | 'event' | 'task';
  title: string;
  subtitle: string;
  status?: 'taken' | 'snoozed' | 'missed' | 'pending' | 'completed';
  medication?: Medication;
  event?: CalendarEvent;
  task?: TaskItem;
}

export function buildDailyTimeline(
  dateStr: string,
  medications: Medication[],
  medLogs: MedicationLog[],
  events: CalendarEvent[],
  tasks: TaskItem[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];

  for (const med of medications) {
    const times = getMedicationTimesForDate(med, dateStr);
    for (const time of times) {
      const log = medLogs.find(
        (l) => l.medicationId === med.id && l.scheduledDate === dateStr && l.scheduledTime === time,
      );
      entries.push({
        id: `med-${med.id}-${time}`,
        time,
        type: 'medication',
        title: med.name,
        subtitle: `Dosagem cadastrada: ${med.dosage}${med.presentation ? ` · ${med.presentation}` : ''}`,
        status: log ? log.status : 'pending',
        medication: med,
      });
    }
  }

  for (const ev of events) {
    if (eventOccursOnDate(ev, dateStr)) {
      entries.push({
        id: `ev-${ev.id}`,
        time: ev.startTime,
        type: 'event',
        title: ev.title,
        subtitle: `${ev.startTime}–${ev.endTime}${ev.location ? ` · ${ev.location}` : ''}`,
        event: ev,
      });
    }
  }

  for (const task of tasks) {
    if (task.dueDate === dateStr && task.dueTime) {
      entries.push({
        id: `task-${task.id}`,
        time: task.dueTime,
        type: 'task',
        title: task.title,
        subtitle: task.status === 'concluida' ? 'Tarefa concluída' : 'Tarefa do dia',
        status: task.status === 'concluida' ? 'completed' : 'pending',
        task,
      });
    }
  }

  return entries.sort((a, b) => a.time.localeCompare(b.time));
}

export function sanitizeUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return '';
  }
  return '';
}
