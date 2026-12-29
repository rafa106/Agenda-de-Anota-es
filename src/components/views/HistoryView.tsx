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
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  exportMedicationHistoryCsv,
  exportMedicationHistoryPdf,
} from '../../lib/export';
import {
  addDaysToDateStr,
  formatDatePtBr,
  getLocalDateStr,
  getMedicationTimesForDate,
} from '../../lib/schedule';
import type { Medication, MedicationLog, UserProfile } from '../../types/routine';

interface HistoryViewProps {
  profile: UserProfile | null;
  medications: Medication[];
  medicationLogs: MedicationLog[];
}

type RangeFilter = 'today' | '7d' | '30d' | 'custom';

export const HistoryView: React.FC<HistoryViewProps> = ({
  profile,
  medications,
  medicationLogs,
}) => {
  const today = getLocalDateStr();
  const [range, setRange] = useState<RangeFilter>('7d');
  const [customStart, setCustomStart] = useState(addDaysToDateStr(today, -14));
  const [customEnd, setCustomEnd] = useState(today);

  const { startStr, endStr } = useMemo(() => {
    if (range === 'today') return { startStr: today, endStr: today };
    if (range === '7d') return { startStr: addDaysToDateStr(today, -6), endStr: today };
    if (range === '30d') return { startStr: addDaysToDateStr(today, -29), endStr: today };
    return { startStr: customStart, endStr: customEnd };
  }, [range, today, customStart, customEnd]);

  const filteredLogs = useMemo(
    () =>
      medicationLogs
        .filter((l) => l.scheduledDate >= startStr && l.scheduledDate <= endStr)
        .sort((a, b) =>
          `${b.scheduledDate} ${b.scheduledTime}`.localeCompare(
            `${a.scheduledDate} ${a.scheduledTime}`,
          ),
        ),
    [medicationLogs, startStr, endStr],
  );

  // Build explicit counts differentiating Confirmado, Adiado, Não tomado, and Não registrado
  const summary = useMemo(() => {
    let taken = 0;
    let snoozed = 0;
    let missed = 0;
    filteredLogs.forEach((l) => {
      if (l.status === 'taken') taken += 1;
      else if (l.status === 'snoozed') snoozed += 1;
      else if (l.status === 'missed') missed += 1;
    });

    // Compute scheduled occurrences without any explicit log
    let unrecorded = 0;
    let cursor = startStr;
    let guard = 0;
    while (cursor <= endStr && guard < 62) {
      for (const med of medications) {
        const times = getMedicationTimesForDate(med, cursor);
        for (const t of times) {
          const exists = filteredLogs.some(
            (l) => l.medicationId === med.id && l.scheduledDate === cursor && l.scheduledTime === t,
          );
          if (!exists) unrecorded += 1;
        }
      }
      cursor = addDaysToDateStr(cursor, 1);
      guard += 1;
    }

    return { taken, snoozed, missed, unrecorded };
  }, [filteredLogs, medications, startStr, endStr]);

  const chartData = useMemo(() => {
    const map = new Map<string, { label: string; confirmado: number; adiado: number; naoTomado: number }>();
    let cursor = startStr;
    let guard = 0;
    while (cursor <= endStr && guard < 31) {
      map.set(cursor, {
        label: `${cursor.slice(8, 10)}/${cursor.slice(5, 7)}`,
        confirmado: 0,
        adiado: 0,
        naoTomado: 0,
      });
      cursor = addDaysToDateStr(cursor, 1);
      guard += 1;
    }
    filteredLogs.forEach((l) => {
      const entry = map.get(l.scheduledDate);
      if (!entry) return;
      if (l.status === 'taken') entry.confirmado += 1;
      if (l.status === 'snoozed') entry.adiado += 1;
      if (l.status === 'missed') entry.naoTomado += 1;
    });
    return Array.from(map.values());
  }, [filteredLogs, startStr, endStr]);

  const statusLabel = (s: MedicationLog['status']) =>
    s === 'taken'
      ? { text: 'Confirmado', cls: 'text-emerald-700 dark:text-emerald-300' }
      : s === 'snoozed'
        ? { text: 'Adiado', cls: 'text-amber-700 dark:text-amber-300' }
        : { text: 'Não tomado', cls: 'text-rose-700 dark:text-rose-300' };

  return (
    <div className="space-y-6 animate-soft-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            Histórico de Medicações
          </h2>
          <p className="mt-1 text-sm text-[#526460] dark:text-[#93ABA6]">
            Acompanhe confirmações, adiamentos e horários sem registro.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportMedicationHistoryCsv(filteredLogs)}
            className="h-10 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#EAEFED] dark:hover:bg-[#1E2C29]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => exportMedicationHistoryPdf(filteredLogs, profile?.displayName || 'Usuário')}
            className="h-10 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-xs font-medium inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#EAEFED] dark:bg-[#15201E] gap-1">
          {[
            { id: 'today' as RangeFilter, label: 'Hoje' },
            { id: '7d' as RangeFilter, label: '7 dias' },
            { id: '30d' as RangeFilter, label: '30 dias' },
            { id: 'custom' as RangeFilter, label: 'Período' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                range === opt.id
                  ? 'bg-white dark:bg-[#0E1514] text-[#14211E] dark:text-[#ECF2F0] shadow-xs'
                  : 'text-[#526460] dark:text-[#93ABA6]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-xs"
            />
            <span className="text-xs text-[#526460]">até</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-xs"
            />
          </div>
        )}
      </div>

      {/* Explicit Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Confirmados</p>
          <p className="mt-2 text-2xl font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
            {summary.taken}
          </p>
        </div>
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Adiados</p>
          <p className="mt-2 text-2xl font-mono-tabular font-semibold text-amber-700 dark:text-amber-300">
            {summary.snoozed}
          </p>
        </div>
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Registrados como não tomados</p>
          <p className="mt-2 text-2xl font-mono-tabular font-semibold text-rose-700 dark:text-rose-300">
            {summary.missed}
          </p>
        </div>
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5">
          <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Não registrados</p>
          <p className="mt-2 text-2xl font-mono-tabular font-semibold text-[#526460] dark:text-[#93ABA6]">
            {summary.unrecorded}
          </p>
        </div>
      </div>

      <p className="text-xs text-[#526460] dark:text-[#93ABA6] leading-relaxed">
        Nota: horários &ldquo;Não registrados&rdquo; significam apenas que não houve confirmação registrada no aplicativo. Eles não comprovam que a medicação deixou de ser tomada.
      </p>

      {/* Chart */}
      {chartData.length > 0 && (
        <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
          <h3 className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0] mb-4">
            Acompanhamento visual por dia
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526460' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526460' }} />
                <Tooltip />
                <Bar dataKey="confirmado" name="Confirmado" fill="#0F766E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="adiado" name="Adiado" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="naoTomado" name="Não tomado" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Table */}
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E8E5] dark:border-[#233330] text-left text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
                <th className="py-3 px-5">Data</th>
                <th className="py-3 px-4">Programado</th>
                <th className="py-3 px-4">Medicamento</th>
                <th className="py-3 px-4">Situação</th>
                <th className="py-3 px-4">Confirmação</th>
                <th className="py-3 px-5">Observações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEFED] dark:divide-[#233330]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#526460] dark:text-[#93ABA6]">
                    Nenhum registro encontrado neste período.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const st = statusLabel(log.status);
                  return (
                    <tr key={log.id} className="hover:bg-[#F7F9F8] dark:hover:bg-[#1A2724]">
                      <td className="py-3 px-5 font-mono-tabular whitespace-nowrap">
                        {formatDatePtBr(log.scheduledDate)}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular whitespace-nowrap">
                        {log.scheduledTime}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#14211E] dark:text-[#ECF2F0]">
                        {log.medicationName}
                        {log.dosage ? (
                          <span className="text-xs font-normal text-[#526460] dark:text-[#93ABA6]">
                            {' '}· {log.dosage}
                          </span>
                        ) : null}
                      </td>
                      <td className={`py-3 px-4 font-medium whitespace-nowrap ${st.cls}`}>
                        {st.text}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-[#526460] dark:text-[#93ABA6] whitespace-nowrap">
                        {log.confirmedAt
                          ? new Date(log.confirmedAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td className="py-3 px-5 text-xs text-[#526460] dark:text-[#93ABA6]">
                        {log.notes || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
