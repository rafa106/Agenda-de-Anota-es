import { useEffect, useRef, useState } from 'react';
import { AlarmModal } from './components/AlarmModal';
import { AuthScreen } from './components/AuthScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AgendaView } from './components/views/AgendaView';
import { AssistantView } from './components/views/AssistantView';
import { CalendarView } from './components/views/CalendarView';
import { DashboardView } from './components/views/DashboardView';
import { FinanceView } from './components/views/FinanceView';
import { HabitsView } from './components/views/HabitsView';
import { HistoryView } from './components/views/HistoryView';
import { HydrationView } from './components/views/HydrationView';
import { MedicationsView } from './components/views/MedicationsView';
import { NotesView } from './components/views/NotesView';
import { PlansView } from './components/views/PlansView';
import { SettingsView } from './components/views/SettingsView';
import { TasksView } from './components/views/TasksView';
import { useRoutineData } from './hooks/useRoutineData';
import {
  isWithinQuietHours,
  playAlarmSound,
  showSystemNotification,
} from './lib/audio';
import {
  getLocalDateStr,
  getLocalTimeStr,
  getMedicationTimesForDate,
} from './lib/schedule';
import type { ActiveAlarm, AppSection } from './types/routine';

function AppContent() {
  const data = useRoutineData();
  const [section, setSection] = useState<AppSection>('dashboard');
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const triggeredKeysRef = useRef<Set<string>>(new Set());

  // Sync light/dark class on <html>
  useEffect(() => {
    const isDark = data.profile?.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [data.profile?.theme]);

  // Real-time medication alarm & snooze checker
  useEffect(() => {
    if (!data.user || !data.user.emailVerified) return;

    const checkSchedule = () => {
      if (activeAlarm) return;
      const now = new Date();
      const today = getLocalDateStr(now);
      const currentTime = getLocalTimeStr(now);

      const quiet = isWithinQuietHours(
        currentTime,
        Boolean(data.profile?.quietHoursEnabled),
        data.profile?.quietHoursStart || '22:00',
        data.profile?.quietHoursEnd || '07:00',
      );

      // 1. Check snoozed logs whose snooze time arrived
      for (const log of data.medicationLogs) {
        if (log.status !== 'snoozed' || !log.snoozeUntil) continue;
        const dueMs = new Date(log.snoozeUntil).getTime();
        const snoozeKey = `snooze-${log.id}-${log.snoozeUntil}`;
        if (Number.isFinite(dueMs) && now.getTime() >= dueMs && !triggeredKeysRef.current.has(snoozeKey)) {
          const med = data.medications.find((m) => m.id === log.medicationId);
          if (!med) continue;
          triggeredKeysRef.current.add(snoozeKey);
          setActiveAlarm({
            key: snoozeKey,
            medication: med,
            scheduledDate: log.scheduledDate,
            scheduledTime: log.scheduledTime,
            existingLogId: log.id,
          });
          if (!quiet && data.profile?.soundEnabled !== false) {
            playAlarmSound(data.profile?.alarmSound || 'sereno', data.profile?.alarmVolume ?? 0.75);
          }
          const body = data.profile?.lockScreenPrivacy
            ? 'Você tem um lembrete programado adiado. Toque para abrir.'
            : `${med.name} · ${med.dosage} (horário ${log.scheduledTime})`;
          void showSystemNotification('Está na hora da sua medicação!', body, snoozeKey);
          return;
        }
      }

      // 2. Check scheduled medications for current minute
      for (const med of data.medications) {
        const times = getMedicationTimesForDate(med, today);
        if (!times.includes(currentTime)) continue;
        const key = `${med.id}-${today}-${currentTime}`;
        if (triggeredKeysRef.current.has(key)) continue;
        const alreadyLogged = data.medicationLogs.some(
          (l) => l.medicationId === med.id && l.scheduledDate === today && l.scheduledTime === currentTime,
        );
        if (alreadyLogged) continue;

        triggeredKeysRef.current.add(key);
        setActiveAlarm({
          key,
          medication: med,
          scheduledDate: today,
          scheduledTime: currentTime,
        });
        if (!quiet && data.profile?.soundEnabled !== false) {
          playAlarmSound(data.profile?.alarmSound || 'sereno', data.profile?.alarmVolume ?? 0.75);
        }
        const body = data.profile?.lockScreenPrivacy
          ? 'Você tem um lembrete programado agora. Toque para abrir.'
          : `${med.name} · ${med.dosage} (horário ${currentTime})`;
        void showSystemNotification('Está na hora da sua medicação!', body, key);
        return;
      }
    };

    const interval = window.setInterval(checkSchedule, 15_000);
    return () => window.clearInterval(interval);
  }, [data.user, data.medications, data.medicationLogs, data.profile, activeAlarm]);

  const handleToggleTheme = () => {
    const next = data.profile?.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    void data.updateProfileSettings({ theme: next });
  };

  if (!data.authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9F8] dark:bg-[#0E1514]">
        <p className="text-sm text-[#526460] dark:text-[#93ABA6]">Carregando Minha Rotina+...</p>
      </div>
    );
  }

  if (!data.user) {
    return <AuthScreen />;
  }

  if (!data.user.emailVerified) {
    return <AuthScreen needsVerification />;
  }

  return (
    <Layout
      active={section}
      onNavigate={setSection}
      profile={data.profile}
      onToggleTheme={handleToggleTheme}
    >
      {section === 'dashboard' && (
        <DashboardView
          profile={data.profile}
          medications={data.medications}
          medicationLogs={data.medicationLogs}
          events={data.events}
          tasks={data.tasks}
          habits={data.habits}
          habitLogs={data.habitLogs}
          waterLogs={data.waterLogs}
          onNavigate={setSection}
          onTriggerAlarm={setActiveAlarm}
          onToggleHabit={data.toggleHabitDate}
          onAddWater={data.addWaterLog}
          onSeedStarter={data.seedStarterRoutine}
        />
      )}

      {section === 'medications' && (
        <MedicationsView
          profile={data.profile}
          medications={data.medications}
          onSave={data.saveMedication}
          onDelete={data.deleteMedication}
          onTriggerAlarm={setActiveAlarm}
          onOpenPlans={() => setSection('plans')}
        />
      )}

      {section === 'history' && (
        <HistoryView
          profile={data.profile}
          medications={data.medications}
          medicationLogs={data.medicationLogs}
        />
      )}

      {section === 'agenda' && (
        <AgendaView
          events={data.events}
          onSave={data.saveEvent}
          onDelete={data.deleteEvent}
        />
      )}

      {section === 'tasks' && (
        <TasksView
          profile={data.profile}
          tasks={data.tasks}
          onSave={data.saveTask}
          onDelete={data.deleteTask}
          onOpenPlans={() => setSection('plans')}
        />
      )}

      {section === 'habits' && (
        <HabitsView
          habits={data.habits}
          habitLogs={data.habitLogs}
          onSave={data.saveHabit}
          onDelete={data.deleteHabit}
          onToggleDate={data.toggleHabitDate}
        />
      )}

      {section === 'hydration' && (
        <HydrationView
          profile={data.profile}
          waterLogs={data.waterLogs}
          onAddWater={data.addWaterLog}
          onDeleteWater={data.deleteWaterLog}
          onUpdateSettings={data.updateProfileSettings}
        />
      )}

      {section === 'finance' && (
        <FinanceView
          entries={data.finance}
          onSave={data.saveFinanceEntry}
          onDelete={data.deleteFinanceEntry}
        />
      )}

      {section === 'notes' && (
        <NotesView
          notes={data.notes}
          onSave={data.saveNote}
          onDelete={data.deleteNote}
        />
      )}

      {section === 'calendar' && (
        <CalendarView
          events={data.events}
          tasks={data.tasks}
          medications={data.medications}
          habits={data.habits}
          habitLogs={data.habitLogs}
          finance={data.finance}
        />
      )}

      {section === 'assistant' && (
        <AssistantView
          profile={data.profile}
          medications={data.medications}
          events={data.events}
          tasks={data.tasks}
          habits={data.habits}
          habitLogs={data.habitLogs}
          waterLogs={data.waterLogs}
          finance={data.finance}
        />
      )}

      {section === 'plans' && <PlansView profile={data.profile} />}

      {section === 'settings' && (
        <SettingsView
          profile={data.profile}
          medications={data.medications}
          medicationLogs={data.medicationLogs}
          events={data.events}
          tasks={data.tasks}
          habits={data.habits}
          finance={data.finance}
          notes={data.notes}
          onUpdateSettings={data.updateProfileSettings}
          onTestAlarmModal={() => {
            playAlarmSound(data.profile?.alarmSound || 'sereno', data.profile?.alarmVolume ?? 0.75);
            setActiveAlarm({
              key: `test-${Date.now()}`,
              isTest: true,
              scheduledDate: getLocalDateStr(),
              scheduledTime: getLocalTimeStr(),
              medication: {
                id: 'test',
                ownerId: data.user!.uid,
                name: 'Exemplo de lembrete',
                dosage: 'Conforme cadastro',
                frequencyType: 'once',
                scheduleTimes: [getLocalTimeStr()],
                startDate: getLocalDateStr(),
                color: 'teal',
                active: true,
              },
            });
          }}
          onDeleteAccount={data.deleteAccountAndData}
        />
      )}

      {activeAlarm && (
        <AlarmModal
          alarm={activeAlarm}
          onCloseTest={() => setActiveAlarm(null)}
          onTaken={async (notes) => {
            await data.recordMedicationLog({
              medication: activeAlarm.medication,
              scheduledDate: activeAlarm.scheduledDate,
              scheduledTime: activeAlarm.scheduledTime,
              status: 'taken',
              notes,
              existingLogId: activeAlarm.existingLogId,
            });
            setActiveAlarm(null);
          }}
          onSnooze={async (minutes) => {
            await data.recordMedicationLog({
              medication: activeAlarm.medication,
              scheduledDate: activeAlarm.scheduledDate,
              scheduledTime: activeAlarm.scheduledTime,
              status: 'snoozed',
              snoozeMinutes: minutes,
              existingLogId: activeAlarm.existingLogId,
            });
            setActiveAlarm(null);
          }}
          onMissed={async (notes) => {
            await data.recordMedicationLog({
              medication: activeAlarm.medication,
              scheduledDate: activeAlarm.scheduledDate,
              scheduledTime: activeAlarm.scheduledTime,
              status: 'missed',
              notes,
              existingLogId: activeAlarm.existingLogId,
            });
            setActiveAlarm(null);
          }}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
