import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Package,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSettings, AppTab, Order, SupplyItem, Transaction } from '../types';
import {
  computeDailySeries,
  computeMonthSummary,
  computeOverallCashCheck,
  computeReminders,
} from '../lib/calculations';
import {
  diffDays,
  formatBRL,
  formatDateShort,
  formatMonthLabel,
  formatRelativeDate,
  getOrderPendingCents,
  getTodayISO,
} from '../lib/format';
import { TransactionPrefill } from './TransactionModal';

interface DashboardViewProps {
  orders: Order[];
  transactions: Transaction[];
  supplies: SupplyItem[];
  settings: AppSettings;
  selectedMonth: string;
  onNavigate: (tab: AppTab, opts?: { agendaFilter?: string; caixaSubTab?: string }) => void;
  onEditOrder: (order: Order) => void;
  onToggleFeito: (orderId: string) => void;
  onNewTransaction: (prefill?: TransactionPrefill) => void;
  onOpenRealBalance: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  orders,
  transactions,
  supplies,
  settings,
  selectedMonth,
  onNavigate,
  onEditOrder,
  onToggleFeito,
  onNewTransaction,
  onOpenRealBalance,
}) => {
  const todayISO = getTodayISO();
  const summary = computeMonthSummary(orders, transactions, settings, selectedMonth);
  const cashCheck = computeOverallCashCheck(orders, transactions, settings);
  const reminders = computeReminders(orders, supplies, todayISO);
  const dailySeries = computeDailySeries(orders, transactions, selectedMonth).filter(
    (d) => d.vendido > 0 || d.recebido > 0 || d.gastos > 0
  );

  const avgSimpleProfitCents = Math.max(
    1,
    settings.precosBase.simples['15'] - settings.estimativas.simplesCustoCents
  );
  const avgSimpleSalaryCents = Math.max(
    1,
    Math.round((avgSimpleProfitCents * settings.potinhos.salario) / 100)
  );
  const toposToGoal =
    summary.faltamParaMetaCents > 0 ? Math.ceil(summary.faltamParaMetaCents / avgSimpleSalaryCents) : 0;

  const hasDiff = Math.abs(cashCheck.diferencaCents) >= 1;
  const urgentCount =
    reminders.overdue.length + reminders.today.length + reminders.unpriced.length;

  return (
    <div className="space-y-6">
      {/* Saudação editorial */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aistudio/WhatsApp_Image_2026-12-25_at_16.41.21_93b3d5a9.jpeg"
            alt="Rosa Flor de Papel"
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-2xl object-cover shrink-0 border border-[#EADCE2] bg-[#FCECE3]"
          />
          <div>
            <h2 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#2A1720]">
              Oi, Andressa
            </h2>
            <p className="text-sm text-[#6B535E] mt-0.5">
              {formatMonthLabel(selectedMonth)}
              <span aria-hidden="true" className="mx-2 text-[#CBB6BF]">·</span>
              {urgentCount === 0
                ? 'Tudo em dia por aqui'
                : `${urgentCount} ${urgentCount === 1 ? 'pendência pede atenção' : 'pendências pedem atenção'}`}
            </p>
          </div>
        </div>
        <button
          onClick={() => onNewTransaction({ tipo: 'gasto' })}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-sm font-medium text-[#7D2948] hover:underline cursor-pointer"
        >
          <span>Registrar gasto ou retirada</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Os 3 Potinhos + Meta de Salário */}
      <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h3 className="text-sm font-semibold text-[#2A1720]">
              Os três potinhos do lucro recebido
            </h3>
            <p className="text-xs text-[#6B535E] mt-0.5">
              Recebido ({formatBRL(summary.totalRecebidoGeralCents)}) menos gastos ({formatBRL(summary.totalGastosCents)}) ={' '}
              <strong className="text-[#2A1720] tabular-nums">{formatBRL(summary.lucroRecebidoCents)}</strong>
            </p>
          </div>
          <button
            onClick={() => onNavigate('ajustes')}
            className="text-xs font-medium text-[#7D2948] hover:underline cursor-pointer self-start sm:self-auto"
          >
            Ajustar percentuais ({settings.potinhos.salario}/{settings.potinhos.caixa}/{settings.potinhos.investir})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#EADCE2]">
          <div>
            <div className="text-xs text-[#6B535E] flex items-center justify-between">
              <span>Salário (seu)</span>
              <span className="tabular-nums">{settings.potinhos.salario}%</span>
            </div>
            <div className="mt-1 font-display text-2xl lg:text-3xl font-semibold text-[#7D2948] tabular-nums">
              {formatBRL(summary.potinhos.salarioCents)}
            </div>
            <div className="mt-1 text-xs text-[#8E7681]">
              Pelo seu trabalho no mês
            </div>
          </div>

          <div className="sm:border-l sm:border-[#EADCE2] sm:pl-5 pt-4 sm:pt-0 border-t sm:border-t-0 border-[#EADCE2]">
            <div className="text-xs text-[#6B535E] flex items-center justify-between">
              <span>Caixa do negócio</span>
              <span className="tabular-nums">{settings.potinhos.caixa}%</span>
            </div>
            <div className="mt-1 font-display text-2xl lg:text-3xl font-semibold text-[#2A1720] tabular-nums">
              {formatBRL(summary.potinhos.caixaCents)}
            </div>
            <div className="mt-1 text-xs text-[#8E7681]">
              Reserva de funcionamento
            </div>
          </div>

          <div className="sm:border-l sm:border-[#EADCE2] sm:pl-5 pt-4 sm:pt-0 border-t sm:border-t-0 border-[#EADCE2]">
            <div className="text-xs text-[#6B535E] flex items-center justify-between">
              <span>Investir</span>
              <span className="tabular-nums">{settings.potinhos.investir}%</span>
            </div>
            <div className="mt-1 font-display text-2xl lg:text-3xl font-semibold text-[#2A1720] tabular-nums">
              {formatBRL(summary.potinhos.investirCents)}
            </div>
            <div className="mt-1 text-xs text-[#8E7681]">
              Materiais e equipamentos
            </div>
          </div>
        </div>

        {/* Meta de salário */}
        <div className="pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
            <span className="font-medium text-[#2A1720] flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-[#7D2948]" />
              Meta de salário: <span className="tabular-nums">{formatBRL(settings.metaSalarioCents)}</span>
            </span>
            <span className="text-[#6B535E] tabular-nums">
              {summary.metaProgressPct.toFixed(1).replace('.', ',')}% atingido
              {summary.faltamParaMetaCents > 0
                ? ` · faltam ${formatBRL(summary.faltamParaMetaCents)}`
                : ' · meta batida!'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#F6ECF0] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#7D2948] transition-all duration-300"
              style={{ width: `${Math.min(100, summary.metaProgressPct)}%` }}
            />
          </div>
          {toposToGoal > 0 && (
            <p className="mt-2 text-xs text-[#8E7681]">
              Pela tabela 2027, cerca de <strong className="text-[#2A1720]">{toposToGoal} topos simples</strong> (15 cm) completam o restante da meta.
            </p>
          )}
        </div>
      </section>

      {/* 4 Perguntas rápidas em grade */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <button
          onClick={() => onNavigate('agenda', { agendaFilter: 'a_receber' })}
          className="text-left bg-white rounded-2xl border border-[#EADCE2] p-4 hover:border-[#D3B6C2] transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#6B535E]">A receber</div>
          <div className="mt-1.5 text-xl lg:text-2xl font-semibold text-[#2A1720] tabular-nums">
            {formatBRL(summary.totalAReceberCents)}
          </div>
          <div className="mt-1 text-xs text-[#8E7681] tabular-nums">
            {reminders.pendingPayment.length} com saldo pendente
          </div>
        </button>

        <button
          onClick={() => onNavigate('planilha')}
          className="text-left bg-white rounded-2xl border border-[#EADCE2] p-4 hover:border-[#D3B6C2] transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#6B535E]">Vendido no mês</div>
          <div className="mt-1.5 text-xl lg:text-2xl font-semibold text-[#2A1720] tabular-nums">
            {formatBRL(summary.totalVendidoCents)}
          </div>
          <div className="mt-1 text-xs text-[#8E7681] tabular-nums">
            {summary.pricedOrders} encomendas com valor
          </div>
        </button>

        <button
          onClick={() => onNavigate('agenda', { agendaFilter: 'para_fazer' })}
          className="text-left bg-white rounded-2xl border border-[#EADCE2] p-4 hover:border-[#D3B6C2] transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#6B535E]">Para fazer</div>
          <div className="mt-1.5 text-xl lg:text-2xl font-semibold text-[#2A1720] tabular-nums">
            {reminders.overdue.length + reminders.today.length + reminders.tomorrow.length}
          </div>
          <div className="mt-1 text-xs text-[#8E7681] tabular-nums">
            {reminders.overdue.length} atras. · {reminders.today.length} hoje · {reminders.tomorrow.length} amanhã
          </div>
        </button>

        <button
          onClick={() => onNavigate('caixa')}
          className="text-left bg-white rounded-2xl border border-[#EADCE2] p-4 hover:border-[#D3B6C2] transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#6B535E]">Gastos e retiradas</div>
          <div className="mt-1.5 text-xl lg:text-2xl font-semibold text-[#2A1720] tabular-nums">
            {formatBRL(summary.totalGastosCents + summary.totalRetiradasCents)}
          </div>
          <div className="mt-1 text-xs text-[#8E7681] tabular-nums">
            {formatBRL(summary.totalGastosCents)} em gastos
          </div>
        </button>
      </section>

      {/* Duas colunas no desktop: Lembretes + Saldo Real x Esperado */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Lembretes acionáveis */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#EADCE2] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#2A1720]">Lembretes de agora</h3>
            <button
              onClick={() => onNavigate('agenda', { agendaFilter: 'para_fazer' })}
              className="text-xs font-medium text-[#7D2948] hover:underline cursor-pointer"
            >
              Ver agenda completa
            </button>
          </div>

          {reminders.overdue.length === 0 &&
          reminders.today.length === 0 &&
          reminders.tomorrow.length === 0 &&
          reminders.unpriced.length === 0 &&
          reminders.lowStock.length === 0 ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-[#1F6E4A] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#2A1720]">Nenhum atraso ou pendência!</p>
              <p className="text-xs text-[#6B535E] mt-1">
                Todas as entregas de hoje e amanhã estão em dia e com valor definido.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EADCE2]">
              {/* Sem valor */}
              {reminders.unpriced.map((o) => (
                <div key={`unp_${o.id}`} className="py-3 first:pt-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#9A5B0B]">
                      <CircleAlert className="h-3.5 w-3.5 shrink-0" />
                      <span>Sem valor · {formatDateShort(o.entregaData)}</span>
                    </div>
                    <div className="text-sm font-medium text-[#2A1720] truncate mt-0.5">
                      {o.cliente} — {o.produto}
                    </div>
                  </div>
                  <button
                    onClick={() => onEditOrder(o)}
                    className="shrink-0 min-h-[38px] px-3 rounded-lg bg-[#FDF4E6] text-[#9A5B0B] text-xs font-semibold hover:bg-[#FAE9CC] cursor-pointer whitespace-nowrap"
                  >
                    Definir valor
                  </button>
                </div>
              ))}

              {/* Atrasadas (evita duplicar se já está sem valor acima só para limpeza) */}
              {reminders.overdue
                .filter((o) => o.valorCents !== null)
                .map((o) => (
                  <div key={`ov_${o.id}`} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#9E2433]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Atrasada há {Math.max(1, diffDays(o.entregaData, todayISO))}d · {formatDateShort(o.entregaData)}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-[#2A1720] truncate mt-0.5">
                        {o.cliente} — {o.produto}
                      </div>
                      {getOrderPendingCents(o) > 0 && (
                        <div className="text-xs text-[#6B535E] tabular-nums">
                          Falta receber {formatBRL(getOrderPendingCents(o))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => onEditOrder(o)}
                      className="shrink-0 min-h-[38px] px-3 rounded-lg bg-[#FCEEEF] text-[#9E2433] text-xs font-semibold hover:bg-[#F8DCE0] cursor-pointer whitespace-nowrap"
                    >
                      Abrir
                    </button>
                  </div>
                ))}

              {/* Hoje */}
              {reminders.today.map((o) => (
                <div key={`td_${o.id}`} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#7D2948]">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Hoje{o.entregaHora ? ` às ${o.entregaHora}` : ''}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#2A1720] truncate mt-0.5">
                      {o.cliente} — {o.produto}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleFeito(o.id)}
                    className="shrink-0 min-h-[38px] px-3 rounded-lg border border-[#EADCE2] text-[#2A1720] hover:bg-[#ECF6F0] hover:border-[#1F6E4A] hover:text-[#1F6E4A] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  >
                    Marcar feito
                  </button>
                </div>
              ))}

              {/* Amanhã */}
              {reminders.tomorrow.map((o) => (
                <div key={`tm_${o.id}`} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B535E]">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {formatRelativeDate(o.entregaData, todayISO)}
                        {o.entregaHora ? ` às ${o.entregaHora}` : ''}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#2A1720] truncate mt-0.5">
                      {o.cliente} — {o.produto}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleFeito(o.id)}
                    className="shrink-0 min-h-[38px] px-3 rounded-lg border border-[#EADCE2] text-[#6B535E] hover:bg-[#ECF6F0] hover:border-[#1F6E4A] hover:text-[#1F6E4A] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  >
                    Marcar feito
                  </button>
                </div>
              ))}

              {/* Estoque baixo */}
              {reminders.lowStock.length > 0 && (
                <div className="pt-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#9A5B0B]">
                      <Package className="h-3.5 w-3.5 shrink-0" />
                      <span>Estoque baixo</span>
                    </div>
                    <div className="text-sm text-[#2A1720] mt-0.5 truncate">
                      {reminders.lowStock.map((s) => s.nome).join(', ')}
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('caixa', { caixaSubTab: 'insumos' })}
                    className="shrink-0 min-h-[38px] px-3 rounded-lg border border-[#EADCE2] text-xs font-semibold text-[#2A1720] hover:bg-[#FAF7F8] cursor-pointer whitespace-nowrap"
                  >
                    Ver insumos
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Saldo Real x Esperado */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#EADCE2] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#2A1720] flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#7D2948]" />
              Saldo real × esperado
            </h3>
            <button
              onClick={onOpenRealBalance}
              className="text-xs font-medium text-[#7D2948] hover:underline cursor-pointer"
            >
              Atualizar saldo
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-xs text-[#6B535E]">Saldo real informado</div>
                <div className="text-[11px] text-[#8E7681]">
                  Conta {formatBRL(settings.saldoReal.contaCents)} + dinheiro {formatBRL(settings.saldoReal.dinheiroCents)}
                </div>
              </div>
              <div className="text-lg font-semibold text-[#2A1720] tabular-nums">
                {formatBRL(cashCheck.saldoRealCents)}
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-2 pt-3 border-t border-[#EADCE2]">
              <div>
                <div className="text-xs text-[#6B535E]">Saldo esperado pelo sistema</div>
                <div className="text-[11px] text-[#8E7681]">
                  Desde o início dos registros
                </div>
              </div>
              <div className="text-lg font-semibold text-[#2A1720] tabular-nums">
                {formatBRL(cashCheck.saldoEsperadoCents)}
              </div>
            </div>

            <div
              className={`rounded-xl p-3.5 mt-2 ${
                hasDiff
                  ? 'bg-[#FCEEEF] text-[#9E2433]'
                  : 'bg-[#ECF6F0] text-[#1F6E4A]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold">
                  {hasDiff ? 'Diferença aberta' : 'Tudo batendo!'}
                </span>
                <span className="text-base font-bold tabular-nums">
                  {cashCheck.diferencaCents > 0 ? '+' : ''}
                  {formatBRL(cashCheck.diferencaCents)}
                </span>
              </div>
              {hasDiff && (
                <>
                  <p className="text-xs mt-1.5 opacity-90 leading-relaxed">
                    Quando o saldo real fica abaixo do esperado, quase sempre faltou lançar algum gasto ou retirada no caixa.
                  </p>
                  <button
                    onClick={() =>
                      onNewTransaction({
                        tipo: cashCheck.diferencaCents < 0 ? 'retirada' : 'entrada',
                        categoria: cashCheck.diferencaCents < 0 ? 'Retirada pessoal' : 'Ajuste de caixa',
                        descricao:
                          cashCheck.diferencaCents < 0
                            ? 'Ajuste da diferença do saldo real'
                            : 'Entrada não identificada na conferência',
                        valorCents: Math.abs(cashCheck.diferencaCents),
                      })
                    }
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold underline cursor-pointer"
                  >
                    Lançar diferença no caixa
                  </button>
                </>
              )}
            </div>

            <p className="text-[11px] text-[#8E7681]">
              Última conferência: {formatDateShort(settings.saldoReal.dataConferencia)}
            </p>
          </div>
        </section>
      </div>

      {/* Gráfico do ritmo diário */}
      {dailySeries.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#EADCE2] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#2A1720]">Movimento por dia</h3>
              <p className="text-xs text-[#6B535E]">Comparação entre vendido e recebido no período</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#6B535E]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#E3C1CE]" />
                Vendido
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#7D2948]" />
                Recebido
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E5EA" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8E7681', fontSize: 11 }}
                  axisLine={{ stroke: '#EADCE2' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8E7681', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `R$${v}`}
                />
                <Tooltip
                  formatter={(value) => formatBRL(Math.round(Number(value ?? 0) * 100))}
                  labelFormatter={(label) => `Dia ${label}`}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #EADCE2',
                    fontSize: '12px',
                    color: '#2A1720',
                  }}
                />
                <Bar dataKey="vendido" name="Vendido" fill="#E3C1CE" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="recebido" name="Recebido" fill="#7D2948" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
};
