import React, { useEffect, useState } from 'react';
import { Calculator, Trash2, X } from 'lucide-react';
import { AppSettings, CakeSize, Order, OrderPrefill, TopperType } from '../types';
import {
  formatBRL,
  formatBRLInput,
  formatCakeSize,
  formatTopperType,
  getTodayISO,
  parseBRLToCents,
} from '../lib/format';
import { getUnitPriceFromTable } from '../lib/calculations';

interface OrderModalProps {
  open: boolean;
  editingOrder: Order | null;
  prefill?: OrderPrefill | null;
  settings: AppSettings;
  onClose: () => void;
  onSave: (order: Omit<Order, 'id' | 'criadoEm' | 'atualizadoEm'> & { id?: string }) => void;
  onDelete?: (orderId: string) => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  open,
  editingOrder,
  prefill,
  settings,
  onClose,
  onSave,
  onDelete,
}) => {
  const [cliente, setCliente] = useState('');
  const [telefone, setTelefone] = useState('');
  const [produto, setProduto] = useState('');
  const [bolo, setBolo] = useState<CakeSize>('15');
  const [entregaData, setEntregaData] = useState(getTodayISO());
  const [entregaHora, setEntregaHora] = useState('14:00');
  const [valorInput, setValorInput] = useState('');
  const [recebidoInput, setRecebidoInput] = useState('');
  const [feito, setFeito] = useState(false);
  const [entregue, setEntregue] = useState(false);
  const [urgente, setUrgente] = useState(false);
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');
  const [showCalc, setShowCalc] = useState(false);
  const [calcTipo, setCalcTipo] = useState<TopperType>('simples');
  const [calcQty, setCalcQty] = useState(1);

  useEffect(() => {
    if (!open) return;
    setError('');
    setShowCalc(false);
    if (editingOrder) {
      setCliente(editingOrder.cliente);
      setTelefone(editingOrder.telefone || '');
      setProduto(editingOrder.produto);
      setBolo(editingOrder.bolo);
      setEntregaData(editingOrder.entregaData);
      setEntregaHora(editingOrder.entregaHora || '14:00');
      setValorInput(formatBRLInput(editingOrder.valorCents));
      setRecebidoInput(editingOrder.recebidoCents > 0 ? formatBRLInput(editingOrder.recebidoCents) : '');
      setFeito(editingOrder.feito);
      setEntregue(editingOrder.entregue);
      setUrgente(Boolean(editingOrder.urgente));
      setObservacoes(editingOrder.observacoes || '');
    } else if (prefill) {
      setCliente('');
      setTelefone('');
      setProduto(prefill.produto);
      setBolo(prefill.bolo);
      setEntregaData(getTodayISO());
      setEntregaHora('15:00');
      setValorInput(formatBRLInput(prefill.valorCents));
      setRecebidoInput(prefill.recebidoCents ? formatBRLInput(prefill.recebidoCents) : '');
      setFeito(false);
      setEntregue(false);
      setUrgente(Boolean(prefill.urgente));
      setObservacoes(prefill.observacoes || '');
    } else {
      setCliente('');
      setTelefone('');
      setProduto('');
      setBolo('15');
      setEntregaData(getTodayISO());
      setEntregaHora('14:00');
      setValorInput('');
      setRecebidoInput('');
      setFeito(false);
      setEntregue(false);
      setUrgente(false);
      setObservacoes('');
    }
  }, [open, editingOrder, prefill]);

  if (!open) return null;

  const valorCents = parseBRLToCents(valorInput);
  const recebidoCents = parseBRLToCents(recebidoInput) ?? 0;

  const calcUnit = getUnitPriceFromTable(calcTipo, bolo, settings);
  const calcBase = calcUnit * Math.max(1, calcQty);
  const calcFinal = urgente
    ? calcBase + Math.round((calcBase * settings.urgenciaPercentual) / 100)
    : calcBase;

  const applyQuickCalc = () => {
    setValorInput(formatBRLInput(calcFinal));
    if (!produto.trim()) {
      setProduto(
        calcQty > 1 ? `${calcQty}x ${formatTopperType(calcTipo)}` : formatTopperType(calcTipo)
      );
    }
    setShowCalc(false);
  };

  const applySignal = () => {
    if (valorCents === null) return;
    const signal = Math.round((valorCents * settings.sinalPercentual) / 100);
    setRecebidoInput(formatBRLInput(signal));
  };

  const applyPaidFull = () => {
    if (valorCents === null) return;
    setRecebidoInput(formatBRLInput(valorCents));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliente.trim()) {
      setError('Informe o nome da cliente.');
      return;
    }
    if (!produto.trim()) {
      setError('Informe o produto ou topo.');
      return;
    }
    if (!entregaData) {
      setError('Informe a data de entrega.');
      return;
    }
    onSave({
      id: editingOrder?.id,
      cliente: cliente.trim(),
      telefone: telefone.trim() || undefined,
      produto: produto.trim(),
      bolo,
      entregaData,
      entregaHora,
      valorCents,
      recebidoCents: Math.max(0, recebidoCents),
      feito,
      entregue,
      urgente,
      observacoes: observacoes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2A1720]/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#EADCE2] shadow-2xl animate-sheet-up">
        {/* Handle mobile */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="w-10 h-1 rounded-full bg-[#E3D2DA]" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-[#EADCE2]">
          <h2 id="order-modal-title" className="font-display text-lg font-semibold text-[#2A1720]">
            {editingOrder ? 'Editar encomenda' : 'Nova encomenda'}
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FCEEEF] text-[#9E2433] text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Cliente *</label>
              <input
                type="text"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Ex.: Sara, Camila..."
                autoFocus={!editingOrder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">WhatsApp (opcional)</label>
              <input
                type="tel"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(00) 90000-0000"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Produto / topo *</label>
            <input
              type="text"
              value={produto}
              onChange={(e) => setProduto(e.target.value)}
              placeholder="Ex.: Topo simples Jardim Encantado"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
            />
          </div>

          {/* Tamanho do bolo */}
          <div>
            <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Tamanho do bolo</label>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#FAF7F8] rounded-xl border border-[#EADCE2]">
              {(['15', '20', '25_30', 'unico'] as CakeSize[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setBolo(size)}
                  className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap px-1 ${
                    bolo === size
                      ? 'bg-white text-[#7D2948] shadow-xs border border-[#EADCE2]'
                      : 'text-[#6B535E] hover:text-[#2A1720]'
                  }`}
                >
                  {size === '15' ? '15 cm' : size === '20' ? '20 cm' : size === '25_30' ? '25/30' : 'Único'}
                </button>
              ))}
            </div>
          </div>

          {/* Data e hora */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Data de entrega *</label>
              <input
                type="date"
                value={entregaData}
                onChange={(e) => setEntregaData(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">Horário</label>
              <input
                type="time"
                value={entregaHora}
                onChange={(e) => setEntregaHora(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
              />
            </div>
          </div>

          {/* Atalho da calculadora dentro do formulário */}
          <div className="rounded-xl bg-[#FAF7F8] border border-[#EADCE2] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#6B535E]">
                Valor e recebimento
              </span>
              <button
                type="button"
                onClick={() => setShowCalc((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7D2948] hover:underline cursor-pointer"
              >
                <Calculator className="h-3.5 w-3.5" />
                {showCalc ? 'Fechar calculadora' : 'Calcular pela tabela 2027'}
              </button>
            </div>

            {showCalc && (
              <div className="mt-3 pt-3 border-t border-[#EADCE2] space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {(['simples', 'abc', 'impresso', 'nome_idade'] as TopperType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCalcTipo(t)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        calcTipo === t
                          ? 'bg-white border-[#7D2948] text-[#7D2948]'
                          : 'bg-white/60 border-[#EADCE2] text-[#6B535E]'
                      }`}
                    >
                      {formatTopperType(t)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#6B535E]">Qtd.</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={calcQty}
                      onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 h-9 px-2 rounded-lg border border-[#EADCE2] bg-white text-sm text-center tabular-nums"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-[#6B535E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={urgente}
                      onChange={(e) => setUrgente(e.target.checked)}
                      className="accent-[#7D2948] h-4 w-4"
                    />
                    Urgência (+{settings.urgenciaPercentual}%)
                  </label>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs text-[#6B535E]">
                    Sugerido ({formatCakeSize(bolo)}):{' '}
                    <strong className="text-[#2A1720] tabular-nums">{formatBRL(calcFinal)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={applyQuickCalc}
                    className="px-3 py-1.5 rounded-lg bg-[#7D2948] text-white text-xs font-medium cursor-pointer"
                  >
                    Aplicar valor
                  </button>
                </div>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">
                  Valor total (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={valorInput}
                  onChange={(e) => setValorInput(e.target.value)}
                  placeholder="Deixe vazio se pendente"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">
                  Já recebido / sinal (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={recebidoInput}
                  onChange={(e) => setRecebidoInput(e.target.value)}
                  placeholder="0,00"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948]"
                />
              </div>
            </div>

            {valorCents !== null && valorCents > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={applySignal}
                  className="px-2.5 py-1.5 rounded-lg border border-[#EADCE2] bg-white text-xs font-medium text-[#7D2948] hover:bg-[#F6ECF0] cursor-pointer"
                >
                  Sinal {settings.sinalPercentual}% ({formatBRL(Math.round((valorCents * settings.sinalPercentual) / 100))})
                </button>
                <button
                  type="button"
                  onClick={applyPaidFull}
                  className="px-2.5 py-1.5 rounded-lg border border-[#EADCE2] bg-white text-xs font-medium text-[#1F6E4A] hover:bg-[#ECF6F0] cursor-pointer"
                >
                  Pago total ({formatBRL(valorCents)})
                </button>
              </div>
            )}
          </div>

          {/* Marcadores */}
          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#EADCE2] bg-white text-xs font-medium text-[#2A1720] cursor-pointer">
              <input
                type="checkbox"
                checked={urgente}
                onChange={(e) => setUrgente(e.target.checked)}
                className="accent-[#7D2948] h-4 w-4"
              />
              Urgente (&lt; 48h)
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#EADCE2] bg-white text-xs font-medium text-[#2A1720] cursor-pointer">
              <input
                type="checkbox"
                checked={feito}
                onChange={(e) => setFeito(e.target.checked)}
                className="accent-[#1F6E4A] h-4 w-4"
              />
              Já feito
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#EADCE2] bg-white text-xs font-medium text-[#2A1720] cursor-pointer">
              <input
                type="checkbox"
                checked={entregue}
                onChange={(e) => setEntregue(e.target.checked)}
                className="accent-[#1F6E4A] h-4 w-4"
              />
              Já entregue
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B535E] mb-1.5">
              Observações (tema, cores, nome, idade)
            </label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex.: Nome Maria Luiza, 4 anos, tons rosé e dourado..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADCE2] bg-white text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/25 focus:border-[#7D2948] resize-none"
            />
          </div>

          {/* Ações */}
          <div className="pt-2 flex items-center justify-between gap-3">
            {editingOrder && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingOrder.id);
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
