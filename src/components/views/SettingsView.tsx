import React, { useEffect, useState } from 'react';
import { Bell, Download, FileSpreadsheet, LogOut, ShieldAlert, Volume2 } from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  getNotificationSupportStatus,
  playAlarmSound,
  showSystemNotification,
} from '../../lib/audio';
import {
  exportAgendaCsv,
  exportAgendaPdf,
  exportFullBackupJson,
  exportMedicationHistoryPdf,
} from '../../lib/export';
import {
  ALARM_SOUND_LABELS,
  type AlarmSoundId,
  type CalendarEvent,
  type FinanceEntry,
  type Habit,
  type Medication,
  type MedicationLog,
  type NoteItem,
  type TaskItem,
  type UserProfile,
} from '../../types/routine';

interface SettingsViewProps {
  profile: UserProfile | null;
  medications: Medication[];
  medicationLogs: MedicationLog[];
  events: CalendarEvent[];
  tasks: TaskItem[];
  habits: Habit[];
  finance: FinanceEntry[];
  notes: NoteItem[];
  onUpdateSettings: (partial: Partial<UserProfile>) => Promise<void>;
  onTestAlarmModal: () => void;
  onDeleteAccount: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  medications,
  medicationLogs,
  events,
  tasks,
  habits,
  finance,
  notes,
  onUpdateSettings,
  onTestAlarmModal,
  onDeleteAccount,
}) => {
  const [name, setName] = useState(profile?.displayName || '');
  const [notifStatus, setNotifStatus] = useState(() => getNotificationSupportStatus());
  const [pushConfigured, setPushConfigured] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setName(profile?.displayName || '');
  }, [profile?.displayName]);

  useEffect(() => {
    void fetch('/api/push/config')
      .then((r) => r.json())
      .then((d: { configured: boolean }) => setPushConfigured(d.configured))
      .catch(() => setPushConfigured(false));
  }, []);

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setFeedback('Este navegador não oferece suporte a notificações do sistema.');
      return;
    }
    const permission = await Notification.requestPermission();
    setNotifStatus({ supported: true, permission });
    if (permission === 'granted') {
      setFeedback('Notificações autorizadas com sucesso.');
      await showSystemNotification(
        'Minha Rotina+',
        profile?.lockScreenPrivacy
          ? 'Você receberá avisos discretos dos seus horários programados.'
          : 'Notificações de lembrete ativadas neste dispositivo.',
      );
    } else if (permission === 'denied') {
      setFeedback(
        'As notificações estão bloqueadas nas configurações do navegador. Reative-as no ícone de cadeado ao lado do endereço do site.',
      );
    }
  };

  const handleTestNotification = async () => {
    if (profile?.soundEnabled !== false) {
      playAlarmSound(profile?.alarmSound || 'sereno', profile?.alarmVolume ?? 0.75);
    }
    const body = profile?.lockScreenPrivacy
      ? 'Você tem um lembrete programado agora. Toque para abrir.'
      : 'Teste de notificação: hora do seu lembrete programado.';
    const sent = await showSystemNotification('Minha Rotina+', body, 'teste-notificacao');
    if (sent) {
      setFeedback('Som e notificação de teste enviados.');
    } else {
      setFeedback('Som reproduzido. Para ver a notificação do sistema, autorize as permissões acima.');
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onUpdateSettings({ displayName: name.trim() });
    setFeedback('Perfil atualizado.');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await onDeleteAccount();
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? `Para excluir sua conta por segurança, saia e entre novamente antes de confirmar. (${err.message})`
          : 'Não foi possível excluir a conta agora.',
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-soft-enter max-w-3xl">
      {/* Perfil */}
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-semibold">Perfil e aparência</h2>
        <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3">
          <input
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
            className="flex-1 h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
          />
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium shrink-0"
          >
            Salvar nome
          </button>
        </form>
        <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
          E-mail da conta: {profile?.email || auth.currentUser?.email || '—'}
        </p>

        <div className="pt-3 border-t border-[#EAEFED] dark:border-[#233330] flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Tema visual</p>
            <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
              Escolha entre fundo claro suave ou modo escuro descansado.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[#EAEFED] dark:bg-[#0E1514] gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'light' })}
              className={`h-9 px-3 rounded-lg text-xs font-medium ${
                profile?.theme !== 'dark' ? 'bg-white text-[#14211E] shadow-xs' : 'text-[#93ABA6]'
              }`}
            >
              Claro
            </button>
            <button
              type="button"
              onClick={() => void onUpdateSettings({ theme: 'dark' })}
              className={`h-9 px-3 rounded-lg text-xs font-medium ${
                profile?.theme === 'dark' ? 'bg-[#15201E] text-[#ECF2F0] shadow-xs' : 'text-[#526460]'
              }`}
            >
              Escuro
            </button>
          </div>
        </div>
      </section>

      {/* Alarmes e Notificações */}
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Alarmes e notificações</h2>
            <p className="text-xs text-[#526460] dark:text-[#93ABA6] mt-0.5">
              Status no navegador:{' '}
              {!notifStatus.supported
                ? 'Não suportado'
                : notifStatus.permission === 'granted'
                  ? 'Autorizado'
                  : notifStatus.permission === 'denied'
                    ? 'Bloqueado pelo navegador'
                    : 'Aguardando autorização'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRequestNotifications()}
            className="h-10 px-4 rounded-xl bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
          >
            <Bell className="h-4 w-4" />
            Ativar avisos
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">Ativar som nos alarmes</p>
            <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
              Reproduz o toque escolhido quando chegar um horário programado.
            </p>
          </div>
          <input
            type="checkbox"
            checked={profile?.soundEnabled ?? true}
            onChange={(e) => void onUpdateSettings({ soundEnabled: e.target.checked })}
            className="h-5 w-5 accent-[#0F766E]"
          />
        </label>

        <div>
          <p className="text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-2">
            Escolha o som de lembrete
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(Object.keys(ALARM_SOUND_LABELS) as AlarmSoundId[]).map((id) => {
              const active = (profile?.alarmSound || 'sereno') === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playAlarmSound(id, profile?.alarmVolume ?? 0.75);
                    void onUpdateSettings({ alarmSound: id });
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'border-[#0F766E] bg-[#E6F4F1]/60 dark:bg-teal-900/30'
                      : 'border-[#E2E8E5] dark:border-[#233330]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium">{ALARM_SOUND_LABELS[id].label}</p>
                    <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
                      {ALARM_SOUND_LABELS[id].desc}
                    </p>
                  </div>
                  <Volume2 className="h-4 w-4 text-[#0F766E] dark:text-teal-300 shrink-0 mt-0.5" />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[#526460] dark:text-[#93ABA6]">Volume do alarme</span>
            <span className="font-mono-tabular">
              {Math.round((profile?.alarmVolume ?? 0.75) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={profile?.alarmVolume ?? 0.75}
            onChange={(e) => void onUpdateSettings({ alarmVolume: Number(e.target.value) })}
            className="w-full accent-[#0F766E]"
          />
        </div>

        <div className="pt-3 border-t border-[#EAEFED] dark:border-[#233330] space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Horário de silêncio</p>
              <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
                Evita som automático durante o período configurado (o aviso visual continua disponível).
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(profile?.quietHoursEnabled)}
              onChange={(e) => void onUpdateSettings({ quietHoursEnabled: e.target.checked })}
              className="h-5 w-5 accent-[#0F766E]"
            />
          </label>
          {profile?.quietHoursEnabled && (
            <div className="flex items-center gap-3">
              <input
                type="time"
                value={profile.quietHoursStart}
                onChange={(e) => void onUpdateSettings({ quietHoursStart: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
              />
              <span className="text-xs text-[#526460]">até</span>
              <input
                type="time"
                value={profile.quietHoursEnd}
                onChange={(e) => void onUpdateSettings({ quietHoursEnd: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm font-mono-tabular"
              />
            </div>
          )}
        </div>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-[#EAEFED] dark:border-[#233330] cursor-pointer">
          <div>
            <p className="text-sm font-medium">Ocultar detalhes na tela bloqueada (LGPD)</p>
            <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
              Mostra apenas &ldquo;Lembrete programado&rdquo; nas notificações, sem exibir nome ou dosagem.
            </p>
          </div>
          <input
            type="checkbox"
            checked={profile?.lockScreenPrivacy ?? true}
            onChange={(e) => void onUpdateSettings({ lockScreenPrivacy: e.target.checked })}
            className="h-5 w-5 accent-[#0F766E]"
          />
        </label>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => void handleTestNotification()}
            className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-xs font-medium"
          >
            Testar som e notificação
          </button>
          <button
            type="button"
            onClick={onTestAlarmModal}
            className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium"
          >
            Visualizar tela de alarme
          </button>
        </div>

        <p className="text-xs text-[#526460] dark:text-[#93ABA6] leading-relaxed bg-[#F7F9F8] dark:bg-[#0E1514] p-4 rounded-xl border border-[#EAEFED] dark:border-[#233330]">
          <strong>Importante sobre funcionamento em segundo plano:</strong> navegadores e celulares em modo de economia de bateria podem atrasar ou silenciar alertas quando o aplicativo está fechado. Notificações Push no servidor:{' '}
          {pushConfigured === null
            ? 'verificando...'
            : pushConfigured
              ? 'chaves VAPID configuradas.'
              : 'aguardando configuração das chaves VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY no servidor; notificações locais funcionam com o app aberto ou instalado.'}
        </p>

        {feedback && (
          <p className="text-xs text-[#0F766E] dark:text-teal-300 font-medium">{feedback}</p>
        )}
      </section>

      {/* Backup e Exportação */}
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-semibold">Backup e exportação</h2>
        <p className="text-xs text-[#526460] dark:text-[#93ABA6] leading-relaxed">
          Seus dados ficam sincronizados na sua conta privada. Você pode baixar cópias locais a qualquer momento.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportFullBackupJson({
                profile,
                medications,
                medicationLogs,
                events,
                tasks,
                habits,
                finance,
                notes,
              })
            }
            className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Backup JSON completo
          </button>
          <button
            type="button"
            onClick={() => exportAgendaPdf(events, tasks, finance, profile?.displayName || 'Usuário')}
            className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Agenda em PDF
          </button>
          <button
            type="button"
            onClick={() => exportMedicationHistoryPdf(medicationLogs, profile?.displayName || 'Usuário')}
            className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Histórico de medicações PDF
          </button>
          <button
            type="button"
            onClick={() => exportAgendaCsv(events, tasks)}
            className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium inline-flex items-center gap-2"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Agenda CSV
          </button>
        </div>
      </section>

      {/* Conta e LGPD */}
      <section className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-semibold">Conta e privacidade (LGPD)</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void auth.signOut()}
            className="h-11 px-4 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium inline-flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="h-11 px-4 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center gap-2"
            >
              <ShieldAlert className="h-4 w-4" />
              Excluir conta e dados
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteAccount()}
                className="h-11 px-4 rounded-xl bg-rose-600 text-white text-xs font-medium"
              >
                {deleting ? 'Excluindo...' : 'Confirmar exclusão permanente'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="h-11 px-3 text-xs text-[#526460]"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
