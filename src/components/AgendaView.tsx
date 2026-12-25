import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  List,
  MessageCircle,
  Search,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import { Order } from '../types';
import {
  addDaysISO,
  buildOrderReminderMessage,
  formatBRL,
  formatCakeSizeCompact,
  formatDateShort,
  formatMonthLabel,
  formatRelativeDate,
  getMonthKey,
  getOrderPendingCents,
  getTodayISO,
  isOrderPaid,
  parseBRLToCents,
  shiftMonth,
} from '../lib/format';

export type AgendaFilter =
  | 'todas'
  | 'para_fazer'
  | 'atrasadas'
  | 'hoje'
  | 'amanha'
  | 'a_receber'
  | 'sem_valor'
  | 'entregues';

interface AgendaViewProps {
  orders: Order[];
  initialFilter?: AgendaFilter;
  onEditOrder: (order: Order) => void;
  onDuplicateOrder: (order: Order) => void;
  onToggleFeito: (orderId: string) => void;
  onTogglePago: (orderId: string) => void;
  onToggleEntregue: (orderId: string) => void;
  onSetPrice: (orderId: string, valorCents: number) => void;
  onCopyText: (text: string, label: string) => void;
}

const FILTERS: Array<{ id: AgendaFilter; label: string }> = [
  { id: 'para_fazer', label: 'Para fazer' },
  { id: 'todas', label: 'Todas' },
  { id: 'atrasadas', label: 'Atrasadas' },
  { id: 'hoje', label: 'Hoje' },
  { id: 'amanha', label: 'Amanhã' },
  { id: 'a_receber', label: 'A receber' },
  { id: 'sem_valor', label: 'Sem valor' },
  { id: 'entregues', label: 'Entregues' },
];

export const AgendaView: React.FC<AgendaViewProps> = ({
  orders,
  initialFilter = 'para_fazer',
  onEditOrder,
  onDuplicateOrder,
  onToggleFeito,
  onTogglePago,
  onToggleEntregue,
  onSetPrice,
  onCopyText,
}) => {
  const todayISO = getTodayISO();
  const tomorrowISO = addDaysISO(todayISO, 1);

  const [filter, setFilter] = useState<AgendaFilter>(initialFilter);
  const [viewMode, setViewMode] = useState<'lista' | 'calendario'>('lista');
  const [search, setSearch] = useState('');
  const [calMonth, setCalMonth] = useState(getMonthKey(todayISO));
  const [selectedCalDay, setSelectedCalDay] = useState<string | null>(todayISO);
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceVal, setInlinePriceVal] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (q) {
          const hay = `${o.cliente} ${o.produto} ${o.observacoes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        switch (filter) {
          case 'para_fazer':
            return !o.feito || !o.entregue;
          case 'atrasadas':
            return o.entregaData < todayISO && !o.entregue;
          case 'hoje':
            return o.entregaData === todayISO;
          case 'amanha':
            return o.entregaData === tomorrowISO;
          case 'a_receber':
            return o.valorCents !== null && getOrderPendingCents(o) > 0;
          case 'sem_valor':
            return o.valorCents === null;
          case 'entregues':
            return o.entregue;
          default:
            return true;
        }
      })
      .sort((a, b) =>
        `${a.entregaData} ${a.entregaHora || '23:59'}`.localeCompare(
          `${b.entregaData} ${b.entregaHora || '23:59'}`
        )
      );
  }, [orders, filter, search, todayISO, tomorrowISO]);

  // Agrupamento inteligente para modo lista
  const grouped = useMemo(() => {
    const groups: Array<{ title: string; tone?: 'danger' | 'warn' | 'muted'; items: Order[] }> = [];
    const overdue: Order[] = [];
    const today: Order[] = [];
    const tomorrow: Order[] = [];
    const upcoming: Order[] = [];
    const pastDone: Order[] = [];

    for (const o of filteredOrders) {
      if (o.entregaData < todayISO && !o.entregue) overdue.push(o);
      else if (o.entregaData === todayISO) today.push(o);
      else if (o.entregaData === tomorrowISO) tomorrow.push(o);
      else if (o.entregaData > tomorrowISO) upcoming.push(o);
      else pastDone.push(o);
    }

    if (overdue.length) groups.push({ title: `Atrasadas (${overdue.length})`, tone: 'danger', items: overdue });
    if (today.length) groups.push({ title: `Hoje · ${formatDateShort(todayISO)}`, tone: 'warn', items: today });
    if (tomorrow.length) groups.push({ title: `Amanhã · ${formatDateShort(tomorrowISO)}`, items: tomorrow });
    if (upcoming.length) groups.push({ title: 'Próximos dias', items: upcoming });
    if (pastDone.length)
      groups.push({
        title: `Anteriores (${pastDone.length})`,
        tone: 'muted',
        items: [...pastDone].reverse(),
      });

    return groups;
  }, [filteredOrders, todayISO, tomorrowISO]);

  // Calendário mensal
  const calendarData = useMemo(() => {
    const [y, m] = calMonth.split('-').map(Number);
    const firstWeekday = new Date(y, m - 1, 1).getDay(); // 0=Dom
    const daysInMonth = new Date(y, m, 0).getDate();
    const byDay = new Map<string, Order[]>();
    for (const o of orders) {
      if (getMonthKey(o.entregaData) !== calMonth) continue;
      const list = byDay.get(o.entregaData) || [];
      list.push(o);
      byDay.set(o.entregaData, list);
    }
    const cells: Array<{ iso: string | null; day: number | null; list: Order[] }> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ iso: null, day: null, list: [] });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calMonth}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d, list: byDay.get(iso) || [] });
    }
    return cells;
  }, [calMonth, orders]);

  const handleSaveInlinePrice = (orderId: string) => {
    const cents = parseBRLToCents(inlinePriceVal);
    if (cents !== null && cents > 0) {
      onSetPrice(orderId, cents);
      setInlinePriceId(null);
      setInlinePriceVal('');
    }
  };

  const renderOrderRow = (order: Order) => {
    const paid = isOrderPaid(order);
    const pending = getOrderPendingCents(order);
    const isOverdue = order.entregaData < todayISO && !order.entregue;
    const isUnpriced = order.valorCents === null;

    return (
      <article
        key={order.id}
        className="bg-white rounded-2xl border border-[#EADCE2] p-4 hover:border-[#D3B6C2] transition-colors"
      >
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onEditOrder(order)}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B535E]">
              <span className={isOverdue ? 'text-[#9E2433] font-semibold' : ''}>
                {formatRelativeDate(order.entregaData, todayISO)}
                {order.entregaHora ? ` · ${order.entregaHora}` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatCakeSizeCompact(order.bolo)}</span>
              {order.urgente && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9E2433] font-semibold">Urgente</span>
                </>
              )}
            </div>

            <h4 className="mt-1 text-[15px] font-semibold text-[#2A1720] leading-snug">
              {order.cliente}
              <span className="font-normal text-[#6B535E]"> — {order.produto}</span>
            </h4>

            {order.observacoes && (
              <p className="mt-0.5 text-xs text-[#8E7681] line-clamp-2">{order.observacoes}</p>
            )}
          </button>

          {/* Coluna de valor */}
          <div className="text-right shrink-0">
            {isUnpriced ? (
              <span className="text-xs font-semibold text-[#9A5B0B]">Sem valor</span>
            ) : (
              <>
                <div className="text-sm font-semibold text-[#2A1720] tabular-nums">
                  {formatBRL(order.valorCents!)}
                </div>
                {pending > 0 ? (
                  <div className="text-[11px] font-medium text-[#9A5B0B] tabular-nums">
                    Falta {formatBRL(pending)}
                  </div>
                ) : (
                  <div className="text-[11px] font-medium text-[#1F6E4A]">Quitado</div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Definir valor inline para encomendas sem valor */}
        {isUnpriced && inlinePriceId === order.id && (
          <div className="mt-3 pt-3 border-t border-[#EADCE2] flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={inlinePriceVal}
              onChange={(e) => setInlinePriceVal(e.target.value)}
              placeholder="Ex.: 28,00"
              autoFocus
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums focus:outline-none focus:border-[#7D2948]"
            />
            <button
              type="button"
              onClick={() => handleSaveInlinePrice(order.id)}
              className="min-h-[40px] px-4 rounded-xl bg-[#7D2948] text-white text-xs font-semibold cursor-pointer"
            >
              Salvar
            </button>
            <button
              type="button"
              onClick={() => {
                setInlinePriceId(null);
                setInlinePriceVal('');
              }}
              className="min-h-[40px] px-3 rounded-xl border border-[#EADCE2] text-xs text-[#6B535E] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Ações rápidas com um toque */}
        <div className="mt-3 pt-3 border-t border-[#F0E5EA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleFeito(order.id)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                order.feito
                  ? 'bg-[#ECF6F0] border-[#B8DBC7] text-[#1F6E4A]'
                  : 'bg-white border-[#EADCE2] text-[#6B535E] hover:text-[#2A1720]'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              Feito
            </button>

            {isUnpriced ? (
              <button
                type="button"
                onClick={() => {
                  setInlinePriceId(order.id);
                  setInlinePriceVal('');
                }}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 bg-[#FDF4E6] border border-[#F0D9B5] text-[#9A5B0B] cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Definir valor
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onTogglePago(order.id)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                  paid
                    ? 'bg-[#ECF6F0] border-[#B8DBC7] text-[#1F6E4A]'
                    : 'bg-white border-[#EADCE2] text-[#6B535E] hover:text-[#2A1720]'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                Pago
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleEntregue(order.id)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                order.entregue
                  ? 'bg-[#ECF6F0] border-[#B8DBC7] text-[#1F6E4A]'
                  : 'bg-white border-[#EADCE2] text-[#6B535E] hover:text-[#2A1720]'
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              Entregue
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onCopyText(buildOrderReminderMessage(order), 'Mensagem pronta para WhatsApp copiada!')}
              title="Copiar mensagem para cliente"
              aria-label="Copiar mensagem para WhatsApp"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#6B535E] hover:bg-[#F6ECF0] hover:text-[#7D2948] cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicateOrder(order)}
              title="Duplicar encomenda"
              aria-label="Duplicar encomenda"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#6B535E] hover:bg-[#FAF7F8] hover:text-[#2A1720] cursor-pointer"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const selectedDayOrders = selectedCalDay
    ? orders
        .filter((o) => o.entregaData === selectedCalDay)
        .sort((a, b) => (a.entregaHora || '23:59').localeCompare(b.entregaHora || '23:59'))
    : [];

  return (
    <div className="space-y-4">
      {/* Busca + alternador Lista/Calendário */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#8E7681] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, tema ou observação..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#EADCE2] text-sm text-[#2A1720] focus:outline-none focus:ring-2 focus:ring-[#7D2948]/20 focus:border-[#7D2948]"
          />
        </div>

        <div className="flex items-center p-1 bg-[#F2E9ED] rounded-xl self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('lista')}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              viewMode === 'lista' ? 'bg-white text-[#7D2948] shadow-xs' : 'text-[#6B535E]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Lista
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendario')}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              viewMode === 'calendario' ? 'bg-white text-[#7D2948] shadow-xs' : 'text-[#6B535E]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Calendário
          </button>
        </div>
      </div>

      {viewMode === 'lista' ? (
        <>
          {/* Filtros horizontais */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#7D2948] border-[#7D2948] text-white'
                      : 'bg-white border-[#EADCE2] text-[#6B535E] hover:text-[#2A1720]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Lista agrupada */}
          {grouped.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EADCE2] p-10 text-center">
              <p className="text-sm font-medium text-[#2A1720]">Nenhuma encomenda neste filtro.</p>
              <p className="text-xs text-[#6B535E] mt-1">
                Troque o filtro ou toque em &ldquo;Nova encomenda&rdquo; para agendar.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map((g) => (
                <section key={g.title} className="space-y-2.5">
                  <h3
                    className={`text-xs font-semibold tracking-wide ${
                      g.tone === 'danger'
                        ? 'text-[#9E2433]'
                        : g.tone === 'warn'
                          ? 'text-[#7D2948]'
                          : 'text-[#6B535E]'
                    }`}
                  >
                    {g.title}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {g.items.map(renderOrderRow)}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Visão Calendário Mensal */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#EADCE2] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => setCalMonth(shiftMonth(calMonth, -1))}
                aria-label="Mês anterior"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#EADCE2] text-[#6B535E] hover:bg-[#FAF7F8] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h3 className="font-display text-base font-semibold text-[#2A1720]">
                {formatMonthLabel(calMonth)}
              </h3>
              <button
                type="button"
                onClick={() => setCalMonth(shiftMonth(calMonth, 1))}
                aria-label="Próximo mês"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#EADCE2] text-[#6B535E] hover:bg-[#FAF7F8] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#8E7681] mb-2">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarData.map((cell, idx) => {
                if (!cell.iso || !cell.day) return <div key={`empty_${idx}`} className="h-14" />;
                const isToday = cell.iso === todayISO;
                const isSelected = cell.iso === selectedCalDay;
                const pendingCount = cell.list.filter((o) => !o.entregue).length;
                const hasOverdue = cell.iso < todayISO && pendingCount > 0;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedCalDay(cell.iso)}
                    className={`h-14 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#7D2948] border-[#7D2948] text-white'
                        : isToday
                          ? 'bg-[#F6ECF0] border-[#D3B6C2] text-[#7D2948]'
                          : 'bg-white border-[#F0E5EA] text-[#2A1720] hover:border-[#D3B6C2]'
                    }`}
                  >
                    <span className="text-xs font-semibold tabular-nums">{cell.day}</span>
                    {cell.list.length > 0 && (
                      <span
                        className={`text-[10px] font-medium tabular-nums ${
                          isSelected
                            ? 'text-white/90'
                            : hasOverdue
                              ? 'text-[#9E2433]'
                              : pendingCount > 0
                                ? 'text-[#9A5B0B]'
                                : 'text-[#1F6E4A]'
                        }`}
                      >
                        {cell.list.length} ped.
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#2A1720]">
              {selectedCalDay
                ? `Entregas em ${formatDateShort(selectedCalDay)} (${selectedDayOrders.length})`
                : 'Escolha um dia no calendário'}
            </h3>
            {selectedDayOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#EADCE2] p-6 text-center text-xs text-[#6B535E]">
                Nenhuma encomenda marcada para este dia.
              </div>
            ) : (
              <div className="space-y-3">{selectedDayOrders.map(renderOrderRow)}</div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
