import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckSquare,
  Clock,
  Droplets,
  Pill,
  Plus,
} from 'lucide-react';
import {
  buildDailyTimeline,
  eventOccursOnDate,
  getLocalDateStr,
  getLocalTimeStr,
} from '../../lib/schedule';
import type {
  ActiveAlarm,
  AppSection,
  CalendarEvent,
  Habit,
  HabitLog,
  Medication,
  MedicationLog,
  TaskItem,
  UserProfile,
  WaterLog,
} from '../../types/routine';

interface DashboardViewProps {
  profile: UserProfile | null;
  medications: Medication[];
  medicationLogs: MedicationLog[];
  events: CalendarEvent[];
  tasks: TaskItem[];
  habits: Habit[];
  habitLogs: HabitLog[];
  waterLogs: WaterLog[];
  onNavigate: (section: AppSection) => void;
  onTriggerAlarm: (alarm: ActiveAlarm) => void;
  onToggleHabit: (habitId: string, date: string) => Promise<void>;
  onAddWater: (amountMl: number) => Promise<void>;
  onSeedStarter: () => Promise<void>;
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  medications,
  medicationLogs,
  events,
  tasks,
  habits,
  habitLogs,
  waterLogs,
  onNavigate,
  onTriggerAlarm,
  onToggleHabit,
  onAddWater,
  onSeedStarter,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayStr = getLocalDateStr(now);
  const currentTimeStr = getLocalTimeStr(now);
  const firstName = (profile?.displayName || 'você').split(' ')[0];

  const dateFormatted = useMemo(
    () =>
      now.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [now.toDateString()],
  );

  const timeline = useMemo(
    () => buildDailyTimeline(todayStr, medications, medicationLogs, events, tasks),
    [todayStr, medications, medicationLogs, events, tasks],
  );

  const todayEvents = useMemo(
    () =>
      events
        .filter((e) => eventOccursOnDate(e, todayStr))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [events, todayStr],
  );

  const nextEvent = useMemo(
    () => todayEvents.find((e) => e.startTime >= currentTimeStr) || todayEvents[0] || null,
    [todayEvents, currentTimeStr],
  );

  const nextMedEntry = useMemo(() => {
    const medEntries = timeline.filter((t) => t.type === 'medication' && t.status !== 'taken' && t.status !== 'missed');
    return medEntries.find((m) => m.time >= currentTimeStr) || medEntries[0] || null;
  }, [timeline, currentTimeStr]);

  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'concluida'),
    [tasks],
  );

  const waterTodayMl = useMemo(
    () => waterLogs.filter((w) => w.date === todayStr).reduce((sum, w) => sum + w.amountMl, 0),
    [waterLogs, todayStr],
  );
  const waterGoal = profile?.waterGoalMl || 2000;
  const waterPercent = Math.min(100, Math.round((waterTodayMl / waterGoal) * 100));

  const isRoutineEmpty =
    medications.length === 0 && events.length === 0 && tasks.length === 0 && habits.length === 0;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedStarter();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8 animate-soft-enter">
      {/* Greeting & Live Clock Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8E5] dark:border-[#233330]">
        <div>
          <p className="text-sm text-[#526460] dark:text-[#93ABA6] capitalize">
            {dateFormatted}
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight text-[#14211E] dark:text-[#ECF2F0] [text-wrap:balance]">
            {getGreeting(now.getHours())}, {firstName}
          </h2>
          <p className="mt-1.5 text-sm text-[#526460] dark:text-[#93ABA6]">
            Sua vida organizada, todos os dias.
          </p>
        </div>

        <div className="flex items-baseline gap-2 md:text-right">
          <span className="font-mono-tabular text-3xl sm:text-4xl font-medium text-[#14211E] dark:text-[#ECF2F0]">
            {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
          <span className="text-xs text-[#526460] dark:text-[#93ABA6]">horário local</span>
        </div>
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('medications')}
          className="text-left bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 hover:border-[#0F766E] transition-colors"
        >
          <div className="flex items-center justify-between text-[#526460] dark:text-[#93ABA6]">
            <span className="text-xs font-medium">Próxima medicação</span>
            <Pill className="h-4 w-4 text-[#0F766E] dark:text-teal-300" />
          </div>
          <p className="mt-3 text-xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            {nextMedEntry ? nextMedEntry.time : '—'}
          </p>
          <p className="mt-1 text-xs text-[#526460] dark:text-[#93ABA6] truncate">
            {nextMedEntry ? nextMedEntry.title : 'Nenhuma pendente hoje'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('agenda')}
          className="text-left bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 hover:border-[#0F766E] transition-colors"
        >
          <div className="flex items-center justify-between text-[#526460] dark:text-[#93ABA6]">
            <span className="text-xs font-medium">Compromissos hoje</span>
            <CalendarDays className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="mt-3 text-2xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            {todayEvents.length}
          </p>
          <p className="mt-1 text-xs text-[#526460] dark:text-[#93ABA6] truncate">
            {nextEvent ? `Próximo: ${nextEvent.startTime} ${nextEvent.title}` : 'Dia livre'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="text-left bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 hover:border-[#0F766E] transition-colors"
        >
          <div className="flex items-center justify-between text-[#526460] dark:text-[#93ABA6]">
            <span className="text-xs font-medium">Tarefas pendentes</span>
            <CheckSquare className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-3 text-2xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            {pendingTasks.length}
          </p>
          <p className="mt-1 text-xs text-[#526460] dark:text-[#93ABA6] truncate">
            {tasks.length === 0 ? 'Sem tarefas cadastradas' : `${tasks.length - pendingTasks.length} concluída(s)`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('hydration')}
          className="text-left bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 hover:border-[#0F766E] transition-colors"
        >
          <div className="flex items-center justify-between text-[#526460] dark:text-[#93ABA6]">
            <span className="text-xs font-medium">Água hoje</span>
            <Droplets className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-3 text-xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            {waterTodayMl} ml
          </p>
          <p className="mt-1 text-xs text-[#526460] dark:text-[#93ABA6] tabular-nums">
            {waterPercent}% da sua meta ({waterGoal} ml)
          </p>
        </button>
      </section>

      {/* Optional Empty Routine Onboarding */}
      {isRoutineEmpty && (
        <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="text-lg font-semibold text-[#14211E] dark:text-[#ECF2F0]">
              Comece a organizar seu dia
            </h3>
            <p className="mt-2 text-sm text-[#526460] dark:text-[#93ABA6] leading-relaxed">
              Você pode cadastrar suas medicações e compromissos do zero ou adicionar alguns horários de exemplo editáveis (como café da manhã, almoço e caminhada) para conhecer o funcionamento.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('medications')}
              className="h-12 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Cadastrar medicação
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="h-12 px-5 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-sm font-medium text-[#14211E] dark:text-[#ECF2F0] hover:bg-[#F7F9F8] dark:hover:bg-[#1E2C29] transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {seeding ? 'Criando exemplos...' : 'Carregar exemplos editáveis'}
            </button>
          </div>
        </section>
      )}

      {/* Main Split: Daily Timeline + Right Column (Next Reminder & Habits) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8E5] dark:border-[#233330]">
            <div>
              <h3 className="text-lg font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                Linha do tempo do dia
              </h3>
              <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-0.5">
                Medicações, compromissos e tarefas com horário programado
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agenda')}
              className="text-xs font-medium text-[#0F766E] dark:text-teal-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Ver agenda
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {timeline.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="h-8 w-8 mx-auto text-[#8EA29D]" />
              <p className="mt-3 text-sm font-medium text-[#14211E] dark:text-[#ECF2F0]">
                Nenhum horário registrado para hoje
              </p>
              <p className="mt-1 text-xs text-[#526460] dark:text-[#93ABA6]">
                Adicione compromissos na Agenda ou horários em Minhas Medicações.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-[#EAEFED] dark:divide-[#233330]">
              {timeline.map((item) => (
                <li key={item.id} className="py-4 flex items-center gap-4">
                  <span className="w-14 shrink-0 font-mono-tabular text-sm font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                    {item.time}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#14211E] dark:text-[#ECF2F0] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#526460] dark:text-[#93ABA6] truncate mt-0.5">
                      {item.type === 'medication'
                        ? `Medicação · ${item.subtitle}`
                        : item.type === 'event'
                          ? `Compromisso · ${item.subtitle}`
                          : item.subtitle}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {item.type === 'medication' && item.medication && (
                      item.status === 'taken' ? (
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          Confirmado
                        </span>
                      ) : item.status === 'missed' ? (
                        <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                          Não tomado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onTriggerAlarm({
                              key: `${item.medication!.id}-${todayStr}-${item.time}`,
                              medication: item.medication!,
                              scheduledDate: todayStr,
                              scheduledTime: item.time,
                            })
                          }
                          className="h-9 px-3 rounded-lg bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 text-xs font-medium hover:bg-[#D1EBE5] transition-colors whitespace-nowrap"
                        >
                          Registrar
                        </button>
                      )
                    )}
                    {item.type === 'task' && (
                      <span className={`text-xs font-medium ${item.status === 'completed' ? 'text-emerald-700 dark:text-emerald-300' : 'text-[#526460] dark:text-[#93ABA6]'}`}>
                        {item.status === 'completed' ? 'Concluída' : 'Pendente'}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Next medication highlight */}
          {nextMedEntry?.medication && (
            <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E] dark:text-teal-300">
                <Bell className="h-4 w-4" />
                <span>Lembrete importante</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                {nextMedEntry.medication.name}
              </h3>
              <p className="mt-1 text-sm text-[#526460] dark:text-[#93ABA6]">
                Dosagem cadastrada: {nextMedEntry.medication.dosage} ·{' '}
                <span className="font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                  {nextMedEntry.time}
                </span>
              </p>
              <button
                type="button"
                onClick={() =>
                  onTriggerAlarm({
                    key: `${nextMedEntry.medication!.id}-${todayStr}-${nextMedEntry.time}`,
                    medication: nextMedEntry.medication!,
                    scheduledDate: todayStr,
                    scheduledTime: nextMedEntry.time,
                  })
                }
                className="mt-4 w-full h-11 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium transition-colors"
              >
                Abrir confirmação agora
              </button>
            </section>
          )}

          {/* Quick Hydration */}
          <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                Hidratação
              </h3>
              <span className="text-xs font-mono-tabular text-[#526460] dark:text-[#93ABA6]">
                {waterTodayMl} / {waterGoal} ml
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-[#EAEFED] dark:bg-[#0E1514] overflow-hidden">
              <div
                className="h-full bg-[#0F766E] dark:bg-teal-400 transition-all duration-300"
                style={{ width: `${waterPercent}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => void onAddWater(profile?.waterCupMl || 250)}
              className="mt-4 w-full h-11 rounded-xl border border-[#E2E8E5] dark:border-[#233330] hover:border-[#0F766E] text-sm font-medium text-[#14211E] dark:text-[#ECF2F0] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Droplets className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              Registrar +{profile?.waterCupMl || 250} ml
            </button>
          </section>

          {/* Daily Habits */}
          <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                Hábitos do dia
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="text-xs font-medium text-[#0F766E] dark:text-teal-300 hover:underline"
              >
                Gerenciar
              </button>
            </div>
            {habits.length === 0 ? (
              <p className="mt-4 text-xs text-[#526460] dark:text-[#93ABA6]">
                Nenhum hábito cadastrado ainda.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[#EAEFED] dark:divide-[#233330]">
                {habits.slice(0, 5).map((h) => {
                  const done = habitLogs.some(
                    (l) => l.habitId === h.id && l.date === todayStr && l.completed,
                  );
                  return (
                    <li key={h.id} className="py-2.5">
                      <button
                        type="button"
                        onClick={() => void onToggleHabit(h.id, todayStr)}
                        className="w-full min-h-[40px] flex items-center gap-3 text-left"
                      >
                        <span
                          className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            done
                              ? 'bg-[#0F766E] text-white'
                              : 'border border-[#C9D6D2] dark:border-[#2E423E]'
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span
                          className={`text-sm ${
                            done
                              ? 'line-through text-[#70837E] dark:text-[#6B847E]'
                              : 'text-[#14211E] dark:text-[#ECF2F0]'
                          }`}
                        >
                          {h.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
