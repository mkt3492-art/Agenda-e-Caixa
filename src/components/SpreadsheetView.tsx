import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Copy, Download, Search } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppSettings, Order, Transaction } from '../types';
import {
  computeMonthSummary,
  computeTopClients,
  computeTopProducts,
} from '../lib/calculations';
import {
  exportMonthlyCSV,
  formatBRL,
  formatCakeSizeCompact,
  formatDateShort,
  formatMonthLabel,
  getOrderPendingCents,
  isOrderPaid,
} from '../lib/format';

interface SpreadsheetViewProps {
  orders: Order[];
  transactions: Transaction[];
  settings: AppSettings;
  selectedMonth: string;
  onEditOrder: (order: Order) => void;
  onEditTransaction: (tx: Transaction) => void;
  onCopyText: (text: string, label: string) => void;
}

type SortKey = 'data' | 'nome' | 'valor' | 'pendente';

export const SpreadsheetView: React.FC<SpreadsheetViewProps> = ({
  orders,
  transactions,
  settings,
  selectedMonth,
  onEditOrder,
  onEditTransaction,
  onCopyText,
}) => {
  const [subTab, setSubTab] = useState<'planilha' | 'relatorio'>('planilha');
  const [search, setSearch] = useState('');
  const [rowType, setRowType] = useState<'tudo' | 'encomendas' | 'caixa'>('tudo');
  const [sortKey, setSortKey] = useState<SortKey>('data');
  const [sortAsc, setSortAsc] = useState(false);

  const summary = computeMonthSummary(orders, transactions, settings, selectedMonth);
  const topClients = useMemo(() => computeTopClients(summary.monthOrders).slice(0, 8), [summary.monthOrders]);
  const topProducts = useMemo(() => computeTopProducts(summary.monthOrders), [summary.monthOrders]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: Array<
      | { kind: 'order'; id: string; data: string; nome: string; desc: string; bolo: string; valor: number | null; recebido: number; pendente: number; status: string; raw: Order }
      | { kind: 'tx'; id: string; data: string; nome: string; desc: string; bolo: string; valor: number; recebido: number; pendente: number; status: string; raw: Transaction }
    > = [];

    if (rowType === 'tudo' || rowType === 'encomendas') {
      for (const o of summary.monthOrders) {
        if (q && !`${o.cliente} ${o.produto} ${o.observacoes}`.toLowerCase().includes(q)) continue;
        const status = o.valorCents === null
          ? 'Sem valor'
          : isOrderPaid(o) && o.entregue
            ? 'Concluída'
            : isOrderPaid(o)
              ? 'Pago'
              : o.recebidoCents > 0
                ? 'Sinal pago'
                : 'Pendente';
        list.push({
          kind: 'order',
          id: o.id,
          data: o.entregaData,
          nome: o.cliente,
          desc: o.produto,
          bolo: formatCakeSizeCompact(o.bolo),
          valor: o.valorCents,
          recebido: o.recebidoCents,
          pendente: getOrderPendingCents(o),
          status,
          raw: o,
        });
      }
    }

    if (rowType === 'tudo' || rowType === 'caixa') {
      for (const t of summary.monthTransactions) {
        if (q && !`${t.categoria} ${t.descricao} ${t.observacoes}`.toLowerCase().includes(q)) continue;
        const status = t.tipo === 'gasto' ? 'Gasto' : t.tipo === 'retirada' ? 'Retirada' : 'Entrada avulsa';
        list.push({
          kind: 'tx',
          id: t.id,
          data: t.data,
          nome: t.categoria,
          desc: t.descricao,
          bolo: '—',
          valor: t.tipo === 'entrada' ? t.valorCents : -t.valorCents,
          recebido: t.tipo === 'entrada' ? t.valorCents : 0,
          pendente: 0,
          status,
          raw: t,
        });
      }
    }

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'data') cmp = a.data.localeCompare(b.data);
      else if (sortKey === 'nome') cmp = a.nome.localeCompare(b.nome, 'pt-BR');
      else if (sortKey === 'valor') cmp = (a.valor ?? -9999999) - (b.valor ?? -9999999);
      else cmp = a.pendente - b.pendente;
      return sortAsc ? cmp : -cmp;
    });
  }, [summary.monthOrders, summary.monthTransactions, rowType, search, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key === 'nome');
    }
  };

  const handleExportCSV = () => {
    exportMonthlyCSV(
      summary.monthOrders,
      summary.monthTransactions,
      formatMonthLabel(selectedMonth)
    );
  };

  const handleCopyMonthlyReport = () => {
    const lines = [
      `Fechamento — Rosa Flor de Papel (${formatMonthLabel(selectedMonth)})`,
      '',
      `Encomendas: ${summary.totalOrders} (${summary.pricedOrders} com valor, ${summary.unpricedOrders} sem valor)`,
      `Total vendido: ${formatBRL(summary.totalVendidoCents)}`,
      `Total recebido (encomendas + avulsos): ${formatBRL(summary.totalRecebidoGeralCents)}`,
      `Total a receber: ${formatBRL(summary.totalAReceberCents)}`,
      `Gastos do negócio: ${formatBRL(summary.totalGastosCents)}`,
      `Retiradas pessoais: ${formatBRL(summary.totalRetiradasCents)}`,
      `Lucro líquido recebido: ${formatBRL(summary.lucroRecebidoCents)}`,
      '',
      'Potinhos:',
      `- Salário (${settings.potinhos.salario}%): ${formatBRL(summary.potinhos.salarioCents)}`,
      `- Caixa (${settings.potinhos.caixa}%): ${formatBRL(summary.potinhos.caixaCents)}`,
      `- Investir (${settings.potinhos.investir}%): ${formatBRL(summary.potinhos.investirCents)}`,
      `Meta de salário: ${summary.metaProgressPct.toFixed(1).replace('.', ',')}% de ${formatBRL(settings.metaSalarioCents)}`,
    ];
    onCopyText(lines.join('\n'), 'Resumo de fechamento copiado!');
  };

  return (
    <div className="space-y-5">
      {/* Topo: alternador + Baixar CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F2E9ED] rounded-xl w-full sm:w-fit">
          <button
            type="button"
            onClick={() => setSubTab('planilha')}
            className={`flex-1 sm:flex-initial min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              subTab === 'planilha' ? 'bg-white text-[#7D2948] shadow-xs' : 'text-[#6B535E]'
            }`}
          >
            Planilha automática
          </button>
          <button
            type="button"
            onClick={() => setSubTab('relatorio')}
            className={`flex-1 sm:flex-initial min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              subTab === 'relatorio' ? 'bg-white text-[#7D2948] shadow-xs' : 'text-[#6B535E]'
            }`}
          >
            Fechamento do mês
          </button>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {subTab === 'relatorio' && (
            <button
              type="button"
              onClick={handleCopyMonthlyReport}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#EADCE2] bg-white hover:bg-[#FAF7F8] text-xs font-semibold text-[#2A1720] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
              Copiar resumo
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[40px] px-4 rounded-xl bg-[#7D2948] hover:bg-[#642039] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Baixar CSV
          </button>
        </div>
      </div>

      {subTab === 'planilha' ? (
        <div className="space-y-4">
          {/* Busca e filtros */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#8E7681] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por cliente, produto ou categoria..."
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white border border-[#EADCE2] text-sm focus:outline-none focus:border-[#7D2948]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['tudo', 'encomendas', 'caixa'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRowType(t)}
                  className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    rowType === t
                      ? 'bg-[#7D2948] border-[#7D2948] text-white'
                      : 'bg-white border-[#EADCE2] text-[#6B535E]'
                  }`}
                >
                  {t === 'tudo' ? 'Tudo' : t === 'encomendas' ? 'Encomendas' : 'Caixa'}
                </button>
              ))}
            </div>
          </div>

          {/* Totais da planilha */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-1 text-xs text-[#6B535E] tabular-nums">
            <span>
              <strong className="text-[#2A1720]">{rows.length}</strong> linhas
            </span>
            <span>
              Vendido: <strong className="text-[#2A1720]">{formatBRL(summary.totalVendidoCents)}</strong>
            </span>
            <span>
              Recebido: <strong className="text-[#1F6E4A]">{formatBRL(summary.totalRecebidoGeralCents)}</strong>
            </span>
            <span>
              A receber: <strong className="text-[#9A5B0B]">{formatBRL(summary.totalAReceberCents)}</strong>
            </span>
            <span>
              Gastos: <strong className="text-[#9E2433]">{formatBRL(summary.totalGastosCents)}</strong>
            </span>
          </div>

          {/* Tabela responsiva */}
          <section className="bg-white rounded-2xl border border-[#EADCE2] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#FAF7F8] text-left text-xs font-semibold text-[#6B535E] border-b border-[#EADCE2]">
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('data')}
                        className="inline-flex items-center gap-1 hover:text-[#2A1720] cursor-pointer"
                      >
                        Data <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('nome')}
                        className="inline-flex items-center gap-1 hover:text-[#2A1720] cursor-pointer"
                      >
                        Cliente / Cat. <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Descrição</th>
                    <th className="px-3 py-3 hidden md:table-cell">Bolo</th>
                    <th className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('valor')}
                        className="inline-flex items-center gap-1 hover:text-[#2A1720] cursor-pointer"
                      >
                        Valor <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right hidden sm:table-cell">Recebido</th>
                    <th className="px-4 py-3 text-right hidden md:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleSort('pendente')}
                        className="inline-flex items-center gap-1 hover:text-[#2A1720] cursor-pointer"
                      >
                        Falta <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E5EA]">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-sm text-[#6B535E]">
                        Nenhum registro encontrado neste período.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr
                        key={`${r.kind}_${r.id}`}
                        onClick={() =>
                          r.kind === 'order' ? onEditOrder(r.raw) : onEditTransaction(r.raw)
                        }
                        className="hover:bg-[#FAF7F8] cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-2.5 text-xs text-[#6B535E] tabular-nums whitespace-nowrap">
                          {formatDateShort(r.data)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#2A1720] whitespace-nowrap">
                          {r.nome}
                        </td>
                        <td className="px-4 py-2.5 text-[#6B535E] max-w-[240px] truncate">
                          {r.desc}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[#8E7681] hidden md:table-cell whitespace-nowrap">
                          {r.bolo}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-medium text-[#2A1720] whitespace-nowrap">
                          {r.valor === null ? (
                            <span className="text-xs text-[#9A5B0B]">—</span>
                          ) : (
                            <span className={r.valor < 0 ? 'text-[#9E2433]' : ''}>
                              {formatBRL(r.valor)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[#1F6E4A] hidden sm:table-cell whitespace-nowrap">
                          {r.recebido > 0 ? formatBRL(r.recebido) : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[#9A5B0B] hidden md:table-cell whitespace-nowrap">
                          {r.pendente > 0 ? formatBRL(r.pendente) : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              r.status === 'Sem valor' || r.status === 'Sinal pago' || r.status === 'Retirada'
                                ? 'text-[#9A5B0B]'
                                : r.status === 'Gasto' || r.status === 'Pendente'
                                  ? 'text-[#9E2433]'
                                  : 'text-[#1F6E4A]'
                            }
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        /* Relatório de Fechamento do Mês */
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Total vendido</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#2A1720] tabular-nums">
                {formatBRL(summary.totalVendidoCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5 tabular-nums">
                {summary.pricedOrders} pedidos · ticket {formatBRL(summary.ticketMedioCents)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Recebido total</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#1F6E4A] tabular-nums">
                {formatBRL(summary.totalRecebidoGeralCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5 tabular-nums">
                Falta receber {formatBRL(summary.totalAReceberCents)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Lucro líquido</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#7D2948] tabular-nums">
                {formatBRL(summary.lucroRecebidoCents)}
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5 tabular-nums">
                Gastos: {formatBRL(summary.totalGastosCents)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-4">
              <div className="text-xs text-[#6B535E]">Meta de salário</div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#2A1720] tabular-nums">
                {summary.metaProgressPct.toFixed(1).replace('.', ',')}%
              </div>
              <div className="text-[11px] text-[#8E7681] mt-0.5 tabular-nums">
                {formatBRL(summary.potinhos.salarioCents)} de {formatBRL(settings.metaSalarioCents)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Melhores clientes */}
            <section className="bg-white rounded-2xl border border-[#EADCE2] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EADCE2]">
                <h3 className="text-sm font-semibold text-[#2A1720]">Melhores clientes</h3>
                <p className="text-xs text-[#6B535E]">Ranking por valor total no período</p>
              </div>
              {topClients.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B535E]">Sem dados neste mês.</div>
              ) : (
                <div className="divide-y divide-[#F0E5EA]">
                  {topClients.map((c, idx) => (
                    <div key={c.cliente} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-3">
                        <span className="text-xs font-semibold text-[#8E7681] tabular-nums w-5">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#2A1720] truncate">{c.cliente}</div>
                          <div className="text-[11px] text-[#8E7681] tabular-nums">
                            {c.pedidos} {c.pedidos === 1 ? 'encomenda' : 'encomendas'}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#2A1720] tabular-nums shrink-0">
                        {formatBRL(c.totalCents)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Produtos mais vendidos */}
            <section className="bg-white rounded-2xl border border-[#EADCE2] p-5">
              <h3 className="text-sm font-semibold text-[#2A1720]">Tipos de topo mais vendidos</h3>
              <p className="text-xs text-[#6B535E] mb-4">Volume de faturamento por categoria</p>

              {topProducts.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6B535E]">Sem dados neste mês.</div>
              ) : (
                <>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topProducts.map((p) => ({
                          name: p.produto,
                          valor: p.totalCents / 100,
                        }))}
                        margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
                      >
                        <XAxis dataKey="name" tick={{ fill: '#6B535E', fontSize: 11 }} axisLine={{ stroke: '#EADCE2' }} tickLine={false} />
                        <YAxis tick={{ fill: '#8E7681', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                        <Tooltip
                          formatter={(value) => formatBRL(Math.round(Number(value ?? 0) * 100))}
                          contentStyle={{ borderRadius: '12px', border: '1px solid #EADCE2', fontSize: '12px' }}
                        />
                        <Bar dataKey="valor" fill="#7D2948" radius={[6, 6, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EADCE2] space-y-2">
                    {topProducts.map((p) => (
                      <div key={p.produto} className="flex items-center justify-between text-xs">
                        <span className="text-[#2A1720] font-medium">
                          {p.produto} <span className="text-[#8E7681] font-normal">({p.quantidade} un)</span>
                        </span>
                        <span className="font-semibold text-[#2A1720] tabular-nums">
                          {formatBRL(p.totalCents)}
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
    </div>
  );
};
