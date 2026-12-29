import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  addDaysToDateStr,
  eventOccursOnDate,
  formatDatePtBr,
  getLocalDateStr,
} from '../../lib/schedule';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  WEEKDAY_SHORT,
  type CalendarEvent,
  type CategoryType,
  type PriorityType,
  type RecurrenceType,
} from '../../types/routine';

interface AgendaViewProps {
  events: CalendarEvent[];
  onSave: (
    input: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type AgendaMode = 'day' | 'week' | 'month';

export const AgendaView: React.FC<AgendaViewProps> = ({ events, onSave, onDelete }) => {
  const [mode, setMode] = useState<AgendaMode>('day');
  const [selectedDate, setSelectedDate] = useState(getLocalDateStr());
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(selectedDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<CategoryType>('pessoal');
  const [priority, setPriority] = useState<PriorityType>('media');
  const [reminderMinutes, setReminderMinutes] = useState(15);
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [saving, setSaving] = useState(false);

  const openNew = (presetDate = selectedDate) => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDate(presetDate);
    setStartTime('09:00');
    setEndTime('10:00');
    setLocation('');
    setCategory('pessoal');
    setPriority('media');
    setReminderMinutes(15);
    setRecurrence('none');
    setFormOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDescription(ev.description || '');
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setLocation(ev.location || '');
    setCategory(ev.category);
    setPriority(ev.priority);
    setReminderMinutes(ev.reminderMinutes);
    setRecurrence(ev.recurrence);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          date,
          startTime,
          endTime,
          location: location.trim(),
          category,
          priority,
          reminderMinutes,
          recurrence,
        },
        editingId,
      );
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const shiftDate = (dir: -1 | 1) => {
    if (mode === 'day') setSelectedDate(addDaysToDateStr(selectedDate, dir));
    else if (mode === 'week') setSelectedDate(addDaysToDateStr(selectedDate, dir * 7));
    else {
      const [y, m] = selectedDate.split('-').map(Number);
      const next = new Date(y, m - 1 + dir, 1);
      setSelectedDate(getLocalDateStr(next));
    }
  };

  const weekDates = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const start = addDaysToDateStr(selectedDate, -dt.getDay());
    return Array.from({ length: 7 }, (_, i) => addDaysToDateStr(start, i));
  }, [selectedDate]);

  const monthDays = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const totalDays = new Date(y, m, 0).getDate();
    const cells: Array<string | null> = Array.from({ length: first.getDay() }, () => null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [selectedDate]);

  const dayEvents = useMemo(
    () =>
      events
        .filter((e) => eventOccursOnDate(e, selectedDate))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [events, selectedDate],
  );

  const recurrenceLabel: Record<RecurrenceType, string> = {
    none: 'Sem repetição',
    daily: 'Diário',
    weekly: 'Semanal',
    monthly: 'Mensal',
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-[#EAEFED] dark:bg-[#15201E] gap-1 self-start">
          {[
            { id: 'day' as AgendaMode, label: 'Diária' },
            { id: 'week' as AgendaMode, label: 'Semanal' },
            { id: 'month' as AgendaMode, label: 'Mensal' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors ${
                mode === opt.id
                  ? 'bg-white dark:bg-[#0E1514] text-[#14211E] dark:text-[#ECF2F0] shadow-xs'
                  : 'text-[#526460] dark:text-[#93ABA6]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Período anterior"
            onClick={() => shiftDate(-1)}
            className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold min-w-[116px] text-center tabular-nums">
            {formatDatePtBr(selectedDate)}
          </span>
          <button
            type="button"
            aria-label="Próximo período"
            onClick={() => shiftDate(1)}
            className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openNew()}
            className="ml-2 h-10 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Compromisso
          </button>
        </div>
      </div>

      {mode === 'day' && (
        <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
          <h3 className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0] mb-4">
            Compromissos de {formatDatePtBr(selectedDate)}
          </h3>
          {dayEvents.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#526460] dark:text-[#93ABA6]">
              Nenhum compromisso neste dia.
            </p>
          ) : (
            <ul className="divide-y divide-[#EAEFED] dark:divide-[#233330]">
              {dayEvents.map((ev) => (
                <li key={ev.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="font-mono-tabular text-xs font-semibold text-[#14211E] dark:text-[#ECF2F0] w-14 shrink-0 pt-0.5">
                      <div>{ev.startTime}</div>
                      <div className="text-[#70837E] font-normal">{ev.endTime}</div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                        {ev.title}
                      </p>
                      <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-0.5">
                        <span className={CATEGORY_COLORS[ev.category].text}>
                          {CATEGORY_LABELS[ev.category]}
                        </span>{' '}
                        · Prioridade {PRIORITY_LABELS[ev.priority]}
                        {ev.location ? ` · ${ev.location}` : ''}
                        {ev.recurrence !== 'none' ? ` · ${recurrenceLabel[ev.recurrence]}` : ''}
                      </p>
                      {ev.description && (
                        <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-1">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      aria-label={`Editar ${ev.title}`}
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-[#526460] hover:bg-[#EAEFED] dark:hover:bg-[#1E2C29]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDelete(ev.id)}
                      aria-label={`Excluir ${ev.title}`}
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {mode === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((d, idx) => {
            const list = events
              .filter((e) => eventOccursOnDate(e, d))
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const isSelected = d === selectedDate;
            return (
              <div
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`cursor-pointer bg-white dark:bg-[#15201E] border rounded-2xl p-3.5 min-h-[180px] transition-colors ${
                  isSelected
                    ? 'border-[#0F766E]'
                    : 'border-[#E2E8E5] dark:border-[#233330]'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#EAEFED] dark:border-[#233330]">
                  <span className="text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
                    {WEEKDAY_SHORT[idx]}
                  </span>
                  <span className="text-xs font-mono-tabular font-semibold">
                    {d.slice(8, 10)}
                  </span>
                </div>
                <div className="mt-2.5 space-y-2">
                  {list.length === 0 ? (
                    <p className="text-[11px] text-[#8EA29D]">Livre</p>
                  ) : (
                    list.map((ev) => (
                      <div key={ev.id} className="text-xs">
                        <span className="font-mono-tabular text-[#0F766E] dark:text-teal-300 font-medium">
                          {ev.startTime}
                        </span>{' '}
                        <span className="text-[#14211E] dark:text-[#ECF2F0] line-clamp-1">
                          {ev.title}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'month' && (
        <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-4 sm:p-6">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
            {WEEKDAY_SHORT.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthDays.map((cell, i) => {
              if (!cell) return <div key={i} />;
              const count = events.filter((e) => eventOccursOnDate(e, cell)).length;
              const isSelected = cell === selectedDate;
              return (
                <button
                  key={cell}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cell);
                    setMode('day');
                  }}
                  className={`h-14 sm:h-16 rounded-xl border p-1.5 text-left flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#E6F4F1]/60 dark:bg-teal-900/30'
                      : 'border-[#EAEFED] dark:border-[#233330] hover:border-[#0F766E]'
                  }`}
                >
                  <span className="text-xs font-mono-tabular font-medium">
                    {Number(cell.slice(8, 10))}
                  </span>
                  {count > 0 && (
                    <span className="text-[11px] font-medium text-[#0F766E] dark:text-teal-300 tabular-nums">
                      {count} ev.
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Event Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-lg font-semibold">
                {editingId ? 'Editar compromisso' : 'Novo compromisso'}
              </h3>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setFormOpen(false)}
                className="h-10 w-10 rounded-xl flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Título *
                </label>
                <input
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Consulta de rotina"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Início
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Término
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryType)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Prioridade
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityType)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  >
                    {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Repetir
                  </label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  >
                    {Object.entries(recurrenceLabel).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Lembrete antecipado (min)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1440}
                    value={reminderMinutes}
                    onChange={(e) => setReminderMinutes(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Local (opcional)
                </label>
                <input
                  maxLength={160}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex.: Escritório, clínica, online"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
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
                  disabled={saving}
                  className="h-11 px-6 rounded-xl bg-[#0F766E] text-white text-sm font-medium"
                >
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
