import React, { useState } from 'react';
import { BellRing, Check, Clock, XCircle } from 'lucide-react';
import type { ActiveAlarm } from '../types/routine';

interface AlarmModalProps {
  alarm: ActiveAlarm;
  onTaken: (notes?: string) => Promise<void>;
  onSnooze: (minutes: 5 | 10 | 15) => Promise<void>;
  onMissed: (notes?: string) => Promise<void>;
  onCloseTest?: () => void;
}

export const AlarmModal: React.FC<AlarmModalProps> = ({
  alarm,
  onTaken,
  onSnooze,
  onMissed,
  onCloseTest,
}) => {
  const [showSnoozeOptions, setShowSnoozeOptions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState('');

  const wrap = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/70 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 animate-soft-enter">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 shrink-0 rounded-2xl bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 flex items-center justify-center">
            <BellRing className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
              {alarm.isTest ? 'Teste de alarme' : 'Lembrete programado'}
            </p>
            <h2
              id="alarm-title"
              className="mt-1 text-xl sm:text-2xl font-semibold text-[#14211E] dark:text-[#ECF2F0]"
            >
              Está na hora da sua medicação!
            </h2>
          </div>
        </div>

        <div className="mt-6 rounded-2xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] p-5 space-y-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs text-[#526460] dark:text-[#93ABA6]">Nome</span>
            <span className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0] text-right">
              {alarm.medication.name}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-[#E2E8E5] dark:border-[#233330]">
            <span className="text-xs text-[#526460] dark:text-[#93ABA6]">Dosagem cadastrada</span>
            <span className="text-sm font-medium text-[#14211E] dark:text-[#ECF2F0] text-right">
              {alarm.medication.dosage}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-[#E2E8E5] dark:border-[#233330]">
            <span className="text-xs text-[#526460] dark:text-[#93ABA6]">Horário programado</span>
            <span className="text-base font-mono-tabular font-semibold text-[#0F766E] dark:text-teal-300">
              {alarm.scheduledTime}
            </span>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs text-[#526460] dark:text-[#93ABA6] mb-1.5" htmlFor="alarm-notes">
            Observação opcional
          </label>
          <input
            id="alarm-notes"
            type="text"
            maxLength={400}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex.: tomado após o café da manhã"
            className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm text-[#14211E] dark:text-[#ECF2F0] placeholder:text-[#7E928E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
        </div>

        {showSnoozeOptions ? (
          <div className="mt-5 space-y-3">
            <p className="text-sm font-medium text-[#14211E] dark:text-[#ECF2F0]">
              Por quanto tempo deseja adiar?
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {([5, 10, 15] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  disabled={busy}
                  onClick={() => wrap(() => onSnooze(min))}
                  className="h-12 rounded-xl border border-[#E2E8E5] dark:border-[#233330] bg-[#F7F9F8] dark:bg-[#0E1514] hover:border-[#0F766E] text-sm font-semibold text-[#14211E] dark:text-[#ECF2F0] transition-colors tabular-nums"
                >
                  {min} min
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowSnoozeOptions(false)}
              className="w-full h-11 text-sm text-[#526460] dark:text-[#93ABA6] hover:text-[#14211E] dark:hover:text-[#ECF2F0]"
            >
              Voltar
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => (alarm.isTest && onCloseTest ? onCloseTest() : wrap(() => onTaken(notes)))}
              className="w-full h-14 rounded-2xl bg-[#0F766E] hover:bg-[#0D645D] text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <Check className="h-5 w-5" />
              {alarm.isTest ? 'Concluir teste — Já tomei' : 'Já tomei'}
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowSnoozeOptions(true)}
                className="h-12 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-[#14211E] dark:text-[#ECF2F0] hover:bg-[#F7F9F8] dark:hover:bg-[#1E2C29] font-medium text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Clock className="h-4 w-4" />
                Adiar lembrete
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => (alarm.isTest && onCloseTest ? onCloseTest() : wrap(() => onMissed(notes)))}
                className="h-12 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <XCircle className="h-4 w-4" />
                Não tomado
              </button>
            </div>
          </div>
        )}

        <p className="mt-5 text-xs text-[#526460] dark:text-[#93ABA6] text-center leading-relaxed">
          Este aplicativo apenas organiza os horários informados por você e registra suas confirmações. Nunca altera doses ou sugere doses extras.
        </p>
      </div>
    </div>
  );
};
