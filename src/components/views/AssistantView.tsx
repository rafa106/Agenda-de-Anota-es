import React, { useMemo, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import {
  addDaysToDateStr,
  eventOccursOnDate,
  formatCurrencyBrl,
  getLocalDateStr,
  getLocalTimeStr,
  getMedicationTimesForDate,
} from '../../lib/schedule';
import type {
  CalendarEvent,
  FinanceEntry,
  Habit,
  HabitLog,
  Medication,
  TaskItem,
  UserProfile,
  WaterLog,
} from '../../types/routine';

interface AssistantViewProps {
  profile: UserProfile | null;
  medications: Medication[];
  events: CalendarEvent[];
  tasks: TaskItem[];
  habits: Habit[];
  habitLogs: HabitLog[];
  waterLogs: WaterLog[];
  finance: FinanceEntry[];
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Quais são meus compromissos hoje?',
  'Quais tarefas ainda estão pendentes?',
  'Qual é meu próximo lembrete?',
  'Como está minha organização nesta semana?',
  'Quais atividades preciso concluir amanhã?',
];

export const AssistantView: React.FC<AssistantViewProps> = ({
  profile,
  medications,
  events,
  tasks,
  habits,
  habitLogs,
  waterLogs,
  finance,
}) => {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Olá! Sou o assistente de organização do Minha Rotina+. Posso ajudar você a consultar seus compromissos, tarefas pendentes e lembretes programados. Lembrando que eu não prescrevo medicamentos nem altero dosagens.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const routineContext = useMemo(() => {
    const today = getLocalDateStr();
    const tomorrow = addDaysToDateStr(today, 1);
    const monthPrefix = today.slice(0, 7);

    const eventsToday = events
      .filter((e) => eventOccursOnDate(e, today))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((e) => `${e.startTime}–${e.endTime} ${e.title}`);

    const eventsTomorrow = events
      .filter((e) => eventOccursOnDate(e, tomorrow))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((e) => `${e.startTime} ${e.title}`);

    const upcomingEvents = events
      .filter((e) => e.date >= today && e.date <= addDaysToDateStr(today, 7))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => `${e.date} ${e.startTime} ${e.title}`);

    const pendingTasks = tasks
      .filter((t) => t.status !== 'concluida')
      .map((t) => `${t.title} (prazo ${t.dueDate}${t.dueTime ? ` às ${t.dueTime}` : ''})`);

    const todayTasks = tasks.filter((t) => t.dueDate === today);
    const completedToday = todayTasks.filter((t) => t.status === 'concluida').length;

    const medicationsSummary = medications
      .filter((m) => m.active)
      .map((m) => `${m.name} (${getMedicationTimesForDate(m, today).join(', ') || 'sem horário hoje'})`);

    const habitsSummary = habits.map((h) => {
      const done = habitLogs.some((l) => l.habitId === h.id && l.date === today && l.completed);
      return `${h.title}: ${done ? 'feito hoje' : 'pendente hoje'}`;
    });

    const waterToday = waterLogs
      .filter((w) => w.date === today)
      .reduce((s, w) => s + w.amountMl, 0);

    const monthRec = finance
      .filter((f) => f.type === 'receita' && f.date.startsWith(monthPrefix))
      .reduce((s, f) => s + f.amount, 0);
    const monthDesp = finance
      .filter((f) => f.type === 'despesa' && f.date.startsWith(monthPrefix))
      .reduce((s, f) => s + f.amount, 0);

    return {
      userName: profile?.displayName || 'Usuário',
      todayDate: today,
      currentTime: getLocalTimeStr(),
      eventsToday,
      eventsTomorrow,
      upcomingEvents,
      pendingTasks,
      completedTasksCount: completedToday,
      totalTasksToday: todayTasks.length,
      medicationsSummary,
      habitsSummary,
      waterProgress: `${waterToday} ml de ${profile?.waterGoalMl || 2000} ml`,
      monthlyBalanceSummary: `Receitas ${formatCurrencyBrl(monthRec)} · Despesas ${formatCurrencyBrl(monthDesp)}`,
    };
  }, [profile, medications, events, tasks, habits, habitLogs, waterLogs, finance]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    setError('');
    const nextHistory = [...messages, { role: 'user' as const, text: clean }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: messages.slice(-6),
          routineContext,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error || 'Não foi possível obter resposta do assistente agora.');
        return;
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply! }]);
    } catch {
      setError('Falha de comunicação com o servidor. Verifique sua conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-soft-enter max-w-4xl">
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 flex items-start gap-3.5">
        <div className="h-10 w-10 rounded-xl bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 flex items-center justify-center shrink-0">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold">Assistente de Organização Pessoal</h2>
          <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-0.5 leading-relaxed">
            Ajuda a revisar compromissos, tarefas e lembretes cadastrados. Nunca prescreve medicamentos, modifica doses ou decide tratamentos.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => void sendMessage(prompt)}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] hover:border-[#0F766E] text-xs font-medium text-[#14211E] dark:text-[#ECF2F0] transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl flex flex-col min-h-[380px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[55vh]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-[#14211E] dark:text-[#ECF2F0]'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Organizando sua resposta...</p>
          )}
          {error && (
            <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3 border-t border-[#E2E8E5] dark:border-[#233330] flex items-center gap-2"
        >
          <input
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte sobre sua agenda, tarefas ou próximos lembretes..."
            className="flex-1 h-12 px-4 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Enviar mensagem"
            className="h-12 w-12 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white flex items-center justify-center shrink-0 disabled:opacity-50"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </section>
    </div>
  );
};
