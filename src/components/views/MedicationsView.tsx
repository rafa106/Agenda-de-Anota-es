import React, { useState } from 'react';
import { BellRing, Pencil, Pill, Plus, Trash2, X } from 'lucide-react';
import { getLocalDateStr, sanitizeUrl } from '../../lib/schedule';
import {
  FREE_PLAN_LIMITS,
  FREQUENCY_LABELS,
  MED_COLORS,
  WEEKDAY_SHORT,
  type ActiveAlarm,
  type Medication,
  type MedicationColor,
  type MedicationFrequencyType,
  type UserProfile,
} from '../../types/routine';

interface MedicationsViewProps {
  profile: UserProfile | null;
  medications: Medication[];
  onSave: (
    input: Omit<Medication, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onTriggerAlarm: (alarm: ActiveAlarm) => void;
  onOpenPlans: () => void;
}

const DEFAULT_TIMES_BY_FREQ: Partial<Record<MedicationFrequencyType, string[]>> = {
  once: ['08:00'],
  twice: ['08:00', '20:00'],
  three_times: ['08:00', '14:00', '20:00'],
  four_times: ['06:00', '12:00', '18:00', '22:00'],
};

export const MedicationsView: React.FC<MedicationsViewProps> = ({
  profile,
  medications,
  onSave,
  onDelete,
  onTriggerAlarm,
  onOpenPlans,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [name, setName] = useState('');
  const [presentation, setPresentation] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequencyType, setFrequencyType] = useState<MedicationFrequencyType>('once');
  const [scheduleTimes, setScheduleTimes] = useState<string[]>(['08:00']);
  const [intervalHours, setIntervalHours] = useState(8);
  const [weekDays, setWeekDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [specificDatesInput, setSpecificDatesInput] = useState('');
  const [startDate, setStartDate] = useState(getLocalDateStr());
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [professionalName, setProfessionalName] = useState('');
  const [color, setColor] = useState<MedicationColor>('teal');
  const [imageUrl, setImageUrl] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isFree = profile?.plan !== 'premium';
  const atFreeLimit = isFree && !editingId && medications.length >= FREE_PLAN_LIMITS.maxMedications;

  const resetForm = () => {
    setEditingId(undefined);
    setName('');
    setPresentation('');
    setDosage('');
    setFrequencyType('once');
    setScheduleTimes(['08:00']);
    setIntervalHours(8);
    setWeekDays([1, 2, 3, 4, 5]);
    setSpecificDatesInput('');
    setStartDate(getLocalDateStr());
    setEndDate('');
    setNotes('');
    setProfessionalName('');
    setColor('teal');
    setImageUrl('');
    setActive(true);
    setError('');
  };

  const openNew = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (med: Medication) => {
    setEditingId(med.id);
    setName(med.name);
    setPresentation(med.presentation || '');
    setDosage(med.dosage);
    setFrequencyType(med.frequencyType);
    setScheduleTimes(med.scheduleTimes.length ? med.scheduleTimes : ['08:00']);
    setIntervalHours(med.intervalHours || 8);
    setWeekDays(med.weekDays || [1, 2, 3, 4, 5]);
    setSpecificDatesInput((med.specificDates || []).join(', '));
    setStartDate(med.startDate);
    setEndDate(med.endDate || '');
    setNotes(med.notes || '');
    setProfessionalName(med.professionalName || '');
    setColor(med.color);
    setImageUrl(med.imageUrl || '');
    setActive(med.active);
    setError('');
    setFormOpen(true);
  };

  const handleFrequencyChange = (next: MedicationFrequencyType) => {
    setFrequencyType(next);
    if (DEFAULT_TIMES_BY_FREQ[next]) {
      setScheduleTimes(DEFAULT_TIMES_BY_FREQ[next]!);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !dosage.trim()) {
      setError('Preencha o nome do medicamento e a dosagem cadastrada.');
      return;
    }
    if (imageUrl.trim() && !sanitizeUrl(imageUrl)) {
      setError('Use um link de imagem seguro começando com https:// ou deixe o campo em branco.');
      return;
    }
    const parsedDates = specificDatesInput
      .split(',')
      .map((s) => s.trim())
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          presentation: presentation.trim(),
          dosage: dosage.trim(),
          frequencyType,
          scheduleTimes,
          intervalHours: frequencyType === 'interval' ? intervalHours : undefined,
          weekDays: frequencyType === 'weekdays' ? weekDays : undefined,
          specificDates: frequencyType === 'specific_dates' ? parsedDates : undefined,
          startDate,
          endDate: endDate || '',
          notes: notes.trim(),
          professionalName: professionalName.trim(),
          color,
          imageUrl: imageUrl.trim(),
          active,
        },
        editingId,
      );
      setFormOpen(false);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a medicação.');
    } finally {
      setSaving(false);
    }
  };

  const toggleWeekDay = (d: number) => {
    setWeekDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      {/* Header banner with editorial photograph */}
      <section className="grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F766E] dark:text-teal-300">
              Lembretes e acompanhamento
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-[#14211E] dark:text-[#ECF2F0]">
              Minhas Medicações
            </h2>
            <p className="mt-2 text-sm text-[#526460] dark:text-[#93ABA6] leading-relaxed max-w-xl">
              Cadastre os horários exatos informados pelo seu profissional de saúde. O Minha Rotina+ alerta no horário programado e registra cada confirmação no histórico.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {atFreeLimit ? (
              <button
                type="button"
                onClick={onOpenPlans}
                className="h-12 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium transition-colors"
              >
                Conhecer Plano Premium (ilimitado)
              </button>
            ) : (
              <button
                type="button"
                onClick={openNew}
                className="h-12 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Nova medicação
              </button>
            )}
            <span className="text-xs text-[#526460] dark:text-[#93ABA6] tabular-nums">
              {medications.length} cadastrada(s)
              {isFree ? ` · Limite gratuito: ${FREE_PLAN_LIMITS.maxMedications}` : ''}
            </span>
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 relative min-h-[200px]">
          <img
            src="/src/assets/images/med_organizer_care_1798570788633.jpg"
            alt="Organizador diário de medicações ao lado de um copo de água"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Safe informational notice */}
      <p className="text-xs text-[#526460] dark:text-[#93ABA6] px-1 leading-relaxed">
        Aviso importante: o aplicativo não prescreve medicamentos, não altera dosagens e não sugere doses extras em caso de esquecimento. Em dúvidas clínicas, consulte sempre seu médico ou farmacêutico.
      </p>

      {/* List of Medications */}
      {medications.length === 0 ? (
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-10 text-center">
          <Pill className="h-9 w-9 mx-auto text-[#8EA29D]" />
          <h3 className="mt-3 text-base font-semibold text-[#14211E] dark:text-[#ECF2F0]">
            Nenhuma medicação cadastrada
          </h3>
          <p className="mt-1 text-sm text-[#526460] dark:text-[#93ABA6]">
            Toque em &ldquo;Nova medicação&rdquo; para configurar seu primeiro lembrete com alarme.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {medications.map((med) => {
            const palette = MED_COLORS[med.color] || MED_COLORS.teal;
            const safeImg = sanitizeUrl(med.imageUrl);
            return (
              <article
                key={med.id}
                className={`bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  !med.active ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  {safeImg ? (
                    <img
                      src={safeImg}
                      alt={med.name}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-xl object-cover shrink-0 border border-[#E2E8E5] dark:border-[#233330]"
                    />
                  ) : (
                    <div
                      className={`h-12 w-12 rounded-xl shrink-0 flex items-center justify-center ${palette.bg}`}
                    >
                      <span className={`h-3.5 w-3.5 rounded-full ${palette.dot}`} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#14211E] dark:text-[#ECF2F0] truncate">
                        {med.name}
                      </h3>
                      <span className="text-xs text-[#526460] dark:text-[#93ABA6] shrink-0">
                        {med.active ? 'Ativo' : 'Pausado'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-[#526460] dark:text-[#93ABA6]">
                      {med.dosage}
                      {med.presentation ? ` · ${med.presentation}` : ''}
                    </p>
                    <p className="mt-1.5 text-xs text-[#526460] dark:text-[#93ABA6]">
                      {FREQUENCY_LABELS[med.frequencyType]}
                      {med.frequencyType === 'interval' && med.intervalHours
                        ? ` (${med.intervalHours}h)`
                        : ''}
                    </p>
                    <p className="mt-2 font-mono-tabular text-sm font-medium text-[#0F766E] dark:text-teal-300">
                      {med.scheduleTimes.join('  ·  ')}
                    </p>
                    {med.professionalName && (
                      <p className="mt-1.5 text-xs text-[#526460] dark:text-[#93ABA6]">
                        Profissional: {med.professionalName}
                      </p>
                    )}
                    {med.notes && (
                      <p className="mt-1 text-xs text-[#526460] dark:text-[#93ABA6] line-clamp-2">
                        {med.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EAEFED] dark:border-[#233330] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerAlarm({
                        key: `manual-${med.id}-${Date.now()}`,
                        medication: med,
                        scheduledDate: getLocalDateStr(),
                        scheduledTime: med.scheduleTimes[0] || '08:00',
                      })
                    }
                    className="h-10 px-3.5 rounded-xl bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#D1EBE5] transition-colors"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    Registrar agora
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(med)}
                      aria-label={`Editar ${med.name}`}
                      className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center text-[#526460] dark:text-[#93ABA6] hover:text-[#14211E] dark:hover:text-[#ECF2F0]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {deletingId === med.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(med.id);
                          setDeletingId(null);
                        }}
                        className="h-10 px-3 rounded-xl bg-rose-600 text-white text-xs font-medium"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(med.id)}
                        aria-label={`Excluir ${med.name}`}
                        className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Form */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-lg font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                {editingId ? 'Editar medicação' : 'Cadastrar medicação'}
              </h3>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setFormOpen(false)}
                className="h-10 w-10 rounded-xl flex items-center justify-center text-[#526460]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Nome do medicamento *
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Medicamento da manhã"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Dosagem conforme orientação *
                  </label>
                  <input
                    required
                    maxLength={80}
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="Ex.: 1 comprimido"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Apresentação ou descrição
                  </label>
                  <input
                    maxLength={120}
                    value={presentation}
                    onChange={(e) => setPresentation(e.target.value)}
                    placeholder="Ex.: cápsula, gotas, comprimido"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Frequência
                  </label>
                  <select
                    value={frequencyType}
                    onChange={(e) => handleFrequencyChange(e.target.value as MedicationFrequencyType)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  >
                    {Object.entries(FREQUENCY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {frequencyType === 'interval' && (
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Intervalo em horas (ex.: 8 para cada 8 horas)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={intervalHours}
                    onChange={(e) => setIntervalHours(Number(e.target.value))}
                    className="w-36 h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              )}

              {frequencyType === 'weekdays' && (
                <div>
                  <p className="text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-2">
                    Dias da semana
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAY_SHORT.map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleWeekDay(idx)}
                        className={`h-10 px-3 rounded-xl text-xs font-medium border transition-colors ${
                          weekDays.includes(idx)
                            ? 'bg-[#0F766E] border-[#0F766E] text-white'
                            : 'border-[#E2E8E5] dark:border-[#233330] text-[#526460] dark:text-[#93ABA6]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {frequencyType === 'specific_dates' && (
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Datas específicas (formato AAAA-MM-DD, separadas por vírgula)
                  </label>
                  <input
                    value={specificDatesInput}
                    onChange={(e) => setSpecificDatesInput(e.target.value)}
                    placeholder="2026-12-30, 2027-01-05"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
                    {frequencyType === 'interval' ? 'Primeiro horário do dia' : 'Horários programados'}
                  </label>
                  {frequencyType !== 'interval' && scheduleTimes.length < 8 && (
                    <button
                      type="button"
                      onClick={() => setScheduleTimes((prev) => [...prev, '12:00'])}
                      className="text-xs font-medium text-[#0F766E] dark:text-teal-300"
                    >
                      + Adicionar horário
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(frequencyType === 'interval' ? scheduleTimes.slice(0, 1) : scheduleTimes).map((t, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                      <input
                        type="time"
                        required
                        value={t}
                        onChange={(e) =>
                          setScheduleTimes((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                        }
                        className="h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
                      />
                      {frequencyType !== 'interval' && scheduleTimes.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remover horário"
                          onClick={() => setScheduleTimes((prev) => prev.filter((_, i) => i !== idx))}
                          className="h-9 w-9 rounded-lg text-[#526460] hover:text-rose-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Data de início *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Data de término (opcional)
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Profissional responsável (opcional)
                  </label>
                  <input
                    maxLength={120}
                    value={professionalName}
                    onChange={(e) => setProfessionalName(e.target.value)}
                    placeholder="Ex.: Dra. Ana"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                    Cor de identificação
                  </label>
                  <div className="flex items-center gap-2 h-11">
                    {(Object.keys(MED_COLORS) as MedicationColor[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={MED_COLORS[c].label}
                        onClick={() => setColor(c)}
                        className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          color === c ? 'ring-2 ring-offset-2 ring-[#0F766E] dark:ring-offset-[#15201E]' : ''
                        }`}
                      >
                        <span className={`h-6 w-6 rounded-full ${MED_COLORS[c].dot}`} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                  Link de foto identificadora HTTPS (opcional)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5">
                  Observações
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: guardar em local fresco, tomar junto com água"
                  className="w-full p-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-sm text-[#14211E] dark:text-[#ECF2F0]">
                  Lembretes ativos para esta medicação
                </span>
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
                  disabled={saving}
                  className="h-11 px-6 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium disabled:opacity-60"
                >
                  {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Salvar medicação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
