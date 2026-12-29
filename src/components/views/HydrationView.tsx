import React, { useMemo, useState } from 'react';
import { Droplets, Plus, Trash2 } from 'lucide-react';
import { getLocalDateStr } from '../../lib/schedule';
import type { UserProfile, WaterLog } from '../../types/routine';

interface HydrationViewProps {
  profile: UserProfile | null;
  waterLogs: WaterLog[];
  onAddWater: (amountMl: number) => Promise<void>;
  onDeleteWater: (id: string) => Promise<void>;
  onUpdateSettings: (partial: Partial<UserProfile>) => Promise<void>;
}

export const HydrationView: React.FC<HydrationViewProps> = ({
  profile,
  waterLogs,
  onAddWater,
  onDeleteWater,
  onUpdateSettings,
}) => {
  const today = getLocalDateStr();
  const [goalDraft, setGoalDraft] = useState(profile?.waterGoalMl || 2000);
  const [cupDraft, setCupDraft] = useState(profile?.waterCupMl || 250);
  const [customAmount, setCustomAmount] = useState(300);
  const [savedNotice, setSavedNotice] = useState(false);

  const todayLogs = useMemo(
    () =>
      waterLogs
        .filter((w) => w.date === today)
        .sort((a, b) => b.time.localeCompare(a.time)),
    [waterLogs, today],
  );

  const totalMl = todayLogs.reduce((acc, w) => acc + w.amountMl, 0);
  const goalMl = profile?.waterGoalMl || 2000;
  const pct = Math.min(100, Math.round((totalMl / goalMl) * 100));

  const saveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateSettings({ waterGoalMl: goalDraft, waterCupMl: cupDraft });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <section className="grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#0F766E] dark:text-teal-300">
              Controle de água
            </p>
            <h2 className="mt-1.5 text-3xl sm:text-4xl font-mono-tabular font-semibold text-[#14211E] dark:text-[#ECF2F0]">
              {totalMl} ml
            </h2>
            <p className="mt-1 text-sm text-[#526460] dark:text-[#93ABA6]">
              {pct}% da sua meta pessoal configurada ({goalMl} ml)
            </p>
            <div className="mt-4 h-3 w-full rounded-full bg-[#EAEFED] dark:bg-[#0E1514] overflow-hidden">
              <div
                className="h-full bg-[#0F766E] dark:bg-teal-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
              Registrar rapidamente
            </p>
            <div className="flex flex-wrap gap-2.5">
              {[cupDraft, 200, 300, 500].filter((v, i, arr) => arr.indexOf(v) === i).map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => void onAddWater(amt)}
                  className="h-12 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-1.5 font-mono-tabular transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {amt} ml
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={25}
                max={3000}
                value={customAmount}
                onChange={(e) => setCustomAmount(Number(e.target.value))}
                className="w-28 h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
              />
              <button
                type="button"
                onClick={() => void onAddWater(customAmount)}
                className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-sm font-medium hover:border-[#0F766E]"
              >
                Adicionar ml
              </button>
            </div>
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 relative min-h-[240px]">
          <img
            src="/src/assets/images/wellness_hydration_1798570789501.jpg"
            alt="Jarra e copo de água fresca sobre mesa iluminada"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
          <h3 className="text-base font-semibold pb-3 border-b border-[#EAEFED] dark:border-[#233330]">
            Registros de hoje
          </h3>
          {todayLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#526460] dark:text-[#93ABA6]">
              Nenhum copo registrado hoje ainda.
            </p>
          ) : (
            <ul className="divide-y divide-[#EAEFED] dark:divide-[#233330]">
              {todayLogs.map((w) => (
                <li key={w.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Droplets className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                    <span className="font-mono-tabular text-sm font-semibold">{w.amountMl} ml</span>
                    <span className="text-xs text-[#526460] dark:text-[#93ABA6] font-mono-tabular">
                      às {w.time}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Remover registro"
                    onClick={() => void onDeleteWater(w.id)}
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6">
          <h3 className="text-base font-semibold">Minha meta pessoal</h3>
          <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-1 leading-relaxed">
            Configure o volume que deseja acompanhar no dia. O aplicativo não define recomendações médicas de hidratação.
          </p>
          <form onSubmit={saveGoals} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                Meta diária (ml)
              </label>
              <input
                type="number"
                min={250}
                max={10000}
                value={goalDraft}
                onChange={(e) => setGoalDraft(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                Tamanho do copo padrão (ml)
              </label>
              <input
                type="number"
                min={50}
                max={2000}
                value={cupDraft}
                onChange={(e) => setCupDraft(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
              />
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile?.waterReminderEnabled)}
                onChange={(e) =>
                  void onUpdateSettings({ waterReminderEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#0F766E]"
              />
              <span className="text-sm">Ativar lembretes periódicos com app aberto</span>
            </label>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium"
            >
              Salvar meta
            </button>
            {savedNotice && (
              <p className="text-xs text-emerald-700 dark:text-emerald-300 text-center">
                Meta atualizada com sucesso.
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
