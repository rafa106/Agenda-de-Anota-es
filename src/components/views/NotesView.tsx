import React, { useMemo, useState } from 'react';
import { Pencil, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import {
  NOTE_CATEGORY_LABELS,
  type NoteCategory,
  type NoteItem,
} from '../../types/routine';

interface NotesViewProps {
  notes: NoteItem[];
  onSave: (
    input: Omit<NoteItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const NotesView: React.FC<NotesViewProps> = ({ notes, onSave, onDelete }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | NoteCategory>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('pessoal');
  const [pinned, setPinned] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => (catFilter === 'all' ? true : n.category === catFilter))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q),
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notes, search, catFilter]);

  const openNew = () => {
    setEditingId(undefined);
    setTitle('');
    setContent('');
    setCategory('compras');
    setPinned(false);
    setFormOpen(true);
  };

  const openEdit = (n: NoteItem) => {
    setEditingId(n.id);
    setTitle(n.title);
    setContent(n.content);
    setCategory(n.category);
    setPinned(n.pinned);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave(
      {
        title: title.trim(),
        content,
        category,
        pinned,
      },
      editingId,
    );
    setFormOpen(false);
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#70837E]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar anotações e listas..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-sm"
          />
        </div>
        <button
          type="button"
          onClick={openNew}
          className="h-11 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium inline-flex items-center gap-2 shrink-0 self-start"
        >
          <Plus className="h-4 w-4" />
          Nova anotação
        </button>
      </div>

      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#EAEFED] dark:bg-[#15201E] w-fit">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`h-8 px-3 rounded-lg text-xs font-medium ${
            catFilter === 'all' ? 'bg-white dark:bg-[#0E1514] shadow-xs' : 'text-[#526460]'
          }`}
        >
          Todas
        </button>
        {(Object.keys(NOTE_CATEGORY_LABELS) as NoteCategory[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setCatFilter(k)}
            className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap ${
              catFilter === k ? 'bg-white dark:bg-[#0E1514] shadow-xs' : 'text-[#526460]'
            }`}
          >
            {NOTE_CATEGORY_LABELS[k]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-10 text-center text-sm text-[#526460]">
          Nenhuma anotação encontrada.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((n) => (
            <article
              key={n.id}
              className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
                    {NOTE_CATEGORY_LABELS[n.category]}
                    {n.pinned ? ' · Fixada' : ''}
                  </p>
                  {n.pinned && <Pin className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-300 shrink-0" />}
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                  {n.title}
                </h3>
                <p className="mt-2 text-sm text-[#526460] dark:text-[#93ABA6] whitespace-pre-line line-clamp-6">
                  {n.content || 'Sem conteúdo.'}
                </p>
              </div>
              <div className="pt-3 border-t border-[#EAEFED] dark:border-[#233330] flex justify-end gap-1">
                <button
                  type="button"
                  aria-label="Editar anotação"
                  onClick={() => openEdit(n)}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-[#526460] hover:bg-[#EAEFED] dark:hover:bg-[#1E2C29]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Excluir anotação"
                  onClick={() => void onDelete(n.id)}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1514]/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-t-3xl sm:rounded-3xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAEFED] dark:border-[#233330]">
              <h3 className="text-lg font-semibold">
                {editingId ? 'Editar anotação' : 'Nova anotação'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} className="h-10 w-10 flex items-center justify-center">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Título *
                </label>
                <input
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Compras da semana"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Tipo
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NoteCategory)}
                  className="w-full h-11 px-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                >
                  {Object.entries(NOTE_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1">
                  Conteúdo ou itens da lista (um por linha)
                </label>
                <textarea
                  rows={6}
                  maxLength={4000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Escreva suas ideias, recados ou itens da lista..."
                  className="w-full p-3 rounded-xl bg-[#F7F9F8] dark:bg-[#0E1514] border border-[#E2E8E5] dark:border-[#233330] text-sm"
                />
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-sm">Fixar no topo</span>
              </label>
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
