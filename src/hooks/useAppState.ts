import { useCallback, useEffect, useState } from 'react';
import { AppSettings, AppState, Order, SupplyItem, Transaction } from '../types';
import { createEmptyState, createInitialSeedState, DEFAULT_SETTINGS, DEFAULT_SUPPLIES } from '../lib/seedData';
import { createId, getTodayISO, isOrderPaid } from '../lib/format';

const STORAGE_KEY = 'rosa_flor_papel_state_v1';

export interface ToastMessage {
  id: string;
  text: string;
  undo?: () => void;
  tone?: 'default' | 'success' | 'error';
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.transactions)) {
      return createInitialSeedState();
    }
    return {
      version: 1,
      orders: parsed.orders,
      transactions: parsed.transactions,
      supplies: Array.isArray(parsed.supplies) ? parsed.supplies : DEFAULT_SUPPLIES,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        potinhos: { ...DEFAULT_SETTINGS.potinhos, ...(parsed.settings?.potinhos || {}) },
        saldoReal: { ...DEFAULT_SETTINGS.saldoReal, ...(parsed.settings?.saldoReal || {}) },
        precosBase: {
          ...DEFAULT_SETTINGS.precosBase,
          ...(parsed.settings?.precosBase || {}),
          simples: {
            ...DEFAULT_SETTINGS.precosBase.simples,
            ...(parsed.settings?.precosBase?.simples || {}),
          },
          abc: {
            ...DEFAULT_SETTINGS.precosBase.abc,
            ...(parsed.settings?.precosBase?.abc || {}),
          },
        },
        estimativas: {
          ...DEFAULT_SETTINGS.estimativas,
          ...(parsed.settings?.estimativas || {}),
        },
      },
      seededDecember2026: Boolean(parsed.seededDecember2026),
      ultimoBackup: parsed.ultimoBackup,
    };
  } catch {
    return createInitialSeedState();
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Sem espaço no armazenamento local
    }
  }, [state]);

  const showToast = useCallback((text: string, opts?: { undo?: () => void; tone?: ToastMessage['tone'] }) => {
    const id = createId('toast');
    setToast({ id, text, undo: opts?.undo, tone: opts?.tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, opts?.undo ? 5000 : 3000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Orders CRUD
  const saveOrder = useCallback(
    (orderData: Omit<Order, 'id' | 'criadoEm' | 'atualizadoEm'> & { id?: string }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        if (orderData.id) {
          return {
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === orderData.id ? { ...o, ...orderData, id: o.id, atualizadoEm: now } : o
            ),
          };
        }
        const created: Order = {
          ...orderData,
          id: createId('ord'),
          criadoEm: now,
          atualizadoEm: now,
        };
        return { ...prev, orders: [created, ...prev.orders] };
      });
      showToast(orderData.id ? 'Encomenda atualizada.' : 'Encomenda agendada!', { tone: 'success' });
    },
    [showToast]
  );

  const deleteOrder = useCallback(
    (orderId: string) => {
      let removed: Order | undefined;
      setState((prev) => {
        removed = prev.orders.find((o) => o.id === orderId);
        return { ...prev, orders: prev.orders.filter((o) => o.id !== orderId) };
      });
      if (removed) {
        const snapshot = removed;
        showToast(`Encomenda de ${snapshot.cliente} apagada.`, {
          undo: () => {
            setState((prev) => ({ ...prev, orders: [snapshot, ...prev.orders] }));
          },
        });
      }
    },
    [showToast]
  );

  const toggleOrderFeito = useCallback(
    (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? { ...o, feito: !o.feito, atualizadoEm: new Date().toISOString() }
            : o
        ),
      }));
    },
    []
  );

  const toggleOrderEntregue = useCallback(
    (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                entregue: !o.entregue,
                feito: !o.entregue ? true : o.feito,
                atualizadoEm: new Date().toISOString(),
              }
            : o
        ),
      }));
    },
    []
  );

  const toggleOrderPago = useCallback(
    (orderId: string) => {
      setState((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target || target.valorCents === null) return prev;
        const alreadyPaid = isOrderPaid(target);
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  recebidoCents: alreadyPaid ? 0 : (o.valorCents ?? 0),
                  atualizadoEm: new Date().toISOString(),
                }
              : o
          ),
        };
      });
    },
    []
  );

  const setOrderPrice = useCallback(
    (orderId: string, valorCents: number) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? { ...o, valorCents, atualizadoEm: new Date().toISOString() }
            : o
        ),
      }));
      showToast('Valor definido na encomenda!', { tone: 'success' });
    },
    [showToast]
  );

  // Transactions CRUD
  const saveTransaction = useCallback(
    (txData: Omit<Transaction, 'id' | 'criadoEm'> & { id?: string }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        if (txData.id) {
          return {
            ...prev,
            transactions: prev.transactions.map((t) =>
              t.id === txData.id ? { ...t, ...txData, id: t.id } : t
            ),
          };
        }
        const created: Transaction = {
          ...txData,
          id: createId('tx'),
          criadoEm: now,
        };
        return { ...prev, transactions: [created, ...prev.transactions] };
      });
      showToast(txData.id ? 'Lançamento atualizado.' : 'Lançamento salvo no caixa!', { tone: 'success' });
    },
    [showToast]
  );

  const deleteTransaction = useCallback(
    (txId: string) => {
      let removed: Transaction | undefined;
      setState((prev) => {
        removed = prev.transactions.find((t) => t.id === txId);
        return { ...prev, transactions: prev.transactions.filter((t) => t.id !== txId) };
      });
      if (removed) {
        const snapshot = removed;
        showToast('Lançamento removido do caixa.', {
          undo: () => {
            setState((prev) => ({ ...prev, transactions: [snapshot, ...prev.transactions] }));
          },
        });
      }
    },
    [showToast]
  );

  // Supplies CRUD
  const updateSupplyStock = useCallback((supplyId: string, delta: number) => {
    const today = getTodayISO();
    setState((prev) => ({
      ...prev,
      supplies: prev.supplies.map((s) =>
        s.id === supplyId
          ? { ...s, estoqueAtual: Math.max(0, s.estoqueAtual + delta), atualizadoEm: today }
          : s
      ),
    }));
  }, []);

  const saveSupply = useCallback(
    (item: Omit<SupplyItem, 'id' | 'atualizadoEm'> & { id?: string }) => {
      const today = getTodayISO();
      setState((prev) => {
        if (item.id) {
          return {
            ...prev,
            supplies: prev.supplies.map((s) =>
              s.id === item.id ? { ...s, ...item, id: s.id, atualizadoEm: today } : s
            ),
          };
        }
        return {
          ...prev,
          supplies: [...prev.supplies, { ...item, id: createId('sup'), atualizadoEm: today }],
        };
      });
      showToast('Insumo salvo!', { tone: 'success' });
    },
    [showToast]
  );

  const deleteSupply = useCallback((supplyId: string) => {
    setState((prev) => ({ ...prev, supplies: prev.supplies.filter((s) => s.id !== supplyId) }));
    showToast('Insumo removido.');
  }, [showToast]);

  const registerSupplyPurchase = useCallback(
    (supplyId: string, pacotes: number) => {
      const today = getTodayISO();
      setState((prev) => {
        const sup = prev.supplies.find((s) => s.id === supplyId);
        if (!sup) return prev;
        const qtdAdd = Math.max(1, pacotes) * sup.quantidadePacote;
        const totalCents = Math.max(1, pacotes) * sup.precoPacoteCents;
        const newTx: Transaction = {
          id: createId('tx'),
          tipo: 'gasto',
          categoria: 'Insumos',
          descricao: `Compra: ${sup.nome} (${qtdAdd} ${sup.unidade})`,
          data: today,
          valorCents: totalCents,
          observacoes: 'Lançado automaticamente pelo controle de insumos',
          criadoEm: new Date().toISOString(),
        };
        return {
          ...prev,
          supplies: prev.supplies.map((s) =>
            s.id === supplyId
              ? { ...s, estoqueAtual: s.estoqueAtual + qtdAdd, atualizadoEm: today }
              : s
          ),
          transactions: [newTx, ...prev.transactions],
        };
      });
      showToast('Compra registrada no estoque e no caixa!', { tone: 'success' });
    },
    [showToast]
  );

  // Settings
  const updateSettings = useCallback(
    (next: AppSettings, toastMsg = 'Ajustes salvos!') => {
      setState((prev) => ({ ...prev, settings: next }));
      if (toastMsg) showToast(toastMsg, { tone: 'success' });
    },
    [showToast]
  );

  const updateRealBalance = useCallback(
    (contaCents: number, dinheiroCents: number, dataConferencia = getTodayISO()) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          saldoReal: { contaCents, dinheiroCents, dataConferencia },
        },
      }));
      showToast('Saldo real atualizado!', { tone: 'success' });
    },
    [showToast]
  );

  // Backup / Reset
  const markBackupDone = useCallback(() => {
    setState((prev) => ({ ...prev, ultimoBackup: new Date().toISOString() }));
  }, []);

  const importBackupState = useCallback(
    (incoming: unknown): boolean => {
      try {
        const parsed = incoming as Partial<AppState>;
        if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.transactions)) {
          showToast('Arquivo inválido. Use um backup JSON gerado pelo aplicativo.', { tone: 'error' });
          return false;
        }
        setState({
          version: 1,
          orders: parsed.orders,
          transactions: parsed.transactions,
          supplies: Array.isArray(parsed.supplies) ? parsed.supplies : DEFAULT_SUPPLIES,
          settings: {
            ...DEFAULT_SETTINGS,
            ...(parsed.settings || {}),
            potinhos: { ...DEFAULT_SETTINGS.potinhos, ...(parsed.settings?.potinhos || {}) },
            saldoReal: { ...DEFAULT_SETTINGS.saldoReal, ...(parsed.settings?.saldoReal || {}) },
            precosBase: {
              ...DEFAULT_SETTINGS.precosBase,
              ...(parsed.settings?.precosBase || {}),
              simples: {
                ...DEFAULT_SETTINGS.precosBase.simples,
                ...(parsed.settings?.precosBase?.simples || {}),
              },
              abc: {
                ...DEFAULT_SETTINGS.precosBase.abc,
                ...(parsed.settings?.precosBase?.abc || {}),
              },
            },
            estimativas: {
              ...DEFAULT_SETTINGS.estimativas,
              ...(parsed.settings?.estimativas || {}),
            },
          },
          seededDecember2026: Boolean(parsed.seededDecember2026),
          ultimoBackup: new Date().toISOString(),
        });
        showToast('Backup restaurado com sucesso!', { tone: 'success' });
        return true;
      } catch {
        showToast('Não foi possível ler o arquivo de backup.', { tone: 'error' });
        return false;
      }
    },
    [showToast]
  );

  const restoreDecemberSeed = useCallback(() => {
    setState(createInitialSeedState());
    showToast('Dados de dezembro de 2026 restaurados.', { tone: 'success' });
  }, [showToast]);

  const clearAllData = useCallback(() => {
    setState(createEmptyState());
    showToast('Registros limpos. Pronto para começar do zero.');
  }, [showToast]);

  return {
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
  };
}
