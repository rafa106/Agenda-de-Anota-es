import { useCallback, useEffect, useState } from 'react';
import {
  deleteUser,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getLocalDateStr, getLocalTimeStr, sanitizeUrl } from '../lib/schedule';
import {
  LIMITS,
  type CalendarEvent,
  type FinanceEntry,
  type Habit,
  type HabitLog,
  type Medication,
  type MedicationLog,
  type MedicationLogStatus,
  type NoteItem,
  type TaskItem,
  type UserProfile,
  type WaterLog,
} from '../types/routine';

function trimTo(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function buildDefaultProfile(user: User): Omit<UserProfile, 'createdAt' | 'updatedAt'> {
  const safePhoto = sanitizeUrl(user.photoURL || '');
  const base: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
    uid: user.uid,
    displayName: trimTo(user.displayName || user.email?.split('@')[0] || 'Usuário', LIMITS.displayName) || 'Usuário',
    email: trimTo(user.email || 'usuario@minharotina.app', 160),
    theme: 'light',
    soundEnabled: true,
    alarmSound: 'sereno',
    alarmVolume: 0.75,
    repeatAlarmEnabled: false,
    repeatAlarmMinutes: 10,
    quietHoursEnabled: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    lockScreenPrivacy: true,
    waterGoalMl: 2000,
    waterCupMl: 250,
    waterReminderEnabled: false,
    waterReminderIntervalMin: 120,
    plan: 'free',
    billingCycle: 'none',
  };
  if (safePhoto) {
    base.photoUrl = safePhoto;
  }
  return base;
}

export function useRoutineData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [medicationLogs, setMedicationLogs] = useState<MedicationLog[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>([]);
  const [finance, setFinance] = useState<FinanceEntry[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setMedications([]);
        setMedicationLogs([]);
        setEvents([]);
        setTasks([]);
        setHabits([]);
        setHabitLogs([]);
        setWaterLogs([]);
        setFinance([]);
        setNotes([]);
      }
    });
    return unsub;
  }, []);

  // Ensure profile exists once authenticated & verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    let cancelled = false;

    const ensureProfile = async () => {
      const path = `users/${user.uid}`;
      try {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const def = buildDefaultProfile(user);
          await setDoc(ref, {
            ...def,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Erro ao inicializar perfil:', err);
        }
      }
    };

    void ensureProfile();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Attach scoped, bounded listeners for authenticated user
  const uid = user?.emailVerified ? user.uid : null;

  useEffect(() => {
    if (!authReady || !uid) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          }
          setDataLoading(false);
        },
        (err) => {
          setDataLoading(false);
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        },
      ),
    );

    const bindCol = <T,>(
      name: string,
      maxItems: number,
      setter: (items: T[]) => void,
    ) => {
      const colPath = `users/${uid}/${name}`;
      const q = query(collection(db, 'users', uid, name), limit(maxItems));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            const items = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<T, 'id'>),
            })) as T[];
            setter(items);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, colPath),
        ),
      );
    };

    bindCol<Medication>('medications', 100, setMedications);
    bindCol<MedicationLog>('medicationLogs', 250, setMedicationLogs);
    bindCol<CalendarEvent>('events', 200, setEvents);
    bindCol<TaskItem>('tasks', 200, setTasks);
    bindCol<Habit>('habits', 60, setHabits);
    bindCol<HabitLog>('habitLogs', 300, setHabitLogs);
    bindCol<WaterLog>('waterLogs', 150, setWaterLogs);
    bindCol<FinanceEntry>('finance', 200, setFinance);
    bindCol<NoteItem>('notes', 150, setNotes);

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid]);

  // Profile update
  const updateProfileSettings = useCallback(
    async (
      partial: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'photoUrl'
          | 'theme'
          | 'soundEnabled'
          | 'alarmSound'
          | 'alarmVolume'
          | 'repeatAlarmEnabled'
          | 'repeatAlarmMinutes'
          | 'quietHoursEnabled'
          | 'quietHoursStart'
          | 'quietHoursEnd'
          | 'lockScreenPrivacy'
          | 'waterGoalMl'
          | 'waterCupMl'
          | 'waterReminderEnabled'
          | 'waterReminderIntervalMin'
        >
      >,
    ) => {
      if (!uid) return;
      const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (partial.displayName !== undefined) {
        const clean = trimTo(partial.displayName, LIMITS.displayName);
        if (!clean) throw new Error('O nome não pode ficar vazio.');
        sanitized.displayName = clean;
      }
      if (partial.photoUrl !== undefined) {
        sanitized.photoUrl = sanitizeUrl(partial.photoUrl);
      }
      if (partial.theme !== undefined) sanitized.theme = partial.theme;
      if (partial.soundEnabled !== undefined) sanitized.soundEnabled = partial.soundEnabled;
      if (partial.alarmSound !== undefined) sanitized.alarmSound = partial.alarmSound;
      if (partial.alarmVolume !== undefined) {
        sanitized.alarmVolume = Math.min(1, Math.max(0, Number(partial.alarmVolume)));
      }
      if (partial.repeatAlarmEnabled !== undefined) sanitized.repeatAlarmEnabled = partial.repeatAlarmEnabled;
      if (partial.repeatAlarmMinutes !== undefined) {
        sanitized.repeatAlarmMinutes = Math.min(60, Math.max(1, Math.round(Number(partial.repeatAlarmMinutes))));
      }
      if (partial.quietHoursEnabled !== undefined) sanitized.quietHoursEnabled = partial.quietHoursEnabled;
      if (partial.quietHoursStart !== undefined) sanitized.quietHoursStart = partial.quietHoursStart;
      if (partial.quietHoursEnd !== undefined) sanitized.quietHoursEnd = partial.quietHoursEnd;
      if (partial.lockScreenPrivacy !== undefined) sanitized.lockScreenPrivacy = partial.lockScreenPrivacy;
      if (partial.waterGoalMl !== undefined) {
        sanitized.waterGoalMl = Math.min(10000, Math.max(250, Math.round(Number(partial.waterGoalMl))));
      }
      if (partial.waterCupMl !== undefined) {
        sanitized.waterCupMl = Math.min(2000, Math.max(50, Math.round(Number(partial.waterCupMl))));
      }
      if (partial.waterReminderEnabled !== undefined) sanitized.waterReminderEnabled = partial.waterReminderEnabled;
      if (partial.waterReminderIntervalMin !== undefined) {
        sanitized.waterReminderIntervalMin = Math.min(480, Math.max(15, Math.round(Number(partial.waterReminderIntervalMin))));
      }

      try {
        await updateDoc(doc(db, 'users', uid), sanitized);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid],
  );

  // Medications CRUD
  const saveMedication = useCallback(
    async (
      input: Omit<Medication, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!uid) return;
      const cleanTimes = input.scheduleTimes
        .map((t) => t.trim())
        .filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
        .slice(0, 8);
      if (cleanTimes.length === 0) {
        throw new Error('Informe ao menos um horário válido (HH:MM).');
      }
      const payload: Record<string, unknown> = {
        name: trimTo(input.name, LIMITS.medName),
        presentation: trimTo(input.presentation, LIMITS.medPresentation),
        dosage: trimTo(input.dosage, LIMITS.medDosage),
        frequencyType: input.frequencyType,
        scheduleTimes: cleanTimes,
        startDate: input.startDate,
        endDate: input.endDate && /^\d{4}-\d{2}-\d{2}$/.test(input.endDate) ? input.endDate : '',
        notes: trimTo(input.notes, LIMITS.medNotes),
        professionalName: trimTo(input.professionalName, LIMITS.medProfessional),
        color: input.color,
        imageUrl: sanitizeUrl(input.imageUrl),
        active: input.active,
        updatedAt: serverTimestamp(),
      };
      if (input.frequencyType === 'interval' && input.intervalHours) {
        payload.intervalHours = Math.min(168, Math.max(1, Number(input.intervalHours)));
      }
      if (input.frequencyType === 'weekdays' && input.weekDays) {
        payload.weekDays = input.weekDays.filter((d) => d >= 0 && d <= 6).slice(0, 7);
      }
      if (input.frequencyType === 'specific_dates' && input.specificDates) {
        payload.specificDates = input.specificDates
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
          .slice(0, 31);
      }

      const id = existingId || makeDocId('med');
      const path = `users/${uid}/medications/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'medications', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'medications', id), {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid],
  );

  const deleteMedication = useCallback(
    async (medId: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'medications', medId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/medications/${medId}`);
      }
    },
    [uid],
  );

  // Medication Logs (confirm taken, snoozed, missed)
  const recordMedicationLog = useCallback(
    async (params: {
      medication: Medication;
      scheduledDate: string;
      scheduledTime: string;
      status: MedicationLogStatus;
      snoozeMinutes?: number;
      notes?: string;
      existingLogId?: string;
    }) => {
      if (!uid) return;
      const nowIso = new Date().toISOString();
      const snoozeUntil =
        params.status === 'snoozed' && params.snoozeMinutes
          ? new Date(Date.now() + params.snoozeMinutes * 60_000).toISOString()
          : '';

      const id = params.existingLogId || `${params.medication.id}_${params.scheduledDate}_${params.scheduledTime.replace(':', '')}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const path = `users/${uid}/medicationLogs/${id}`;

      try {
        if (params.existingLogId) {
          await updateDoc(doc(db, 'users', uid, 'medicationLogs', id), {
            status: params.status,
            confirmedAt: params.status === 'taken' ? nowIso : '',
            snoozeUntil,
            notes: trimTo(params.notes, 400),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', uid, 'medicationLogs', id), {
            ownerId: uid,
            medicationId: params.medication.id,
            medicationName: trimTo(params.medication.name, LIMITS.medName),
            dosage: trimTo(params.medication.dosage, LIMITS.medDosage),
            scheduledDate: params.scheduledDate,
            scheduledTime: params.scheduledTime,
            status: params.status,
            confirmedAt: params.status === 'taken' ? nowIso : '',
            snoozeUntil,
            notes: trimTo(params.notes, 400),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, params.existingLogId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid],
  );

  // Events CRUD
  const saveEvent = useCallback(
    async (
      input: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!uid) return;
      const id = existingId || makeDocId('ev');
      const payload = {
        title: trimTo(input.title, LIMITS.eventTitle),
        description: trimTo(input.description, LIMITS.eventDescription),
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        location: trimTo(input.location, LIMITS.eventLocation),
        category: input.category,
        priority: input.priority,
        reminderMinutes: Math.min(1440, Math.max(0, Math.round(Number(input.reminderMinutes || 0)))),
        recurrence: input.recurrence,
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'events', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'events', id), {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}/events/${id}`);
      }
    },
    [uid],
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'events', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/events/${id}`);
      }
    },
    [uid],
  );

  // Tasks CRUD
  const saveTask = useCallback(
    async (
      input: Omit<TaskItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!uid) return;
      const id = existingId || makeDocId('tsk');
      const payload = {
        title: trimTo(input.title, LIMITS.taskTitle),
        description: trimTo(input.description, LIMITS.taskDescription),
        dueDate: input.dueDate,
        dueTime: input.dueTime && /^([01]\d|2[0-3]):[0-5]\d$/.test(input.dueTime) ? input.dueTime : '',
        priority: input.priority,
        category: input.category,
        status: input.status,
        recurring: Boolean(input.recurring),
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'tasks', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'tasks', id), {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}/tasks/${id}`);
      }
    },
    [uid],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'tasks', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/tasks/${id}`);
      }
    },
    [uid],
  );

  // Habits CRUD + daily toggle
  const saveHabit = useCallback(
    async (
      input: Omit<Habit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!uid) return;
      const id = existingId || makeDocId('hab');
      const payload = {
        title: trimTo(input.title, LIMITS.habitTitle),
        description: trimTo(input.description, LIMITS.habitDescription),
        goalType: input.goalType,
        targetPerPeriod: Math.min(14, Math.max(1, Math.round(Number(input.targetPerPeriod || 1)))),
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'habits', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'habits', id), {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}/habits/${id}`);
      }
    },
    [uid],
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'habits', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/habits/${id}`);
      }
    },
    [uid],
  );

  const toggleHabitDate = useCallback(
    async (habitId: string, date: string) => {
      if (!uid) return;
      const id = `${habitId}_${date}`.replace(/[^a-zA-Z0-9_-]/g, '');
      const existing = habitLogs.find((l) => l.id === id || (l.habitId === habitId && l.date === date));
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', uid, 'habitLogs', existing.id), {
            completed: !existing.completed,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', uid, 'habitLogs', id), {
            ownerId: uid,
            habitId,
            date,
            completed: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}/habitLogs/${id}`);
      }
    },
    [uid, habitLogs],
  );

  // Water logs
  const addWaterLog = useCallback(
    async (amountMl: number) => {
      if (!uid) return;
      const id = makeDocId('wat');
      const now = new Date();
      try {
        await setDoc(doc(db, 'users', uid, 'waterLogs', id), {
          ownerId: uid,
          date: getLocalDateStr(now),
          time: getLocalTimeStr(now),
          amountMl: Math.min(3000, Math.max(25, Math.round(amountMl))),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/waterLogs/${id}`);
      }
    },
    [uid],
  );

  const deleteWaterLog = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'waterLogs', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/waterLogs/${id}`);
      }
    },
    [uid],
  );

  // Finance CRUD
  const saveFinanceEntry = useCallback(
    async (
      input: Omit<FinanceEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!uid) return;
      const id = existingId || makeDocId('fin');
      const amount = Number(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Informe um valor maior que zero.');
      }
      const payload = {
        type: input.type,
        title: trimTo(input.title, LIMITS.financeTitle),
        amount: Math.min(100000000, Math.round(amount * 100) / 100),
        date: input.date,
        dueDate: input.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate) ? input.dueDate : '',
        status: input.status,
        category: trimTo(input.category, LIMITS.financeCategory) || 'Geral',
        notes: trimTo(input.notes, LIMITS.financeNotes),
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'finance', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'finance', id), {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}/finance/${id}`);
      }
    },
    [uid],
  );

  const deleteFinanceEntry = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'finance', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/finance/${id}`);
      }
    },
    [uid],
  );

  // Notes CRUD
  const saveNote = useCallback(
    async (
      input: Omit<NoteItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!uid) return;
      const id = existingId || makeDocId('not');
      const payload = {
        title: trimTo(input.title, LIMITS.noteTitle),
        content: trimTo(input.content, LIMITS.noteContent),
        category: input.category,
        pinned: Boolean(input.pinned),
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'notes', id), payload);
        } else {
          await setDoc(doc(db, 'users', uid, 'notes', id), {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}/notes/${id}`);
      }
    },
    [uid],
  );

  const deleteNote = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'users', uid, 'notes', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/notes/${id}`);
      }
    },
    [uid],
  );

  // Explicit user-triggered starter routine (strictly editable examples, NO medical prescriptions)
  const seedStarterRoutine = useCallback(async () => {
    if (!uid) return;
    const today = getLocalDateStr();
    const batch = writeBatch(db);

    const starterEvents = [
      { id: 'ev_cafe', title: 'Café da manhã tranquilo', date: today, startTime: '08:00', endTime: '08:30', category: 'pessoal', priority: 'media', recurrence: 'daily', reminderMinutes: 10 },
      { id: 'ev_almoco', title: 'Almoço', date: today, startTime: '12:00', endTime: '13:00', category: 'pessoal', priority: 'media', recurrence: 'daily', reminderMinutes: 0 },
      { id: 'ev_caminhada', title: 'Caminhada ao ar livre', date: today, startTime: '18:00', endTime: '18:45', category: 'saude', priority: 'media', recurrence: 'daily', reminderMinutes: 15 },
    ];
    for (const ev of starterEvents) {
      batch.set(doc(db, 'users', uid, 'events', ev.id), {
        ownerId: uid,
        ...ev,
        description: 'Exemplo editável da sua rotina diária.',
        location: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const starterHabits = [
      { id: 'hab_agua', title: 'Beber água regularmente', goalType: 'daily', targetPerPeriod: 1 },
      { id: 'hab_leitura', title: 'Ler por 20 minutos', goalType: 'daily', targetPerPeriod: 1 },
      { id: 'hab_dormir', title: 'Dormir no horário planejado', goalType: 'daily', targetPerPeriod: 1 },
    ];
    for (const hab of starterHabits) {
      batch.set(doc(db, 'users', uid, 'habits', hab.id), {
        ownerId: uid,
        ...hab,
        description: 'Meta pessoal editável.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'users', uid, 'tasks', 'tsk_organizar'), {
      ownerId: uid,
      title: 'Revisar compromissos da semana',
      description: 'Confira os horários importantes e ajuste lembretes se precisar.',
      dueDate: today,
      dueTime: '14:00',
      priority: 'media',
      category: 'pessoal',
      status: 'pendente',
      recurring: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  }, [uid]);

  // Full LGPD account & data deletion
  const deleteAccountAndData = useCallback(async () => {
    if (!user || !uid) return;
    const subcollections = [
      'medications',
      'medicationLogs',
      'events',
      'tasks',
      'habits',
      'habitLogs',
      'waterLogs',
      'finance',
      'notes',
    ];
    for (const colName of subcollections) {
      const snap = await getDocs(collection(db, 'users', uid, colName));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      if (!snap.empty) {
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid));
    await deleteUser(user);
  }, [user, uid]);

  return {
    user,
    authReady,
    dataLoading,
    profile,
    medications,
    medicationLogs,
    events,
    tasks,
    habits,
    habitLogs,
    waterLogs,
    finance,
    notes,
    updateProfileSettings,
    saveMedication,
    deleteMedication,
    recordMedicationLog,
    saveEvent,
    deleteEvent,
    saveTask,
    deleteTask,
    saveHabit,
    deleteHabit,
    toggleHabitDate,
    addWaterLog,
    deleteWaterLog,
    saveFinanceEntry,
    deleteFinanceEntry,
    saveNote,
    deleteNote,
    seedStarterRoutine,
    deleteAccountAndData,
  };
}
