import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CalendarEvent,
  FinanceEntry,
  Habit,
  Medication,
  MedicationLog,
  NoteItem,
  TaskItem,
  UserProfile,
} from '../types/routine';
import { CATEGORY_LABELS, TASK_STATUS_LABELS } from '../types/routine';
import { formatCurrencyBrl, formatDatePtBr } from './schedule';

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export function exportMedicationHistoryCsv(logs: MedicationLog[]) {
  const header = ['Data', 'Horário Programado', 'Medicamento', 'Dosagem', 'Situação', 'Confirmação', 'Observações'];
  const statusMap = {
    taken: 'Confirmado (tomado)',
    snoozed: 'Adiado',
    missed: 'Registrado como não tomado',
  };
  const rows = logs.map((l) => [
    formatDatePtBr(l.scheduledDate),
    l.scheduledTime,
    l.medicationName,
    l.dosage || '',
    statusMap[l.status] || l.status,
    l.confirmedAt || '',
    l.notes || '',
  ]);
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\n');
  triggerDownload(csv, 'historico-medicacoes-minha-rotina.csv', 'text/csv;charset=utf-8');
}

export function exportAgendaCsv(events: CalendarEvent[], tasks: TaskItem[]) {
  const header = ['Tipo', 'Data', 'Horário', 'Título', 'Categoria', 'Status/Local'];
  const rows = [
    ...events.map((e) => [
      'Compromisso',
      formatDatePtBr(e.date),
      `${e.startTime} - ${e.endTime}`,
      e.title,
      CATEGORY_LABELS[e.category],
      e.location || '',
    ]),
    ...tasks.map((t) => [
      'Tarefa',
      formatDatePtBr(t.dueDate),
      t.dueTime || '--:--',
      t.title,
      CATEGORY_LABELS[t.category],
      TASK_STATUS_LABELS[t.status],
    ]),
  ];
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\n');
  triggerDownload(csv, 'agenda-tarefas-minha-rotina.csv', 'text/csv;charset=utf-8');
}

export function exportMedicationHistoryPdf(logs: MedicationLog[], userName: string) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Minha Rotina+ — Histórico de Medicações', 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(80);
  doc.text(`Usuário: ${userName}  ·  Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 25);
  doc.text('Nota: Ausência de registro não significa que a medicação não foi tomada.', 14, 31);

  const statusMap = {
    taken: 'Confirmado',
    snoozed: 'Adiado',
    missed: 'Não tomado',
  };

  autoTable(doc, {
    startY: 37,
    head: [['Data', 'Hora', 'Medicamento', 'Dosagem', 'Situação', 'Confirmado às']],
    body: logs.map((l) => [
      formatDatePtBr(l.scheduledDate),
      l.scheduledTime,
      l.medicationName,
      l.dosage || '—',
      statusMap[l.status] || l.status,
      l.confirmedAt ? new Date(l.confirmedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—',
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [15, 118, 110] },
  });

  doc.save('historico-medicacoes-minha-rotina.pdf');
}

export function exportAgendaPdf(events: CalendarEvent[], tasks: TaskItem[], finance: FinanceEntry[], userName: string) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Minha Rotina+ — Resumo de Agenda e Tarefas', 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(80);
  doc.text(`Usuário: ${userName}  ·  Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [['Data', 'Horário', 'Compromisso', 'Categoria', 'Local']],
    body: events.slice(0, 80).map((e) => [
      formatDatePtBr(e.date),
      `${e.startTime}-${e.endTime}`,
      e.title,
      CATEGORY_LABELS[e.category],
      e.location || '—',
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [15, 118, 110] },
  });

  const afterEventsY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 70;
  autoTable(doc, {
    startY: afterEventsY + 10,
    head: [['Prazo', 'Tarefa', 'Categoria', 'Status']],
    body: tasks.slice(0, 80).map((t) => [
      formatDatePtBr(t.dueDate),
      t.title,
      CATEGORY_LABELS[t.category],
      TASK_STATUS_LABELS[t.status],
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  if (finance.length > 0) {
    const afterTasksY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    autoTable(doc, {
      startY: afterTasksY + 10,
      head: [['Data', 'Tipo', 'Descrição', 'Valor', 'Status']],
      body: finance.slice(0, 40).map((f) => [
        formatDatePtBr(f.date),
        f.type === 'receita' ? 'Receita' : 'Despesa',
        f.title,
        formatCurrencyBrl(f.amount),
        f.status,
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [15, 118, 110] },
    });
  }

  doc.save('agenda-completa-minha-rotina.pdf');
}

export function exportFullBackupJson(payload: {
  profile: UserProfile | null;
  medications: Medication[];
  medicationLogs: MedicationLog[];
  events: CalendarEvent[];
  tasks: TaskItem[];
  habits: Habit[];
  finance: FinanceEntry[];
  notes: NoteItem[];
}) {
  const safeExport = {
    app: 'Minha Rotina+',
    exportedAt: new Date().toISOString(),
    ...payload,
  };
  triggerDownload(
    JSON.stringify(safeExport, null, 2),
    `backup-minha-rotina-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json;charset=utf-8',
  );
}
