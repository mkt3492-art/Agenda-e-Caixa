import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Transaction, TransactionType } from '../types';
import { formatBRLInput, getTodayISO, parseBRLToCents } from '../lib/format';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, WITHDRAWAL_CATEGORIES } from '../lib/seedData';

export interface TransactionPrefill {
  tipo: TransactionType;
  categoria?: string;
  descricao?: string;
  valorCents?: number;
  observacoes?: string;
}

interface TransactionModalProps {
  open: boolean;
  editingTx: Transaction | null;
  prefill?: TransactionPrefill | null;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id' | 'criadoEm'> & { id?: string }) => void;
  onDelete?: (txId: string) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  editingTx,
  prefill,
  onClose,
  onSave,
  onDelete,
}) => {
  const [tipo, setTipo] = useState<TransactionType>('gasto');
  const [categoria, setCategoria] = useState('Insumos');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState(getTodayISO());
  const [valorInput, setValorInput] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTx) {
      setTipo(editingTx.tipo);
      setCategoria(editingTx.categoria);
      setDescricao(editingTx.descricao);
      setData(editingTx.data);
      setValorInput(formatBRLInput(editingTx.valorCents));
      setObservacoes(editingTx.observacoes || '');
    } else if (prefill) {
      setTipo(prefill.tipo);
      const cats =
        prefill.tipo === 'gasto'
          ? EXPENSE_CATEGORIES
          : prefill.tipo === 'retirada'
            ? WITHDRAWAL_CATEGORIES
            : INCOME_CATEGORIES;
      setCategoria(prefill.categoria || cats[0]);
      setDescricao(prefill.descricao || '');
      setData(getTodayISO());
      setValorInput(prefill.valorCents ? formatBRLInput(prefill.valorCents) : '');
      setObservacoes(prefill.observacoes || '');
    } else {
      setTipo('gasto');
      setCategoria(EXPENSE_CATEGORIES[0]);
      setDescricao('');
      setData(getTodayISO());
      setValorInput('');
      setObservacoes('');
    }
  }, [open, editingTx, prefill]);

  if (!open) return null;

  const categories =
    tipo === 'gasto'
      ? EXPENSE_CATEGORIES
      : tipo === 'retirada'
        ? WITHDRAWAL_CATEGORIES
        : INCOME_CATEGORIES;

  const handleChangeType = (next: TransactionType) => {
    setTipo(next);
    const nextCats =
      next === 'gasto'
        ? EXPENSE_CATEGORIES
        : next === 'retirada'
          ? WITHDRAWAL_CATEGORIES
          : INCOME_CATEGORIES;
    if (!nextCats.includes(categoria)) {
      setCategoria(nextCats[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const valorCents = parseBRLToCents(valorInput);
    if (!descricao.trim()) {
      setError('Descreva o lançamento (ex.: Papel fotográfico).');
      return;
    }
    if (valorCents === null || valorCents <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    onSave({
      id: editingTx?.id,
      tipo,
      categoria: categoria.trim() || categories[0],
      descricao: descricao.trim(),
      data: data || getTodayISO(),
      valorCents,
      observacoes: observacoes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2A1720]/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full sm:max-w-md max-h-[90vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#EADCE2] shadow-2xl animate-sheet-up">
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="w-10 h-1 rounded-full bg-[#E3D2DA]" />
        </div>

        <div className="px-5 py-4 flex items-center justify-between border-b border-[#EADCE2]">
          <h2 id="tx-modal-title" className="font-display text-lg font-semibold text-[#2A1720]">
            {editingTx ? 'Editar lançamento' : 'Novo lançamento no caixa'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6B535E] hover:bg-[#FAF7F8] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FCEEEF] text-[#9E2433] text-sm font-medium">
              {error}
            </div>
          )}

          {/* Tipo */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#FAF7F8] rounded-xl border border-[#EADCE2]">
            {([
              { id: 'gasto', label: 'Gasto' },
              { id: 'retirada', label: 'Retirada' },
              { id: 'entrada', label: 'Entrada' },
            ] as Array<{ id: TransactionType; label: string }>).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChangeType(item.id)}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  tipo === item.id
                    ? item.id === 'gasto'
                      ? 'bg-white text-[#9E2433] border border-[#EADCE2]'
                      : item.id === 'retirada'
                        ? 'bg-white text-[#9A5B0B] border border-[#EADCE2]'
                        : 'bg-white text-[#1F6E4A] border border-[#EADCE2]'
                    : 'text-[#6B535E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#6B535E] -mt-2">
            {tipo === 'gasto'
              ? 'Despesa do negócio — reduz o lucro recebido do mês.'
              : tipo === 'retirada'
                ? 'Dinheiro tirado para uso pessoal — explica a saída sem virar despesa.'
                : 'Valor recebido fora de uma encomenda.'}
          </p>

          {/* Categoria rápida */}
          <div>
            <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Categoria</label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoria(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    categoria === cat
                      ? 'bg-[#F6ECF0] border-[#7D2948] text-[#7D2948]'
                      : 'bg-white border-[#EADCE2] text-[#6B535E] hover:text-[#2A1720]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Descrição *</label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder={
                tipo === 'gasto'
                  ? 'Ex.: Papel fotográfico, fita banana...'
                  : tipo === 'retirada'
                    ? 'Ex.: Mercado / despesas de casa'
                    : 'Ex.: Taxa de entrega avulsa'
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Valor (R$) *</label>
              <input
                type="text"
                inputMode="decimal"
                value={valorInput}
                onChange={(e) => setValorInput(e.target.value)}
                placeholder="0,00"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Data</label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Observações</label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Detalhes extras (opcional)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            {editingTx && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingTx.id);
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl text-[#9E2433] hover:bg-[#FCEEEF] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Apagar
              </button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl border border-[#EADCE2] text-sm font-medium text-[#6B535E] hover:bg-[#FAF7F8] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#7D2948] hover:bg-[#642039] text-white text-sm font-medium cursor-pointer"
              >
                Salvar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
