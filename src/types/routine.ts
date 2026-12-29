export type ThemeMode = 'light' | 'dark';
export type AlarmSoundId = 'sereno' | 'brisa' | 'pulso' | 'acorde';
export type PlanType = 'free' | 'premium';
export type BillingCycle = 'monthly' | 'annual' | 'none';

export type CategoryType =
  | 'pessoal'
  | 'trabalho'
  | 'familia'
  | 'saude'
  | 'estudos'
  | 'financeiro'
  | 'outros';

export type PriorityType = 'baixa' | 'media' | 'alta';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly';
export type TaskStatus = 'pendente' | 'em_andamento' | 'concluida' | 'atrasada';
export type MedicationFrequencyType =
  | 'once'
  | 'twice'
  | 'three_times'
  | 'four_times'
  | 'interval'
  | 'weekdays'
  | 'specific_dates'
  | 'custom';

export type MedicationColor = 'teal' | 'sky' | 'indigo' | 'amber' | 'rose' | 'slate';
export type MedicationLogStatus = 'taken' | 'snoozed' | 'missed';
export type HabitGoalType = 'daily' | 'weekly';
export type FinanceType = 'receita' | 'despesa';
export type FinanceStatus = 'pendente' | 'pago' | 'recebido';
export type NoteCategory =
  | 'compras'
  | 'compromissos'
  | 'pessoal'
  | 'ideias'
  | 'recados'
  | 'lista';

export type AppSection =
  | 'dashboard'
  | 'medications'
  | 'history'
  | 'agenda'
  | 'tasks'
  | 'habits'
  | 'hydration'
  | 'finance'
  | 'notes'
  | 'calendar'
  | 'assistant'
  | 'plans'
  | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  theme: ThemeMode;
  soundEnabled: boolean;
  alarmSound: AlarmSoundId;
  alarmVolume: number;
  repeatAlarmEnabled: boolean;
  repeatAlarmMinutes: number;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  lockScreenPrivacy: boolean;
  waterGoalMl: number;
  waterCupMl: number;
  waterReminderEnabled: boolean;
  waterReminderIntervalMin: number;
  plan: PlanType;
  billingCycle: BillingCycle;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Medication {
  id: string;
  ownerId: string;
  name: string;
  presentation?: string;
  dosage: string;
  frequencyType: MedicationFrequencyType;
  scheduleTimes: string[];
  intervalHours?: number;
  weekDays?: number[];
  specificDates?: string[];
  startDate: string;
  endDate?: string;
  notes?: string;
  professionalName?: string;
  color: MedicationColor;
  imageUrl?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MedicationLog {
  id: string;
  ownerId: string;
  medicationId: string;
  medicationName: string;
  dosage?: string;
  scheduledDate: string;
  scheduledTime: string;
  status: MedicationLogStatus;
  confirmedAt?: string;
  snoozeUntil?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalendarEvent {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  location?: string;
  category: CategoryType;
  priority: PriorityType;
  reminderMinutes: number;
  recurrence: RecurrenceType;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  dueDate: string;
  dueTime?: string;
  priority: PriorityType;
  category: CategoryType;
  status: TaskStatus;
  recurring: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Habit {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  goalType: HabitGoalType;
  targetPerPeriod: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitLog {
  id: string;
  ownerId: string;
  habitId: string;
  date: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WaterLog {
  id: string;
  ownerId: string;
  date: string;
  time: string;
  amountMl: number;
  createdAt?: unknown;
}

export interface FinanceEntry {
  id: string;
  ownerId: string;
  type: FinanceType;
  title: string;
  amount: number;
  date: string;
  dueDate?: string;
  status: FinanceStatus;
  category: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NoteItem {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActiveAlarm {
  key: string;
  medication: Medication;
  scheduledDate: string;
  scheduledTime: string;
  existingLogId?: string;
  isTest?: boolean;
}

export const LIMITS = {
  displayName: 100,
  medName: 120,
  medPresentation: 120,
  medDosage: 80,
  medNotes: 500,
  medProfessional: 120,
  eventTitle: 140,
  eventDescription: 600,
  eventLocation: 160,
  taskTitle: 140,
  taskDescription: 600,
  habitTitle: 100,
  habitDescription: 300,
  financeTitle: 120,
  financeCategory: 60,
  financeNotes: 400,
  noteTitle: 140,
  noteContent: 4000,
  url: 500,
} as const;

export const CATEGORY_LABELS: Record<CategoryType, string> = {
  pessoal: 'Pessoal',
  trabalho: 'Trabalho',
  familia: 'Família',
  saude: 'Saúde',
  estudos: 'Estudos',
  financeiro: 'Financeiro',
  outros: 'Outros',
};

export const CATEGORY_COLORS: Record<CategoryType, { text: string; dot: string }> = {
  pessoal: { text: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-600 dark:bg-teal-400' },
  trabalho: { text: 'text-sky-700 dark:text-sky-300', dot: 'bg-sky-600 dark:bg-sky-400' },
  familia: { text: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-600 dark:bg-indigo-400' },
  saude: { text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-600 dark:bg-emerald-400' },
  estudos: { text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-600 dark:bg-amber-400' },
  financeiro: { text: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-600 dark:bg-rose-400' },
  outros: { text: 'text-slate-600 dark:text-slate-300', dot: 'bg-slate-500 dark:bg-slate-400' },
};

export const PRIORITY_LABELS: Record<PriorityType, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  atrasada: 'Atrasada',
};

export const FREQUENCY_LABELS: Record<MedicationFrequencyType, string> = {
  once: 'Uma vez ao dia',
  twice: 'Duas vezes ao dia',
  three_times: 'Três vezes ao dia',
  four_times: 'Quatro vezes ao dia',
  interval: 'A cada intervalo personalizado',
  weekdays: 'Dias específicos da semana',
  specific_dates: 'Datas específicas',
  custom: 'Horários personalizados',
};

export const MED_COLORS: Record<MedicationColor, { label: string; bg: string; dot: string }> = {
  teal: { label: 'Verde-água', bg: 'bg-teal-50 dark:bg-teal-950/40', dot: 'bg-teal-600' },
  sky: { label: 'Azul suave', bg: 'bg-sky-50 dark:bg-sky-950/40', dot: 'bg-sky-600' },
  indigo: { label: 'Índigo', bg: 'bg-indigo-50 dark:bg-indigo-950/40', dot: 'bg-indigo-600' },
  amber: { label: 'Âmbar', bg: 'bg-amber-50 dark:bg-amber-950/40', dot: 'bg-amber-600' },
  rose: { label: 'Rosa suave', bg: 'bg-rose-50 dark:bg-rose-950/40', dot: 'bg-rose-600' },
  slate: { label: 'Grafite', bg: 'bg-slate-100 dark:bg-slate-800/50', dot: 'bg-slate-600' },
};

export const NOTE_CATEGORY_LABELS: Record<NoteCategory, string> = {
  compras: 'Lista de compras',
  compromissos: 'Compromissos',
  pessoal: 'Anotação pessoal',
  ideias: 'Ideias',
  recados: 'Recados',
  lista: 'Lista personalizada',
};

export const ALARM_SOUND_LABELS: Record<AlarmSoundId, { label: string; desc: string }> = {
  sereno: { label: 'Sino Sereno', desc: 'Toque suave e claro em tom acolhedor' },
  brisa: { label: 'Brisa Matinal', desc: 'Sequência harmônica ascendente e tranquila' },
  pulso: { label: 'Pulso Suave', desc: 'Dois pulsos curtos de fácil percepção' },
  acorde: { label: 'Acorde Calmo', desc: 'Acorde cálido com repetição discreta' },
};

export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const FREE_PLAN_LIMITS = {
  maxMedications: 3,
  maxRecurringTasks: 5,
};
