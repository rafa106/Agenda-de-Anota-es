import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatDatePtBr, getLocalDateStr } from '../../lib/schedule';
import {
  CATEGORY_LABELS,
  FREE_PLAN_LIMITS,
  PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type CategoryType,
  type PriorityType,
  type TaskItem,
  type TaskStatus,
  type UserProfile,
} from '../../types/routine';

interface TasksViewProps {
  profile: UserProfile | null;
  tasks: TaskItem[];
  onSave: (
    input: Omit<TaskItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenPlans: () => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  profile,
  tasks,
  onSave,
  onDelete,
  onOpenPlans,
}) => {
  const today = getLocalDateStr();
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<PriorityType>('media');
  const [category, setCategory] = useState<CategoryType>('pessoal');
  const [status, setStatus] = useState<TaskStatus>('pendente');
  const [recurring, setRecurring] = useState(false);
  const [error, setError] = useState('');

  const todayTasks = useMemo(() => tasks.filter((t) => t.dueDate === today), [tasks, today]);
  const todayCompleted = useMemo(
    () => todayTasks.filter((t) => t.status === 'concluida').length,
    [todayTasks],
  );
  const completionPct =
    todayTasks.length === 0 ? 0 : Math.round((todayCompleted / todayTasks.length) * 100);

  const recurringCount = useMemo(() => tasks.filter((t) => t.recurring).length, [tasks]);
  const isFree = profile?.plan !== 'premium';

  const visible = useMemo(() => {
    const list = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);
    return [...list].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [tasks, filter]);

  const openNew = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDueDate(today);
    setDueTime('');
    setPriority('media');
    setCategory('pessoal');
    setStatus('pendente');
    setRecurring(false);
    setError('');
    setFormOpen(true);
  };

  const openEdit = (t: TaskItem) => {
    setEditingId(t.id);
    setTitle(t.title);
    setDescription(t.description || '');
    setDueDate(t.dueDate);
    setDueTime(t.dueTime || '');
    setPriority(t.priority);
    setCategory(t.category);
    setStatus(t.status);
    setRecurring(t.recurring);
    setError('');
    setFormOpen(true);
  };

  const handleToggleDone = async (t: TaskItem) => {
    const nextStatus: TaskStatus = t.status === 'concluida' ? 'pendente' : 'concluida';
    await onSave(
      {
        title: t.title,
        description: t.description || '',
        dueDate: t.dueDate,
        dueTime: t.dueTime || '',
        priority: t.priority,
        category: t.category,
        status: nextStatus,
        recurring: t.recurring,
      },
      t.id,
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (recurring && isFree && !editingId && recurringCount >= FREE_PLAN_LIMITS.maxRecurringTasks) {
      setError(`No Plano Gratuito o limite é de ${FREE_PLAN_LIMITS.maxRecurringTasks} tarefas recorrentes.`);
      return;
    }
    await onSave(
      {
        title: title.trim(),
        description: description.trim(),
        dueDate,
        dueTime,
        priority,
        category,
        status,
        recurring,
      },
      editingId,
    );
    setFormOpen(false);
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
            Progresso das tarefas de hoje
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
              {completionPct}%
            </span>
            <span className="text-xs text-[#526460] dark:text-[#93ABA6] tabular-nums">
              {todayCompleted} de {todayTasks.length} concluída(s)
            </span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-[#EAEFED] dark:bg-[#0E1514] overflow-hidden">
            <div
              className="h-full bg-[#0F766E] dark:bg-teal-400 transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="h-12 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-2 shrink-0"
        >
          <Plus className="h-4 w-4" />
          Nova tarefa
        </button>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#EAEFED] dark:bg-[#15201E] gap-1">
          {(
            [
              ['all', 'Todas'],
              ['pendente', 'Pendentes'],
              ['em_andamento', 'Em andamento'],
              ['concluida', 'Concluídas'],
              ['atrasada', 'Atrasadas'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === id
                  ? 'bg-white dark:bg-[#0E1514] text-[#14211E] dark:text-[#ECF2F0] shadow-xs'
                  : 'text-[#526460] dark:text-[#93ABA6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {isFree && (
          <button
            type="button"
            onClick={onOpenPlans}
            className="text-xs text-[#526460] dark:text-[#93ABA6] hover:text-[#0F766E]"
          >
            Recorrentes: {recurringCount}/{FREE_PLAN_LIMITS.maxRecurringTasks} (Gratuito)
          </button>
        )}
      </div>

      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl divide-y divide-[#EAEFED] dark:divide-[#233330]">
        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#526460] dark:text-[#93ABA6]">
            Nenhuma tarefa nesta categoria.
          </p>
        ) : (
          visible.map((t) => {
            const done = t.status === 'concluida';
            return (
              <div key={t.id} className="p-4 sm:p-5 flex items-center gap-4">
                <button
                  type="button"
                  aria-label={done ? 'Marcar como pendente' : 'Marcar como concluída'}
                  onClick={() => void handleToggleDone(t)}
                  className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    done
                      ? 'bg-[#0F766E] text-white'
                      : 'border border-[#C9D6D2] dark:border-[#2E423E] hover:border-[#0F766E]'
                  }`}
                >
                  {done && <Check className="h-4 w-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-semibold ${
                      done
                        ? 'line-through text-[#70837E] dark:text-[#6B847E]'
                        : 'text-[#14211E] dark:text-[#ECF2F0]'
                    }`}
                  >
                    {t.title}
                  </p>
                  <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-0.5">
                    {formatDatePtBr(t.dueDate)}
                    {t.dueTime ? ` às ${t.dueTime}` : ''} · {CATEGORY_LABELS[t.category]} ·{' '}
                    {PRIORITY_LABELS[t.priority]} · {TASK_STATUS_LABELS[t.status]}
                    {t.recurring ? ' · Recorrente' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Editar tarefa"
                    onClick={() => openEdit(t)}
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-[#526460] hover:bg-[#EAEFED] dark:hover:bg-[#1E2C29]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Excluir tarefa"
                    onClick={() => void onDelete(t.id)}
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-lg font-semibold">
                {editingId ? 'Editar tarefa' : 'Nova tarefa'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} className="h-10 w-10 flex items-center justify-center">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Nome da tarefa *
                </label>
                <input
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Data limite
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Horário (opcional)
                  </label>
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Estado
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full h-11 px-2.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-xs"
                  >
                    {Object.entries(TASK_STATUS_LABELS).map(([k, v]) => (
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
                    className="w-full h-11 px-2.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-xs"
                  >
                    {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryType)}
                    className="w-full h-11 px-2.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-xs"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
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
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                  className="h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-sm">Tarefa recorrente</span>
              </label>
              {error && <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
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
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
