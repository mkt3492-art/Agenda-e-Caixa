import React, { useState } from 'react';
import {
  Calculator,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Home,
  Plus,
  Settings,
  Undo2,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { AppTab } from '../types';
import { formatMonthLabel } from '../lib/format';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import { ToastMessage } from '../hooks/useAppState';

interface ShellProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  selectedMonth: string;
  availableMonths: string[];
  onMonthChange: (month: string) => void;
  onNewOrder: () => void;
  pendingCount: number;
  toast: ToastMessage | null;
  onDismissToast: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'inicio', label: 'Início', shortLabel: 'Início', icon: Home },
  { id: 'agenda', label: 'Agenda', shortLabel: 'Agenda', icon: CalendarDays },
  { id: 'preco', label: 'Preço', shortLabel: 'Preço', icon: Calculator },
  { id: 'caixa', label: 'Caixa', shortLabel: 'Caixa', icon: Wallet },
  { id: 'planilha', label: 'Planilha', shortLabel: 'Planilha', icon: FileSpreadsheet },
  { id: 'ajustes', label: 'Ajustes', shortLabel: 'Ajustes', icon: Settings },
];

const TAB_TITLES: Record<AppTab, string> = {
  inicio: 'Início',
  agenda: 'Agenda',
  preco: 'Calculadora de Preço',
  caixa: 'Caixa e Insumos',
  planilha: 'Planilha e Relatórios',
  ajustes: 'Ajustes e Backup',
};

const LOGO_SRC = '/assets/aistudio/WhatsApp_Image_2026-12-25_at_16.41.21_93b3d5a9.jpeg';

const BrandMark: React.FC = () => (
  <img
    src={LOGO_SRC}
    alt="Logo Rosa Flor de Papel"
    referrerPolicy="no-referrer"
    className="h-9 w-9 rounded-xl object-cover shrink-0 border border-[#EADCE2] bg-[#FCECE3]"
  />
);

export const Shell: React.FC<ShellProps> = ({
  activeTab,
  onTabChange,
  selectedMonth,
  availableMonths,
  onMonthChange,
  onNewOrder,
  pendingCount,
  toast,
  onDismissToast,
  children,
}) => {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const showMonthPicker = activeTab === 'inicio' || activeTab === 'caixa' || activeTab === 'planilha';

  const handleStepMonth = (delta: number) => {
    const idx = availableMonths.indexOf(selectedMonth);
    if (selectedMonth === 'todos') {
      onMonthChange(availableMonths[0] || '2026-12');
      return;
    }
    const nextIdx = idx - delta; // lista em ordem decrescente
    if (nextIdx >= 0 && nextIdx < availableMonths.length) {
      onMonthChange(availableMonths[nextIdx]);
    }
  };

  const canGoPrev = selectedMonth === 'todos' ? false : availableMonths.indexOf(selectedMonth) < availableMonths.length - 1;
  const canGoNext = selectedMonth === 'todos' ? true : availableMonths.indexOf(selectedMonth) > 0;

  return (
    <div className="min-h-screen bg-[#FAF7F8] text-[#2A1720] flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-[#EADCE2] z-30">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-[#EADCE2]">
          <BrandMark />
          <span className="font-display text-[17px] font-semibold tracking-tight text-[#2A1720] whitespace-nowrap truncate">
            Rosa Flor de Papel
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#F6ECF0] text-[#7D2948]'
                    : 'text-[#6B535E] hover:bg-[#FAF7F8] hover:text-[#2A1720]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#7D2948]' : 'text-[#8E7681]'}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'agenda' && pendingCount > 0 && (
                  <span className={`text-xs font-semibold tabular-nums ${active ? 'text-[#7D2948]' : 'text-[#9E2433]'}`}>
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EADCE2] space-y-2">
          {!isInstalled && (isInstallable || isIOS) && (
            <button
              onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#EADCE2] text-xs font-medium text-[#7D2948] hover:bg-[#F6ECF0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Instalar aplicativo</span>
            </button>
          )}
          <div className="px-2 text-xs text-[#8E7681] leading-relaxed">
            {isOnline ? 'Dados salvos neste aparelho' : 'Modo offline ativo'}
          </div>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Top Bar Desktop & Mobile */}
        <header className="sticky top-0 z-20 bg-[#FAF7F8]/95 backdrop-blur-md border-b border-[#EADCE2]">
          <div className="max-w-6xl mx-auto px-4 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4">
            {/* Esquerda: Marca no mobile / Título da página no desktop */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="lg:hidden flex items-center gap-2 min-w-0">
                <BrandMark />
                <span className="font-display text-base font-semibold tracking-tight text-[#2A1720] whitespace-nowrap truncate">
                  {activeTab === 'inicio' ? 'Rosa Flor' : TAB_TITLES[activeTab]}
                </span>
              </div>
              <h1 className="hidden lg:block font-display text-xl font-semibold tracking-tight text-[#2A1720] whitespace-nowrap">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>

            {/* Centro (Desktop): Seletor de mês quando aplicável */}
            {showMonthPicker && (
              <div className="hidden md:flex items-center gap-1 bg-white border border-[#EADCE2] rounded-xl px-1 py-1">
                <button
                  onClick={() => handleStepMonth(-1)}
                  disabled={!canGoPrev}
                  aria-label="Mês anterior"
                  className="p-1.5 rounded-lg text-[#6B535E] hover:bg-[#FAF7F8] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() =>
                    onMonthChange(selectedMonth === 'todos' ? availableMonths[0] || '2026-12' : 'todos')
                  }
                  className="px-3 py-1 text-sm font-medium text-[#2A1720] hover:text-[#7D2948] whitespace-nowrap cursor-pointer"
                  title="Clique para alternar entre o mês e todos os meses"
                >
                  {formatMonthLabel(selectedMonth)}
                </button>
                <button
                  onClick={() => handleStepMonth(1)}
                  disabled={!canGoNext}
                  aria-label="Próximo mês"
                  className="p-1.5 rounded-lg text-[#6B535E] hover:bg-[#FAF7F8] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Direita: Ação principal + Ajustes no mobile */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onTabChange('ajustes')}
                aria-label="Ajustes"
                className={`lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  activeTab === 'ajustes'
                    ? 'bg-[#F6ECF0] text-[#7D2948]'
                    : 'text-[#6B535E] hover:bg-white'
                }`}
              >
                <Settings className="h-5 w-5" />
              </button>
              <button
                onClick={onNewOrder}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#7D2948] hover:bg-[#642039] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Nova encomenda</span>
              </button>
            </div>
          </div>

          {/* Banner compacto offline (só aparece sem internet) */}
          {!isOnline && (
            <div className="bg-[#FDF4E6] border-t border-[#F0D9B5] px-4 py-1.5 text-xs text-[#9A5B0B] flex items-center justify-center gap-2">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>Sem internet — tudo continua salvo neste aparelho.</span>
            </div>
          )}
        </header>

        {/* Seletor de mês compacto no mobile */}
        {showMonthPicker && (
          <div className="md:hidden px-4 pt-3 pb-1 flex items-center justify-between gap-2">
            <button
              onClick={() => handleStepMonth(-1)}
              disabled={!canGoPrev}
              aria-label="Mês anterior"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white border border-[#EADCE2] text-[#6B535E] disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() =>
                onMonthChange(selectedMonth === 'todos' ? availableMonths[0] || '2026-12' : 'todos')
              }
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white border border-[#EADCE2] text-sm font-medium text-[#2A1720] whitespace-nowrap truncate"
            >
              {formatMonthLabel(selectedMonth)}
            </button>
            <button
              onClick={() => handleStepMonth(1)}
              disabled={!canGoNext}
              aria-label="Próximo mês"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white border border-[#EADCE2] text-[#6B535E] disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Área de conteúdo */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 pt-4 lg:pt-7 pb-28 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Botão flutuante + no mobile */}
      <button
        onClick={onNewOrder}
        aria-label="Nova encomenda"
        className="sm:hidden fixed right-4 bottom-20 z-30 h-14 w-14 rounded-2xl bg-[#7D2948] text-white flex items-center justify-center shadow-lg shadow-[#7D2948]/25 active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Bottom Tab Bar Mobile (5 abas na zona do polegar) */}
      <nav
        aria-label="Navegação inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EADCE2] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#7D2948]' : 'text-[#8E7681]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[11px] font-medium leading-none">{item.shortLabel}</span>
                {item.id === 'agenda' && pendingCount > 0 && (
                  <span className="absolute top-2 right-[22%] text-[10px] font-bold text-[#9E2433] tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast com suporte a desfazer */}
      {toast && (
        <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] animate-sheet-up">
          <div
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${
              toast.tone === 'error'
                ? 'bg-[#9E2433] text-white'
                : toast.tone === 'success'
                  ? 'bg-[#2A1720] text-white'
                  : 'bg-[#2A1720] text-white'
            }`}
          >
            <span className="truncate">{toast.text}</span>
            <div className="flex items-center gap-2 shrink-0">
              {toast.undo && (
                <button
                  onClick={() => {
                    toast.undo?.();
                    onDismissToast();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Desfazer
                </button>
              )}
              <button
                onClick={onDismissToast}
                aria-label="Fechar aviso"
                className="p-1 text-white/75 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guia de instalação iOS Safari */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2A1720]/40 p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 border border-[#EADCE2] shadow-xl animate-sheet-up">
            <h3 className="font-display text-lg font-semibold text-[#2A1720]">
              Instalar no iPhone ou iPad
            </h3>
            <p className="mt-2 text-sm text-[#6B535E] leading-relaxed">
              1. Toque no ícone de <strong>Compartilhar</strong> no Safari.<br />
              2. Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.<br />
              3. Pronto: o aplicativo abre em tela cheia e funciona mesmo offline.
            </p>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#7D2948] text-white text-sm font-medium hover:bg-[#642039] cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
