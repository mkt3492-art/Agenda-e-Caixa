/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AppTab, Order, OrderPrefill, Transaction } from './types';
import { useAppState } from './hooks/useAppState';
import { computeReminders, getAvailableMonths } from './lib/calculations';
import { getMonthKey, getTodayISO } from './lib/format';
import { Shell } from './components/Shell';
import { DashboardView } from './components/DashboardView';
import { AgendaFilter, AgendaView } from './components/AgendaView';
import { PriceCalculatorView } from './components/PriceCalculatorView';
import { CaixaSubTab, CashflowView } from './components/CashflowView';
import { SpreadsheetView } from './components/SpreadsheetView';
import { SettingsView } from './components/SettingsView';
import { OrderModal } from './components/OrderModal';
import { TransactionModal, TransactionPrefill } from './components/TransactionModal';

export default function App() {
  const {
    state,
    toast,
    showToast,
    dismissToast,
    saveOrder,
    deleteOrder,
    toggleOrderFeito,
    toggleOrderEntregue,
    toggleOrderPago,
    setOrderPrice,
    saveTransaction,
    deleteTransaction,
    updateSupplyStock,
    saveSupply,
    deleteSupply,
    registerSupplyPurchase,
    updateSettings,
    updateRealBalance,
    markBackupDone,
    importBackupState,
    restoreDecemberSeed,
    clearAllData,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<AppTab>('inicio');
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey(getTodayISO()));
  const [agendaFilter, setAgendaFilter] = useState<AgendaFilter>('para_fazer');
  const [agendaKey, setAgendaKey] = useState(0);
  const [caixaSubTab, setCaixaSubTab] = useState<CaixaSubTab>('movimentacoes');
  const [caixaKey, setCaixaKey] = useState(0);

  // Modais
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [orderPrefill, setOrderPrefill] = useState<OrderPrefill | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txPrefill, setTxPrefill] = useState<TransactionPrefill | null>(null);

  const availableMonths = useMemo(
    () => getAvailableMonths(state.orders, state.transactions),
    [state.orders, state.transactions]
  );

  const reminders = useMemo(
    () => computeReminders(state.orders, state.supplies, getTodayISO()),
    [state.orders, state.supplies]
  );

  const pendingBadgeCount =
    reminders.overdue.length + reminders.today.length + reminders.unpriced.length;

  const handleNavigate = (tab: AppTab, opts?: { agendaFilter?: string; caixaSubTab?: string }) => {
    if (opts?.agendaFilter) {
      setAgendaFilter(opts.agendaFilter as AgendaFilter);
      setAgendaKey((k) => k + 1);
    }
    if (opts?.caixaSubTab) {
      setCaixaSubTab(opts.caixaSubTab as CaixaSubTab);
      setCaixaKey((k) => k + 1);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNewOrder = (prefill?: OrderPrefill | null) => {
    setEditingOrder(null);
    setOrderPrefill(prefill ?? null);
    setOrderModalOpen(true);
  };

  const openEditOrder = (order: Order) => {
    setEditingOrder(order);
    setOrderPrefill(null);
    setOrderModalOpen(true);
  };

  const handleDuplicateOrder = (order: Order) => {
    openNewOrder({
      produto: order.produto,
      bolo: order.bolo,
      valorCents: order.valorCents ?? state.settings.precosBase.simples['15'],
      urgente: order.urgente,
      observacoes: order.observacoes,
    });
  };

  const openNewTransaction = (prefill?: TransactionPrefill) => {
    setEditingTx(null);
    setTxPrefill(prefill ?? null);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxPrefill(null);
    setTxModalOpen(true);
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label, { tone: 'success' });
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(label, { tone: 'success' });
      } catch {
        showToast('Não foi possível copiar automaticamente.', { tone: 'error' });
      }
      document.body.removeChild(ta);
    }
  };

  return (
    <Shell
      activeTab={activeTab}
      onTabChange={(tab) => handleNavigate(tab)}
      selectedMonth={selectedMonth}
      availableMonths={availableMonths}
      onMonthChange={setSelectedMonth}
      onNewOrder={() => openNewOrder(null)}
      pendingCount={pendingBadgeCount}
      toast={toast}
      onDismissToast={dismissToast}
    >
      {activeTab === 'inicio' && (
        <DashboardView
          orders={state.orders}
          transactions={state.transactions}
          supplies={state.supplies}
          settings={state.settings}
          selectedMonth={selectedMonth}
          onNavigate={handleNavigate}
          onEditOrder={openEditOrder}
          onToggleFeito={toggleOrderFeito}
          onNewTransaction={openNewTransaction}
          onOpenRealBalance={() => handleNavigate('caixa', { caixaSubTab: 'conferencia' })}
        />
      )}

      {activeTab === 'agenda' && (
        <AgendaView
          key={agendaKey}
          orders={state.orders}
          initialFilter={agendaFilter}
          onEditOrder={openEditOrder}
          onDuplicateOrder={handleDuplicateOrder}
          onToggleFeito={toggleOrderFeito}
          onTogglePago={toggleOrderPago}
          onToggleEntregue={toggleOrderEntregue}
          onSetPrice={setOrderPrice}
          onCopyText={handleCopyText}
        />
      )}

      {activeTab === 'preco' && (
        <PriceCalculatorView
          settings={state.settings}
          onScheduleOrder={(prefill) => openNewOrder(prefill)}
          onCopyText={handleCopyText}
        />
      )}

      {activeTab === 'caixa' && (
        <CashflowView
          key={caixaKey}
          orders={state.orders}
          transactions={state.transactions}
          supplies={state.supplies}
          settings={state.settings}
          selectedMonth={selectedMonth}
          initialSubTab={caixaSubTab}
          onNewTransaction={openNewTransaction}
          onEditTransaction={openEditTransaction}
          onUpdateRealBalance={updateRealBalance}
          onUpdateSupplyStock={updateSupplyStock}
          onRegisterSupplyPurchase={registerSupplyPurchase}
          onSaveSupply={saveSupply}
          onDeleteSupply={deleteSupply}
        />
      )}

      {activeTab === 'planilha' && (
        <SpreadsheetView
          orders={state.orders}
          transactions={state.transactions}
          settings={state.settings}
          selectedMonth={selectedMonth}
          onEditOrder={openEditOrder}
          onEditTransaction={openEditTransaction}
          onCopyText={handleCopyText}
        />
      )}

      {activeTab === 'ajustes' && (
        <SettingsView
          state={state}
          orders={state.orders}
          onSaveSettings={updateSettings}
          onMarkBackupDone={markBackupDone}
          onImportBackup={importBackupState}
          onRestoreDecember={restoreDecemberSeed}
          onClearAll={clearAllData}
          onNotifyToast={(msg, tone) => showToast(msg, { tone })}
        />
      )}

      <OrderModal
        open={orderModalOpen}
        editingOrder={editingOrder}
        prefill={orderPrefill}
        settings={state.settings}
        onClose={() => setOrderModalOpen(false)}
        onSave={saveOrder}
        onDelete={deleteOrder}
      />

      <TransactionModal
        open={txModalOpen}
        editingTx={editingTx}
        prefill={txPrefill}
        onClose={() => setTxModalOpen(false)}
        onSave={saveTransaction}
        onDelete={deleteTransaction}
      />
    </Shell>
  );
}
