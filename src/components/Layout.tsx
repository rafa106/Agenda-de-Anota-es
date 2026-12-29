import React, { useState } from 'react';
import {
  Bot,
  Calendar,
  CalendarDays,
  CheckSquare,
  Crown,
  Download,
  Droplets,
  History,
  Home,
  Menu,
  Moon,
  NotebookPen,
  Pill,
  Repeat,
  Settings,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { AppSection, UserProfile } from '../types/routine';

interface LayoutProps {
  active: AppSection;
  onNavigate: (s: AppSection) => void;
  profile: UserProfile | null;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const SECTION_TITLES: Record<AppSection, string> = {
  dashboard: 'Início',
  medications: 'Minhas Medicações',
  history: 'Histórico de Medicações',
  agenda: 'Agenda',
  tasks: 'Tarefas',
  habits: 'Hábitos e Rotinas',
  hydration: 'Hidratação',
  finance: 'Financeiro Pessoal',
  notes: 'Listas e Anotações',
  calendar: 'Calendário Inteligente',
  assistant: 'Assistente Pessoal',
  plans: 'Planos e Assinatura',
  settings: 'Configurações',
};

interface NavItem {
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Início', icon: Home },
  { id: 'medications', label: 'Medicações', icon: Pill },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
  { id: 'calendar', label: 'Calendário', icon: Calendar },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'history', label: 'Histórico', icon: History },
  { id: 'habits', label: 'Hábitos', icon: Repeat },
  { id: 'hydration', label: 'Água', icon: Droplets },
  { id: 'finance', label: 'Financeiro', icon: Wallet },
  { id: 'notes', label: 'Anotações', icon: NotebookPen },
  { id: 'assistant', label: 'Assistente IA', icon: Bot },
];

const ACCOUNT_NAV: NavItem[] = [
  { id: 'plans', label: 'Planos', icon: Crown },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({
  active,
  onNavigate,
  profile,
  onToggleTheme,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const handleSelect = (id: AppSection) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const renderInstallButton = (compact = false) => {
    if (isInstalled) return null;
    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 font-medium hover:bg-[#D1EBE5] dark:hover:bg-teal-900/60 transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'h-10 px-3 text-xs' : 'w-full h-11 px-3.5 text-xs'
          }`}
        >
          <Download className="h-4 w-4" />
          Instalar app
        </button>
      );
    }
    if (isIOS) {
      return (
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-[#14211E] dark:text-[#ECF2F0] font-medium hover:bg-[#F7F9F8] dark:hover:bg-[#1E2C29] transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'h-10 px-3 text-xs' : 'w-full h-11 px-3.5 text-xs'
          }`}
        >
          <Download className="h-4 w-4" />
          Instalar no iPhone
        </button>
      );
    }
    return null;
  };

  const navButtonClass = (id: AppSection) =>
    `w-full flex items-center gap-3 h-11 px-3 rounded-xl text-sm transition-colors whitespace-nowrap ${
      active === id
        ? 'bg-[#E6F4F1] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 font-semibold'
        : 'text-[#526460] dark:text-[#93ABA6] hover:bg-[#F0F4F2] dark:hover:bg-[#1B2825] hover:text-[#14211E] dark:hover:text-[#ECF2F0] font-medium'
    }`;

  return (
    <div className="min-h-screen bg-[#F7F9F8] dark:bg-[#0E1514] text-[#14211E] dark:text-[#ECF2F0] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E2E8E5] dark:border-[#233330] bg-white dark:bg-[#15201E] h-screen sticky top-0">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-[#E2E8E5] dark:border-[#233330] shrink-0">
          <img src="/icon.svg" alt="Minha Rotina+" className="h-8 w-8 rounded-lg shrink-0" />
          <span className="text-base font-bold tracking-tight text-[#14211E] dark:text-[#ECF2F0] whitespace-nowrap">
            Minha Rotina+
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={navButtonClass(item.id)}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#233330] space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-[#70837E] dark:text-[#7E9691]">
              Organização
            </p>
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={navButtonClass(item.id)}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#233330] space-y-1">
            {ACCOUNT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={navButtonClass(item.id)}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-[#E2E8E5] dark:border-[#233330] space-y-2.5 shrink-0">
          {renderInstallButton(false)}
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate text-[#14211E] dark:text-[#ECF2F0]">
                {profile?.displayName || 'Minha conta'}
              </p>
              <p className="text-xs text-[#526460] dark:text-[#93ABA6] truncate">
                {profile?.plan === 'premium' ? 'Plano Premium' : 'Plano Gratuito'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={profile?.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              className="h-9 w-9 rounded-lg border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center text-[#526460] dark:text-[#93ABA6] hover:text-[#14211E] dark:hover:text-[#ECF2F0] shrink-0"
            >
              {profile?.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar (compact <=56px on mobile to respect 15% sticky cap) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/90 dark:bg-[#15201E]/90 backdrop-blur-md border-b border-[#E2E8E5] dark:border-[#233330] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden h-10 w-10 rounded-xl flex items-center justify-center text-[#14211E] dark:text-[#ECF2F0] hover:bg-[#F0F4F2] dark:hover:bg-[#1B2825] shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#14211E] dark:text-[#ECF2F0] truncate">
              {SECTION_TITLES[active]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">{renderInstallButton(true)}</div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={profile?.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              className="h-10 w-10 rounded-xl border border-[#E2E8E5] dark:border-[#233330] flex items-center justify-center text-[#526460] dark:text-[#93ABA6] hover:text-[#14211E] dark:hover:text-[#ECF2F0] shrink-0 lg:hidden"
            >
              {profile?.theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className="hidden sm:inline-flex items-center h-10 px-3.5 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-xs font-medium text-[#14211E] dark:text-[#ECF2F0] hover:bg-[#F0F4F2] dark:hover:bg-[#1B2825] transition-colors whitespace-nowrap shrink-0"
            >
              Minha conta
            </button>
          </div>
        </header>

        {!isOnline && (
          <div className="bg-amber-600 text-white text-xs font-medium px-4 py-2 text-center">
            Sem conexão com a internet — exibindo dados salvos localmente.
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Navegação principal"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#15201E]/95 backdrop-blur-md border-t border-[#E2E8E5] dark:border-[#233330] grid grid-cols-5 items-center"
      >
        {[
          { id: 'dashboard' as AppSection, label: 'Início', icon: Home },
          { id: 'medications' as AppSection, label: 'Remédios', icon: Pill },
          { id: 'agenda' as AppSection, label: 'Agenda', icon: CalendarDays },
          { id: 'tasks' as AppSection, label: 'Tarefas', icon: CheckSquare },
        ].map((item) => {
          const Icon = item.icon;
          const isCurrent = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isCurrent
                  ? 'text-[#0F766E] dark:text-teal-300'
                  : 'text-[#526460] dark:text-[#93ABA6]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#526460] dark:text-[#93ABA6]"
        >
          <Menu className="h-5 w-5" />
          <span>Mais</span>
        </button>
      </nav>

      {/* Mobile Drawer Sheet */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0E1514]/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#15201E] h-full flex flex-col border-r border-[#E2E8E5] dark:border-[#233330]">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#E2E8E5] dark:border-[#233330]">
              <div className="flex items-center gap-2">
                <img src="/icon.svg" alt="Minha Rotina+" className="h-7 w-7 rounded-lg" />
                <span className="font-bold text-sm text-[#14211E] dark:text-[#ECF2F0]">
                  Minha Rotina+
                </span>
              </div>
              <button
                type="button"
                aria-label="Fechar menu"
                onClick={() => setDrawerOpen(false)}
                className="h-10 w-10 rounded-xl flex items-center justify-center text-[#526460] dark:text-[#93ABA6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div className="space-y-1">
                {[...PRIMARY_NAV, ...SECONDARY_NAV, ...ACCOUNT_NAV].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={navButtonClass(item.id)}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              {renderInstallButton(false)}
            </div>
          </div>
        </div>
      )}

      {/* iOS Safari install guide */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1514]/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] p-6">
            <h3 className="text-lg font-semibold text-[#14211E] dark:text-[#ECF2F0]">
              Instalar no iPhone ou iPad
            </h3>
            <p className="mt-2.5 text-sm text-[#526460] dark:text-[#93ABA6] leading-relaxed">
              1. No Safari, toque no botão <strong>Compartilhar</strong>.<br />
              2. Role para baixo e selecione <strong>Adicionar à Tela de Início</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full h-11 rounded-xl bg-[#0F766E] text-white text-sm font-medium"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
