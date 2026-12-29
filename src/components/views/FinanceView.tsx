import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2, X } from 'lucide-react';
import { formatCurrencyBrl, formatDatePtBr, getLocalDateStr } from '../../lib/schedule';
import type { FinanceEntry, FinanceStatus, FinanceType } from '../../types/routine';

interface FinanceViewProps {
  entries: FinanceEntry[];
  onSave: (
    input: Omit<FinanceEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const FinanceView: React.FC<FinanceViewProps> = ({ entries, onSave, onDelete }) => {
  const today = getLocalDateStr();
  const [monthFilter, setMonthFilter] = useState(today.slice(0, 7));
  const [formOpen, setFormOpen] = useState(false);

  const [type, setType] = useState<FinanceType>('despesa');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<FinanceStatus>('pendente');
  const [category, setCategory] = useState('Casa');
  const [notes, setNotes] = useState('');

  const monthEntries = useMemo(
    () =>
      entries
        .filter((e) => e.date.startsWith(monthFilter) || (e.dueDate || '').startsWith(monthFilter))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [entries, monthFilter],
  );

  const totals = useMemo(() => {
    const receitas = monthEntries
      .filter((e) => e.type === 'receita')
      .reduce((s, e) => s + e.amount, 0);
    const despesas = monthEntries
      .filter((e) => e.type === 'despesa')
      .reduce((s, e) => s + e.amount, 0);
    const pendentes = monthEntries
      .filter((e) => e.status === 'pendente' && e.type === 'despesa')
      .reduce((s, e) => s + e.amount, 0);
    return { receitas, despesas, saldo: receitas - despesas, pendentes };
  }, [monthEntries]);

  const categoryChart = useMemo(() => {
    const map = new Map<string, number>();
    monthEntries
      .filter((e) => e.type === 'despesa')
      .forEach((e) => map.set(e.category, (map.get(e.category) || 0) + e.amount));
    return Array.from(map.entries()).map(([cat, valor]) => ({ cat, valor: Number(valor.toFixed(2)) }));
  }, [monthEntries]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(',', '.'));
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    await onSave({
      type,
      title: title.trim(),
      amount: numeric,
      date,
      dueDate,
      status,
      category: category.trim() || 'Geral',
      notes: notes.trim(),
    });
    setTitle('');
    setAmount('');
    setDueDate('');
    setNotes('');
    setFormOpen(false);
  };

  const toggleStatus = async (entry: FinanceEntry) => {
    const nextStatus: FinanceStatus =
      entry.status === 'pendente'
        ? entry.type === 'receita'
          ? 'recebido'
          : 'pago'
        : 'pendente';
    await onSave(
      {
        type: entry.type,
        title: entry.title,
        amount: entry.amount,
        date: entry.date,
        dueDate: entry.dueDate || '',
        status: nextStatus,
        category: entry.category,
        notes: entry.notes || '',
      },
      entry.id,
    );
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="h-11 px-3 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
          />
          <span className="text-xs text-[#526460] dark:text-[#93ABA6]">
            Sem vínculo bancário automático
          </span>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="h-11 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-2 self-start"
        >
          <Plus className="h-4 w-4" />
          Novo lançamento
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Receitas</p>
          <p className="mt-2 text-xl font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
            {formatCurrencyBrl(totals.receitas)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Despesas</p>
          <p className="mt-2 text-xl font-mono-tabular font-semibold text-rose-700 dark:text-rose-300">
            {formatCurrencyBrl(totals.despesas)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Saldo do mês</p>
          <p className="mt-2 text-xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            {formatCurrencyBrl(totals.saldo)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Contas a pagar</p>
          <p className="mt-2 text-xl font-mono-tabular font-semibold text-amber-700 dark:text-amber-300">
            {formatCurrencyBrl(totals.pendentes)}
          </p>
        </div>
      </div>

      {categoryChart.length > 0 && (
        <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
          <h3 className="text-base font-semibold mb-4">Despesas por categoria</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" opacity={0.4} />
                <XAxis dataKey="cat" tick={{ fontSize: 11, fill: '#526460' }} />
                <YAxis tick={{ fontSize: 11, fill: '#526460' }} />
                <Tooltip formatter={(val) => formatCurrencyBrl(Number(val))} />
                <Bar dataKey="valor" name="Total" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E8E5] dark:border-[#233330] text-left text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
                <th className="py-3 px-5">Data</th>
                <th className="py-3 px-4">Descrição</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4">Situação</th>
                <th className="py-3 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEFED] dark:divide-[#233330]">
              {monthEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#526460]">
                    Nenhum lançamento neste mês.
                  </td>
                </tr>
              ) : (
                monthEntries.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-5 font-mono-tabular whitespace-nowrap">
                      {formatDatePtBr(item.dueDate || item.date)}
                    </td>
                    <td className="py-3 px-4 font-medium">{item.title}</td>
                    <td className="py-3 px-4 text-xs text-[#526460] dark:text-[#93ABA6]">
                      {item.category}
                    </td>
                    <td
                      className={`py-3 px-4 font-mono-tabular font-semibold text-right whitespace-nowrap ${
                        item.type === 'receita'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {item.type === 'receita' ? '+' : '-'} {formatCurrencyBrl(item.amount)}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => void toggleStatus(item)}
                        className="text-xs font-medium text-[#0F766E] dark:text-teal-300 hover:underline capitalize"
                      >
                        {item.status}
                      </button>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        aria-label="Excluir lançamento"
                        onClick={() => void onDelete(item.id)}
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-lg font-semibold">Novo lançamento financeiro</h3>
              <button type="button" onClick={() => setFormOpen(false)} className="h-10 w-10 flex items-center justify-center">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EAEFED] dark:bg-[#0E1514]">
                <button
                  type="button"
                  onClick={() => { setType('despesa'); setStatus('pendente'); }}
                  className={`h-9 rounded-lg text-xs font-medium ${type === 'despesa' ? 'bg-white dark:bg-[#15201E] shadow-xs' : 'text-[#526460]'}`}
                >
                  Despesa / Conta a pagar
                </button>
                <button
                  type="button"
                  onClick={() => { setType('receita'); setStatus('recebido'); }}
                  className={`h-9 rounded-lg text-xs font-medium ${type === 'receita' ? 'bg-white dark:bg-[#15201E] shadow-xs' : 'text-[#526460]'}`}
                >
                  Receita
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Descrição *
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Conta de luz"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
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
                    Vencimento (opcional)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Categoria
                  </label>
                  <input
                    required
                    maxLength={60}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Casa, Alimentação, Saúde..."
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                    Situação
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FinanceStatus)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  >
                    <option value="pendente">Pendente</option>
                    <option value="pago">Pago</option>
                    <option value="recebido">Recebido</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Observações
                </label>
                <input
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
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
