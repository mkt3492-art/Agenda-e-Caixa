import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Minus,
  PackagePlus,
  Plus,
  Scale,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppSettings, Order, SupplyItem, Transaction, TransactionType } from '../types';
import {
  computeCategoryBreakdown,
  computeMonthSummary,
  computeOverallCashCheck,
} from '../lib/calculations';
import {
  formatBRL,
  formatBRLInput,
  formatDateShort,
  getTodayISO,
  parseBRLToCents,
} from '../lib/format';
import { TransactionPrefill } from './TransactionModal';

export type CaixaSubTab = 'movimentacoes' | 'conferencia' | 'insumos';

interface CashflowViewProps {
  orders: Order[];
  transactions: Transaction[];
  supplies: SupplyItem[];
  settings: AppSettings;
  selectedMonth: string;
  initialSubTab?: CaixaSubTab;
  onNewTransaction: (prefill?: TransactionPrefill) => void;
  onEditTransaction: (tx: Transaction) => void;
  onUpdateRealBalance: (contaCents: number, dinheiroCents: number, data: string) => void;
  onUpdateSupplyStock: (supplyId: string, delta: number) => void;
  onRegisterSupplyPurchase: (supplyId: string, pacotes: number) => void;
  onSaveSupply: (item: Omit<SupplyItem, 'id' | 'atualizadoEm'> & { id?: string }) => void;
  onDeleteSupply: (supplyId: string) => void;
}

const CHART_COLORS = ['#7D2948', '#A85272', '#C7829B', '#9A5B0B', '#6B535E', '#D5B0BF'];

export const CashflowView: React.FC<CashflowViewProps> = ({
  orders,
  transactions,
  supplies,
  settings,
  selectedMonth,
  initialSubTab = 'movimentacoes',
  onNewTransaction,
  onEditTransaction,
  onUpdateRealBalance,
  onUpdateSupplyStock,
  onRegisterSupplyPurchase,
  onSaveSupply,
  onDeleteSupply,
}) => {
  const [subTab, setSubTab] = useState<CaixaSubTab>(initialSubTab);
  const [txFilter, setTxFilter] = useState<'todos' | TransactionType>('todos');

  // Estado da conferência de saldo real
  const [contaInput, setContaInput] = useState(formatBRLInput(settings.saldoReal.contaCents));
  const [dinheiroInput, setDinheiroInput] = useState(formatBRLInput(settings.saldoReal.dinheiroCents));
  const [dataConf, setDataConf] = useState(settings.saldoReal.dataConferencia || getTodayISO());

  // Estado para novo insumo
  const [showNewSupply, setShowNewSupply] = useState(false);
  const [supNome, setSupNome] = useState('');
  const [supUnidade, setSupUnidade] = useState('un');
  const [supQtdPacote, setSupQtdPacote] = useState('10');
  const [supPrecoPacote, setSupPrecoPacote] = useState('');
  const [supEstoqueAtual, setSupEstoqueAtual] = useState('0');
  const [supEstoqueMin, setSupEstoqueMin] = useState('5');

  const summary = computeMonthSummary(orders, transactions, settings, selectedMonth);
  const cashCheck = computeOverallCashCheck(orders, transactions, settings);

  const visibleTx = useMemo(() => {
    return summary.monthTransactions
      .filter((t) => (txFilter === 'todos' ? true : t.tipo === txFilter))
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [summary.monthTransactions, txFilter]);

  const expenseCategories = useMemo(
    () =>
      computeCategoryBreakdown(summary.monthTransactions, 'gasto').map((item) => ({
        name: item.categoria,
        value: item.valorCents / 100,
        valorCents: item.valorCents,
      })),
    [summary.monthTransactions]
  );

  const lowStockCount = supplies.filter((s) => s.estoqueAtual <= s.estoqueMinimo).length;

  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    const conta = parseBRLToCents(contaInput) ?? 0;
    const dinheiro = parseBRLToCents(dinheiroInput) ?? 0;
    onUpdateRealBalance(conta, dinheiro, dataConf || getTodayISO());
  };

  const handleAddSupply = (e: React.FormEvent) => {
    e.preventDefault();
    const preco = parseBRLToCents(supPrecoPacote);
    if (!supNome.trim() || preco === null || preco <= 0) return;
    onSaveSupply({
      nome: supNome.trim(),
      unidade: supUnidade.trim() || 'un',
      quantidadePacote: Math.max(1, Number(supQtdPacote) || 1),
      precoPacoteCents: preco,
      estoqueAtual: Math.max(0, Number(supEstoqueAtual) || 0),
      estoqueMinimo: Math.max(0, Number(supEstoqueMin) || 0),
    });
    setSupNome('');
    setSupPrecoPacote('');
    setSupEstoqueAtual('0');
    setShowNewSupply(false);
  };

  return (
    <div className="space-y-5">
      {/* Sub-abas */}
      <div className="flex items-center gap-1 p-1 bg-[#F2E9ED] rounded-xl w-full sm:w-fit">
        {([
          { id: 'movimentacoes', label: 'Movimentações' },
          { id: 'conferencia', label: 'Conferência' },
          {
            id: 'insumos',
            label: lowStockCount > 0 ? `Insumos (${lowStockCount})` : 'Insumos',
          },
        ] as Array<{ id: CaixaSubTab; label: string }>).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`flex-1 sm:flex-initial min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === tab.id ? 'bg-white text-[#7D2948] shadow-xs' : 'text-[#6B535E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'movimentacoes' && (
        <div className="space-y-5">
          {/* Ações rápidas */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onNewTransaction({ tipo: 'gasto' })}
              className="min-h-[48px] px-3 rounded-xl bg-white border border-[#EADCE2] hover:border-[#9E2433] text-[#9E2433] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowUpRight className="h-4 w-4 shrink-0" />
              <span>Gasto</span>
            </button>
            <button
              type="button"
              onClick={() => onNewTransaction({ tipo: 'retirada' })}
              className="min-h-[48px] px-3 rounded-xl bg-white border border-[#EADCE2] hover:border-[#9A5B0B] text-[#9A5B0B] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Wallet className="h-4 w-4 shrink-0" />
              <span>Retirada</span>
            </button>
            <button
              type="button"
              onClick={() => onNewTransaction({ tipo: 'entrada' })}
              className="min-h-[48px] px-3 rounded-xl bg-white border border-[#EADCE2] hover:border-[#1F6E4A] text-[#1F6E4A] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowDownLeft className="h-4 w-4 shrink-0" />
              <span>Entrada</span>
            </button>
          </div>

          {/* Resumo do período */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Gastos do período</div>
              <div className="mt-1 text-xl font-semibold text-[#9E2433] tabular-nums">
                {formatBRL(summary.totalGastosCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5">Reduz o lucro</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Retiradas pessoais</div>
              <div className="mt-1 text-xl font-semibold text-[#9A5B0B] tabular-nums">
                {formatBRL(summary.totalRetiradasCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5">Uso fora da empresa</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Entradas avulsas</div>
              <div className="mt-1 text-xl font-semibold text-[#1F6E4A] tabular-nums">
                {formatBRL(summary.totalEntradasAvulsasCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5">Fora de encomendas</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Caixa acumulado total</div>
              <div className="mt-1 text-xl font-semibold text-[#2A1720] tabular-nums">
                {formatBRL(cashCheck.saldoEsperadoCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5">Desde o início</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Lista de movimentações */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-[#EADCE2] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#EADCE2] flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#2A1720]">Lançamentos</h3>
                <div className="flex items-center gap-1">
                  {(['todos', 'gasto', 'retirada', 'entrada'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTxFilter(t)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        txFilter === t
                          ? 'bg-[#F6ECF0] text-[#7D2948]'
                          : 'text-[#6B535E] hover:text-[#2A1720]'
                      }`}
                    >
                      {t === 'todos' ? 'Todos' : t === 'gasto' ? 'Gastos' : t === 'retirada' ? 'Retiradas' : 'Entradas'}
                    </button>
                  ))}
                </div>
              </div>

              {visibleTx.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#6B535E]">
                  Nenhum lançamento neste filtro.
                </div>
              ) : (
                <div className="divide-y divide-[#F0E5EA]">
                  {visibleTx.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F8] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-[#6B535E]">
                          <span
                            className={`font-semibold ${
                              tx.tipo === 'gasto'
                                ? 'text-[#9E2433]'
                                : tx.tipo === 'retirada'
                                  ? 'text-[#9A5B0B]'
                                  : 'text-[#1F6E4A]'
                            }`}
                          >
                            {tx.tipo === 'gasto' ? 'Gasto' : tx.tipo === 'retirada' ? 'Retirada' : 'Entrada'}
                          </span>
                          <span aria-hidden="true" className="mx-1.5 text-[#CBB6BF]">·</span>
                          <span>{tx.categoria}</span>
                          <span aria-hidden="true" className="mx-1.5 text-[#CBB6BF]">·</span>
                          <span className="tabular-nums">{formatDateShort(tx.data)}</span>
                        </div>
                        <div className="text-sm font-medium text-[#2A1720] truncate mt-0.5">
                          {tx.descricao}
                        </div>
                      </div>
                      <div
                        className={`text-sm font-semibold tabular-nums shrink-0 ${
                          tx.tipo === 'entrada' ? 'text-[#1F6E4A]' : 'text-[#2A1720]'
                        }`}
                      >
                        {tx.tipo === 'entrada' ? '+' : '−'} {formatBRL(tx.valorCents)}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Para onde o dinheiro saiu */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-[#EADCE2] p-5">
              <h3 className="text-sm font-semibold text-[#2A1720]">Para onde o dinheiro saiu</h3>
              <p className="text-xs text-[#6B535E] mt-0.5 mb-4">Gastos agrupados por categoria</p>

              {expenseCategories.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6B535E]">
                  Registre gastos para visualizar a distribuição por categoria.
                </div>
              ) : (
                <>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={expenseCategories}
                        layout="vertical"
                        margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                      >
                        <XAxis type="number" hide />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={100}
                          tick={{ fill: '#6B535E', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(value) => formatBRL(Math.round(Number(value ?? 0) * 100))}
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1px solid #EADCE2',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
                          {expenseCategories.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#EADCE2] space-y-1.5">
                    {expenseCategories.map((c) => (
                      <div key={c.name} className="flex justify-between text-xs">
                        <span className="text-[#6B535E]">{c.name}</span>
                        <span className="font-semibold text-[#2A1720] tabular-nums">
                          {formatBRL(c.valorCents)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}

      {subTab === 'conferencia' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveBalance}
            className="lg:col-span-6 bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-[#2A1720] flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#7D2948]" />
                Informar saldo real
              </h3>
              <p className="text-xs text-[#6B535E] mt-1">
                Some o que está na conta (Pix / banco) com o dinheiro vivo em mãos.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6B535E] mb-1.5">
                  Saldo em conta / Pix (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={contaInput}
                  onChange={(e) => setContaInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] text-sm tabular-nums focus:outline-none focus:border-[#7D2948]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B535E] mb-1.5">
                  Dinheiro vivo (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={dinheiroInput}
                  onChange={(e) => setDinheiroInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] text-sm tabular-nums focus:outline-none focus:border-[#7D2948]"
                />
              </div>
            </div>

            <div className="max-w-xs">
              <label className="block text-xs font-medium text-[#6B535E] mb-1.5">
                Data da conferência
              </label>
              <input
                type="date"
                value={dataConf}
                onChange={(e) => setDataConf(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] text-sm tabular-nums focus:outline-none focus:border-[#7D2948]"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#7D2948] hover:bg-[#642039] text-white text-sm font-medium cursor-pointer"
            >
              Salvar saldo real
            </button>
          </form>

          <section className="lg:col-span-6 bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#2A1720]">Conta completa do saldo esperado</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B535E]">Recebido das encomendas</span>
                <span className="tabular-nums font-medium text-[#1F6E4A]">
                  + {formatBRL(cashCheck.totalRecebidoEncomendasCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B535E]">Entradas avulsas</span>
                <span className="tabular-nums font-medium text-[#1F6E4A]">
                  + {formatBRL(cashCheck.totalEntradasAvulsasCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B535E]">Gastos registrados</span>
                <span className="tabular-nums font-medium text-[#9E2433]">
                  − {formatBRL(cashCheck.totalGastosCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B535E]">Retiradas pessoais</span>
                <span className="tabular-nums font-medium text-[#9A5B0B]">
                  − {formatBRL(cashCheck.totalRetiradasCents)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-[#EADCE2] font-semibold text-[#2A1720]">
                <span>Saldo esperado</span>
                <span className="tabular-nums">{formatBRL(cashCheck.saldoEsperadoCents)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#2A1720]">
                <span>Saldo real informado</span>
                <span className="tabular-nums">{formatBRL(cashCheck.saldoRealCents)}</span>
              </div>
            </div>

            <div
              className={`rounded-xl p-4 mt-2 ${
                Math.abs(cashCheck.diferencaCents) >= 1
                  ? 'bg-[#FCEEEF] text-[#9E2433]'
                  : 'bg-[#ECF6F0] text-[#1F6E4A]'
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold">
                  {Math.abs(cashCheck.diferencaCents) >= 1 ? 'Diferença (real − esperado)' : 'Caixa conferido'}
                </span>
                <span className="text-lg font-bold tabular-nums">
                  {cashCheck.diferencaCents > 0 ? '+' : ''}
                  {formatBRL(cashCheck.diferencaCents)}
                </span>
              </div>
              {Math.abs(cashCheck.diferencaCents) >= 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onNewTransaction({
                      tipo: cashCheck.diferencaCents < 0 ? 'retirada' : 'entrada',
                      categoria: cashCheck.diferencaCents < 0 ? 'Retirada pessoal' : 'Ajuste de caixa',
                      descricao:
                        cashCheck.diferencaCents < 0
                          ? 'Ajuste de retirada não lançada'
                          : 'Entrada não identificada na conferência',
                      valorCents: Math.abs(cashCheck.diferencaCents),
                    })
                  }
                  className="mt-3 min-h-[38px] px-3.5 rounded-lg bg-white text-xs font-semibold text-[#9E2433] border border-[#EBC0C7] cursor-pointer"
                >
                  Registrar diferença no caixa
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {subTab === 'insumos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#2A1720]">Estoque rápido de insumos</h3>
              <p className="text-xs text-[#6B535E] mt-0.5">
                Preços de compra cadastrados da Rosa Flor de Papel. Ao registrar compra, o gasto entra sozinho no caixa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewSupply((v) => !v)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#7D2948] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PackagePlus className="h-4 w-4" />
              Novo insumo
            </button>
          </div>

          {showNewSupply && (
            <form
              onSubmit={handleAddSupply}
              className="bg-white rounded-2xl border border-[#EADCE2] p-4 grid grid-cols-2 sm:grid-cols-6 gap-3 items-end"
            >
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">Material</label>
                <input
                  type="text"
                  value={supNome}
                  onChange={(e) => setSupNome(e.target.value)}
                  placeholder="Ex.: Cola quente"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">Unidade</label>
                <input
                  type="text"
                  value={supUnidade}
                  onChange={(e) => setSupUnidade(e.target.value)}
                  placeholder="folhas, un, m"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">Qtd./pacote</label>
                <input
                  type="number"
                  min={1}
                  value={supQtdPacote}
                  onChange={(e) => setSupQtdPacote(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">Preço pacote</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={supPrecoPacote}
                  onChange={(e) => setSupPrecoPacote(e.target.value)}
                  placeholder="19,00"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-xl bg-[#7D2948] text-white text-xs font-semibold cursor-pointer"
              >
                Salvar
              </button>
              <div className="col-span-1">
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">Atual</label>
                <input
                  type="number"
                  min={0}
                  value={supEstoqueAtual}
                  onChange={(e) => setSupEstoqueAtual(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
              <div className="col-span-1">
                <label className="block text-[11px] font-medium text-[#6B535E] mb-1">Mínimo</label>
                <input
                  type="number"
                  min={0}
                  value={supEstoqueMin}
                  onChange={(e) => setSupEstoqueMin(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {supplies.map((s) => {
              const isLow = s.estoqueAtual <= s.estoqueMinimo;
              const unitCostCents =
                s.quantidadePacote > 0 ? Math.round(s.precoPacoteCents / s.quantidadePacote) : s.precoPacoteCents;
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-[#EADCE2] p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-[#2A1720]">{s.nome}</h4>
                        {isLow && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5B0B]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Baixo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B535E] mt-0.5 tabular-nums">
                        Pacote {s.quantidadePacote} {s.unidade}: {formatBRL(s.precoPacoteCents)} ·{' '}
                        {formatBRL(unitCostCents)}/{s.unidade === 'folhas' ? 'fl' : s.unidade}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSupply(s.id)}
                      aria-label={`Remover ${s.nome}`}
                      className="p-2 rounded-lg text-[#8E7681] hover:text-[#9E2433] hover:bg-[#FCEEEF] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F0E5EA]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateSupplyStock(s.id, -1)}
                        aria-label={`Diminuir ${s.nome}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#EADCE2] text-[#2A1720] hover:bg-[#FAF7F8] cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <div className="min-w-[66px] text-center">
                        <div className={`text-sm font-bold tabular-nums ${isLow ? 'text-[#9A5B0B]' : 'text-[#2A1720]'}`}>
                          {s.estoqueAtual} {s.unidade}
                        </div>
                        <div className="text-[10px] text-[#8E7681]">mín. {s.estoqueMinimo}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateSupplyStock(s.id, 1)}
                        aria-label={`Aumentar ${s.nome}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#EADCE2] text-[#2A1720] hover:bg-[#FAF7F8] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRegisterSupplyPurchase(s.id, 1)}
                      className="min-h-[38px] px-3 rounded-xl bg-[#F6ECF0] text-[#7D2948] hover:bg-[#EEDAE2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Compra (+Caixa)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
