import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2, X } from 'lucide-react';
import {
  addDaysToDateStr,
  computeHabitStreak,
  getLocalDateStr,
} from '../../lib/schedule';
import type { Habit, HabitGoalType, HabitLog } from '../../types/routine';

interface HabitsViewProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  onSave: (
    input: Omit<Habit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggleDate: (habitId: string, date: string) => Promise<void>;
}

const SUGGESTIONS = [
  'Beber água',
  'Fazer caminhada',
  'Ler 20 minutos',
  'Estudar',
  'Praticar exercícios',
  'Organizar a casa',
  'Dormir no horário planejado',
];

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  habitLogs,
  onSave,
  onDelete,
  onToggleDate,
}) => {
  const today = getLocalDateStr();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goalType, setGoalType] = useState<HabitGoalType>('daily');
  const [targetPerPeriod, setTargetPerPeriod] = useState(1);

  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToDateStr(today, i - 6)),
    [today],
  );

  const monthPrefix = today.slice(0, 7);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave({
      title: title.trim(),
      description: description.trim(),
      goalType,
      targetPerPeriod,
    });
    setTitle('');
    setDescription('');
    setFormOpen(false);
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">Hábitos e Rotinas</h2>
          <p className="text-sm text-[#526460] dark:text-[#93ABA6] mt-1">
            Acompanhe sequências diárias e evolução no mês.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="h-11 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-2 self-start"
        >
          <Plus className="h-4 w-4" />
          Novo hábito
        </button>
      </div>

      {habits.length === 0 ? (
        <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 sm:p-8">
          <h3 className="text-base font-semibold">Sugestões rápidas para começar</h3>
          <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-1">
            Toque em uma opção para adicioná-la aos seus hábitos diários:
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() =>
                  void onSave({
                    title: s,
                    description: '',
                    goalType: 'daily',
                    targetPerPeriod: 1,
                  })
                }
                className="h-10 px-3.5 rounded-xl border border-[#E2E8E5] dark:border-[#233330] hover:border-[#0F766E] text-xs font-medium"
              >
                + {s}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {habits.map((h) => {
            const streak = computeHabitStreak(h, habitLogs, today);
            const monthDoneCount = habitLogs.filter(
              (l) => l.habitId === h.id && l.completed && l.date.startsWith(monthPrefix),
            ).length;
            const daysInMonthSoFar = Number(today.slice(8, 10));
            const monthPct = Math.min(100, Math.round((monthDoneCount / Math.max(1, daysInMonthSoFar)) * 100));

            return (
              <article
                key={h.id}
                className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                      {h.title}
                    </h3>
                    <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-0.5 tabular-nums">
                      Meta {h.goalType === 'daily' ? 'diária' : `semanal (${h.targetPerPeriod}x)`} ·{' '}
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium">
                        <Flame className="h-3.5 w-3.5" />
                        {streak} dia(s) seguidos
                      </span>{' '}
                      · Evolução mensal: {monthPct}% ({monthDoneCount} registro(s))
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Excluir ${h.title}`}
                    onClick={() => void onDelete(h.id)}
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {last7Days.map((d) => {
                    const done = habitLogs.some(
                      (l) => l.habitId === h.id && l.date === d && l.completed,
                    );
                    const isToday = d === today;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => void onToggleDate(h.id, d)}
                        className={`h-14 rounded-xl border flex flex-col items-center justify-center gap-1 text-[11px] font-mono-tabular transition-colors ${
                          done
                            ? 'bg-[#0F766E] border-[#0F766E] text-white'
                            : isToday
                              ? 'border-[#0F766E] text-[#14211E] dark:text-[#ECF2F0]'
                              : 'border-[#EAEFED] dark:border-[#233330] text-[#526460] dark:text-[#93ABA6]'
                        }`}
                      >
                        <span>{d.slice(8, 10)}</span>
                        {done ? <Check className="h-3.5 w-3.5" /> : <span className="h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-lg font-semibold">Novo hábito</h3>
              <button type="button" onClick={() => setFormOpen(false)} className="h-10 w-10 flex items-center justify-center">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Nome do hábito *
                </label>
                <input
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Caminhada de 20 minutos"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Frequência da meta
                  </label>
                  <select
                    value={goalType}
                    onChange={(e) => setGoalType(e.target.value as HabitGoalType)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  >
                    <option value="daily">Diária</option>
                    <option value="weekly">Semanal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Vezes por período
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={targetPerPeriod}
                    onChange={(e) => setTargetPerPeriod(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-11 px-5 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-[#0F766E] text-white text-sm font-medium"
                >
                  Salvar hábito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
