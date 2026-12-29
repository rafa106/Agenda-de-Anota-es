import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  eventOccursOnDate,
  formatCurrencyBrl,
  formatDatePtBr,
  getLocalDateStr,
  getMedicationTimesForDate,
} from '../../lib/schedule';
import {
  WEEKDAY_SHORT,
  type CalendarEvent,
  type FinanceEntry,
  type Habit,
  type HabitLog,
  type Medication,
  type TaskItem,
} from '../../types/routine';

interface CalendarViewProps {
  events: CalendarEvent[];
  tasks: TaskItem[];
  medications: Medication[];
  habits: Habit[];
  habitLogs: HabitLog[];
  finance: FinanceEntry[];
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  tasks,
  medications,
  habits,
  habitLogs,
  finance,
}) => {
  const [selectedDate, setSelectedDate] = useState(getLocalDateStr());
  const [yearMonth, setYearMonth] = useState(selectedDate.slice(0, 7));

  const [y, m] = yearMonth.split('-').map(Number);
  const monthTitle = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (dir: -1 | 1) => {
    const dt = new Date(y, m - 1 + dir, 1);
    setYearMonth(getLocalDateStr(dt).slice(0, 7));
  };

  const cells = useMemo(() => {
    const first = new Date(y, m - 1, 1);
    const total = new Date(y, m, 0).getDate();
    const list: Array<string | null> = Array.from({ length: first.getDay() }, () => null);
    for (let d = 1; d <= total; d++) {
      list.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return list;
  }, [y, m]);

  const dayEvents = useMemo(
    () => events.filter((e) => eventOccursOnDate(e, selectedDate)),
    [events, selectedDate],
  );
  const dayTasks = useMemo(
    () => tasks.filter((t) => t.dueDate === selectedDate),
    [tasks, selectedDate],
  );
  const dayMeds = useMemo(
    () =>
      medications
        .map((med) => ({ med, times: getMedicationTimesForDate(med, selectedDate) }))
        .filter((x) => x.times.length > 0),
    [medications, selectedDate],
  );
  const dayBills = useMemo(
    () => finance.filter((f) => (f.dueDate || f.date) === selectedDate && f.type === 'despesa'),
    [finance, selectedDate],
  );
  const dayHabitsDone = useMemo(
    () => habitLogs.filter((l) => l.date === selectedDate && l.completed),
    [habitLogs, selectedDate],
  );

  return (
    <div className="space-y-6 animate-soft-enter">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => shiftMonth(-1)}
            className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="text-xl font-semibold capitalize min-w-[180px] text-center">
            {monthTitle}
          </h2>
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => shiftMonth(1)}
            className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#526460] dark:text-[#93ABA6]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Medicações
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Compromissos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Tarefas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Contas
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-4 sm:p-6">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
            {WEEKDAY_SHORT.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {cells.map((cell, i) => {
              if (!cell) return <div key={i} />;
              const hasMed = medications.some((med) => getMedicationTimesForDate(med, cell).length > 0);
              const hasEvent = events.some((e) => eventOccursOnDate(e, cell));
              const hasTask = tasks.some((t) => t.dueDate === cell);
              const hasBill = finance.some((f) => (f.dueDate || f.date) === cell && f.type === 'despesa');
              const isSelected = cell === selectedDate;
              return (
                <button
                  key={cell}
                  type="button"
                  onClick={() => setSelectedDate(cell)}
                  className={`h-14 sm:h-16 rounded-xl border p-1.5 flex flex-col justify-between text-left transition-colors ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#E6F4F1]/60 dark:bg-teal-900/30'
                      : 'border-[#EAEFED] dark:border-[#233330] hover:border-[#0F766E]'
                  }`}
                >
                  <span className="text-xs font-mono-tabular font-medium">
                    {Number(cell.slice(8, 10))}
                  </span>
                  <div className="flex items-center gap-1">
                    {hasMed && <span className="h-2 w-2 rounded-full bg-teal-600" />}
                    {hasEvent && <span className="h-2 w-2 rounded-full bg-sky-600" />}
                    {hasTask && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                    {hasBill && <span className="h-2 w-2 rounded-full bg-rose-500" />}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 space-y-5">
          <h3 className="text-base font-semibold pb-3 border-b border-[#EAEFED] dark:border-[#233330]">
            {formatDatePtBr(selectedDate)}
          </h3>

          <div>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300 mb-1.5">
              Medicações programadas
            </p>
            {dayMeds.length === 0 ? (
              <p className="text-xs text-[#526460]">Nenhuma programada.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {dayMeds.map(({ med, times }) => (
                  <li key={med.id}>
                    <span className="font-medium">{med.name}</span>{' '}
                    <span className="font-mono-tabular text-xs text-[#526460] dark:text-[#93ABA6]">
                      ({times.join(', ')})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-sky-700 dark:text-sky-300 mb-1.5">
              Compromissos
            </p>
            {dayEvents.length === 0 ? (
              <p className="text-xs text-[#526460]">Nenhum compromisso.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {dayEvents.map((e) => (
                  <li key={e.id}>
                    <span className="font-mono-tabular text-xs text-[#526460]">{e.startTime}</span>{' '}
                    {e.title}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mb-1.5">
              Tarefas
            </p>
            {dayTasks.length === 0 ? (
              <p className="text-xs text-[#526460]">Nenhuma tarefa.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {dayTasks.map((t) => (
                  <li key={t.id} className={t.status === 'concluida' ? 'line-through text-[#70837E]' : ''}>
                    {t.title}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-rose-700 dark:text-rose-300 mb-1.5">
              Contas com vencimento
            </p>
            {dayBills.length === 0 ? (
              <p className="text-xs text-[#526460]">Nenhuma conta.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {dayBills.map((b) => (
                  <li key={b.id} className="flex justify-between gap-2">
                    <span>{b.title}</span>
                    <span className="font-mono-tabular text-xs">{formatCurrencyBrl(b.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {habits.length > 0 && (
            <div>
              <p className="text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                Hábitos concluídos neste dia
              </p>
              <p className="text-sm font-mono-tabular font-medium">
                {dayHabitsDone.length} de {habits.length}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
