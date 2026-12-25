import {
  AppSettings,
  CakeSize,
  Order,
  QuoteItem,
  SupplyItem,
  TopperType,
  Transaction,
} from '../types';
import { addDaysISO, getMonthKey, getOrderPendingCents, getTodayISO } from './format';

export interface PotinhosBreakdown {
  salarioCents: number;
  caixaCents: number;
  investirCents: number;
}

export function splitPotinhos(
  lucroCents: number,
  percentages: { salario: number; caixa: number; investir: number }
): PotinhosBreakdown {
  if (lucroCents <= 0) {
    return { salarioCents: 0, caixaCents: 0, investirCents: 0 };
  }
  const totalPct = percentages.salario + percentages.caixa + percentages.investir || 100;
  const salarioCents = Math.round((lucroCents * percentages.salario) / totalPct);
  const caixaCents = Math.round((lucroCents * percentages.caixa) / totalPct);
  const investirCents = lucroCents - salarioCents - caixaCents;
  return { salarioCents, caixaCents, investirCents };
}

export interface MonthSummary {
  monthOrders: Order[];
  monthTransactions: Transaction[];
  totalOrders: number;
  pricedOrders: number;
  unpricedOrders: number;
  doneOrders: number;
  deliveredOrders: number;
  totalVendidoCents: number;
  totalRecebidoEncomendasCents: number;
  totalAReceberCents: number;
  totalEntradasAvulsasCents: number;
  totalGastosCents: number;
  totalRetiradasCents: number;
  totalRecebidoGeralCents: number;
  lucroRecebidoCents: number;
  potinhos: PotinhosBreakdown;
  metaProgressPct: number;
  faltamParaMetaCents: number;
  ticketMedioCents: number;
}

export function computeMonthSummary(
  orders: Order[],
  transactions: Transaction[],
  settings: AppSettings,
  monthKey: string
): MonthSummary {
  const monthOrders =
    monthKey === 'todos' ? orders : orders.filter((o) => getMonthKey(o.entregaData) === monthKey);
  const monthTransactions =
    monthKey === 'todos' ? transactions : transactions.filter((t) => getMonthKey(t.data) === monthKey);

  let pricedOrders = 0;
  let unpricedOrders = 0;
  let doneOrders = 0;
  let deliveredOrders = 0;
  let totalVendidoCents = 0;
  let totalRecebidoEncomendasCents = 0;
  let totalAReceberCents = 0;

  for (const o of monthOrders) {
    if (o.feito) doneOrders++;
    if (o.entregue) deliveredOrders++;
    totalRecebidoEncomendasCents += o.recebidoCents;
    if (o.valorCents === null) {
      unpricedOrders++;
    } else {
      pricedOrders++;
      totalVendidoCents += o.valorCents;
      totalAReceberCents += getOrderPendingCents(o);
    }
  }

  let totalEntradasAvulsasCents = 0;
  let totalGastosCents = 0;
  let totalRetiradasCents = 0;

  for (const t of monthTransactions) {
    if (t.tipo === 'entrada') totalEntradasAvulsasCents += t.valorCents;
    else if (t.tipo === 'gasto') totalGastosCents += t.valorCents;
    else if (t.tipo === 'retirada') totalRetiradasCents += t.valorCents;
  }

  const totalRecebidoGeralCents = totalRecebidoEncomendasCents + totalEntradasAvulsasCents;
  const lucroRecebidoCents = totalRecebidoGeralCents - totalGastosCents;
  const potinhos = splitPotinhos(lucroRecebidoCents, settings.potinhos);
  const meta = settings.metaSalarioCents || 200000;
  const metaProgressPct = Math.min(100, Math.max(0, Math.round((potinhos.salarioCents / meta) * 1000) / 10));
  const faltamParaMetaCents = Math.max(0, meta - potinhos.salarioCents);
  const ticketMedioCents = pricedOrders > 0 ? Math.round(totalVendidoCents / pricedOrders) : 0;

  return {
    monthOrders,
    monthTransactions,
    totalOrders: monthOrders.length,
    pricedOrders,
    unpricedOrders,
    doneOrders,
    deliveredOrders,
    totalVendidoCents,
    totalRecebidoEncomendasCents,
    totalAReceberCents,
    totalEntradasAvulsasCents,
    totalGastosCents,
    totalRetiradasCents,
    totalRecebidoGeralCents,
    lucroRecebidoCents,
    potinhos,
    metaProgressPct,
    faltamParaMetaCents,
    ticketMedioCents,
  };
}

export interface OverallCashCheck {
  totalRecebidoEncomendasCents: number;
  totalEntradasAvulsasCents: number;
  totalGastosCents: number;
  totalRetiradasCents: number;
  saldoEsperadoCents: number;
  saldoRealCents: number;
  diferencaCents: number; // real - esperado
  lucroAcumuladoCents: number;
}

export function computeOverallCashCheck(
  orders: Order[],
  transactions: Transaction[],
  settings: AppSettings
): OverallCashCheck {
  const totalRecebidoEncomendasCents = orders.reduce((acc, o) => acc + o.recebidoCents, 0);
  let totalEntradasAvulsasCents = 0;
  let totalGastosCents = 0;
  let totalRetiradasCents = 0;
  for (const t of transactions) {
    if (t.tipo === 'entrada') totalEntradasAvulsasCents += t.valorCents;
    else if (t.tipo === 'gasto') totalGastosCents += t.valorCents;
    else if (t.tipo === 'retirada') totalRetiradasCents += t.valorCents;
  }
  const saldoEsperadoCents =
    totalRecebidoEncomendasCents + totalEntradasAvulsasCents - totalGastosCents - totalRetiradasCents;
  const saldoRealCents = settings.saldoReal.contaCents + settings.saldoReal.dinheiroCents;
  const diferencaCents = saldoRealCents - saldoEsperadoCents;
  const lucroAcumuladoCents =
    totalRecebidoEncomendasCents + totalEntradasAvulsasCents - totalGastosCents;

  return {
    totalRecebidoEncomendasCents,
    totalEntradasAvulsasCents,
    totalGastosCents,
    totalRetiradasCents,
    saldoEsperadoCents,
    saldoRealCents,
    diferencaCents,
    lucroAcumuladoCents,
  };
}

export interface RemindersBreakdown {
  overdue: Order[];
  today: Order[];
  tomorrow: Order[];
  unpriced: Order[];
  pendingPayment: Order[];
  lowStock: SupplyItem[];
}

export function computeReminders(
  orders: Order[],
  supplies: SupplyItem[],
  todayISO = getTodayISO()
): RemindersBreakdown {
  const tomorrowISO = addDaysISO(todayISO, 1);
  const sortByDelivery = (a: Order, b: Order) =>
    `${a.entregaData} ${a.entregaHora || '23:59'}`.localeCompare(
      `${b.entregaData} ${b.entregaHora || '23:59'}`
    );

  const overdue = orders
    .filter((o) => o.entregaData < todayISO && !o.entregue)
    .sort(sortByDelivery);
  const today = orders
    .filter((o) => o.entregaData === todayISO && !o.feito && !o.entregue)
    .sort(sortByDelivery);
  const tomorrow = orders
    .filter((o) => o.entregaData === tomorrowISO && !o.feito && !o.entregue)
    .sort(sortByDelivery);
  const unpriced = orders
    .filter((o) => o.valorCents === null)
    .sort(sortByDelivery);
  const pendingPayment = orders
    .filter((o) => o.valorCents !== null && getOrderPendingCents(o) > 0)
    .sort(sortByDelivery);
  const lowStock = supplies.filter((s) => s.estoqueAtual <= s.estoqueMinimo);

  return { overdue, today, tomorrow, unpriced, pendingPayment, lowStock };
}

export function getUnitPriceFromTable(
  tipo: TopperType,
  bolo: CakeSize,
  settings: AppSettings,
  customCents?: number
): number {
  if (tipo === 'nome_idade') {
    if (customCents !== undefined && customCents > 0) return customCents;
    return settings.precosBase.nomeIdadeMin;
  }
  if (tipo === 'impresso') {
    return settings.precosBase.impresso;
  }
  const sizeKey: '15' | '20' | '25_30' = bolo === 'unico' ? '15' : bolo;
  if (tipo === 'simples') return settings.precosBase.simples[sizeKey];
  return settings.precosBase.abc[sizeKey];
}

export function getUnitCostAndTime(tipo: TopperType, settings: AppSettings): { custoCents: number; minutos: number } {
  const e = settings.estimativas;
  switch (tipo) {
    case 'simples':
      return { custoCents: e.simplesCustoCents, minutos: e.simplesMinutos };
    case 'abc':
      return { custoCents: e.abcCustoCents, minutos: e.abcMinutos };
    case 'impresso':
      return { custoCents: e.impressoCustoCents, minutos: e.impressoMinutos };
    case 'nome_idade':
      return { custoCents: e.nomeIdadeCustoCents, minutos: e.nomeIdadeMinutos };
  }
}

export function computeQuoteSummary(
  items: QuoteItem[],
  urgente: boolean,
  descontoCents: number,
  settings: AppSettings
) {
  let baseCents = 0;
  let custoMaterialCents = 0;
  let tempoMinutos = 0;

  for (const item of items) {
    const qty = Math.max(1, item.quantidade);
    const unitPrice = getUnitPriceFromTable(item.tipo, item.bolo, settings, item.valorUnitarioCustomCents);
    const { custoCents, minutos } = getUnitCostAndTime(item.tipo, settings);
    baseCents += unitPrice * qty;
    custoMaterialCents += custoCents * qty;
    tempoMinutos += minutos * qty;
  }

  const urgenciaCents = urgente ? Math.round((baseCents * settings.urgenciaPercentual) / 100) : 0;
  const subtotalCents = baseCents + urgenciaCents;
  const valorFinalCents = Math.max(0, subtotalCents - Math.max(0, descontoCents));
  const sobraTempoCents = valorFinalCents - custoMaterialCents;
  const valorHoraCents = tempoMinutos > 0 ? Math.round((sobraTempoCents / tempoMinutos) * 60) : 0;
  const sinalCents = Math.round((valorFinalCents * settings.sinalPercentual) / 100);
  const potinhosPedido = splitPotinhos(sobraTempoCents, settings.potinhos);
  const pedidosParaMeta =
    potinhosPedido.salarioCents > 0 ? Math.ceil(settings.metaSalarioCents / potinhosPedido.salarioCents) : null;

  return {
    baseCents,
    urgenciaCents,
    valorFinalCents,
    custoMaterialCents,
    tempoMinutos,
    sobraTempoCents,
    valorHoraCents,
    sinalCents,
    potinhosPedido,
    pedidosParaMeta,
  };
}

export function computeDailySeries(orders: Order[], transactions: Transaction[], monthKey: string) {
  const map = new Map<string, { day: string; label: string; vendido: number; recebido: number; gastos: number }>();

  const targetMonth = monthKey === 'todos' ? '2026-12' : monthKey;
  const [y, m] = targetMonth.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${targetMonth}-${String(d).padStart(2, '0')}`;
    map.set(key, { day: key, label: String(d).padStart(2, '0'), vendido: 0, recebido: 0, gastos: 0 });
  }

  for (const o of orders) {
    if (monthKey !== 'todos' && getMonthKey(o.entregaData) !== targetMonth) continue;
    const entry = map.get(o.entregaData);
    if (entry) {
      if (o.valorCents !== null) entry.vendido += o.valorCents / 100;
      entry.recebido += o.recebidoCents / 100;
    }
  }

  for (const t of transactions) {
    if (monthKey !== 'todos' && getMonthKey(t.data) !== targetMonth) continue;
    if (t.tipo !== 'gasto') continue;
    const entry = map.get(t.data);
    if (entry) {
      entry.gastos += t.valorCents / 100;
    }
  }

  return Array.from(map.values());
}

export function computeCategoryBreakdown(transactions: Transaction[], tipo: 'gasto' | 'retirada' | 'entrada') {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.tipo !== tipo) continue;
    map.set(t.categoria, (map.get(t.categoria) || 0) + t.valorCents);
  }
  return Array.from(map.entries())
    .map(([categoria, valorCents]) => ({ categoria, valorCents }))
    .sort((a, b) => b.valorCents - a.valorCents);
}

export function computeTopClients(orders: Order[]) {
  const map = new Map<string, { cliente: string; pedidos: number; totalCents: number; recebidoCents: number }>();
  for (const o of orders) {
    const key = o.cliente.trim();
    if (!key) continue;
    const cur = map.get(key) || { cliente: key, pedidos: 0, totalCents: 0, recebidoCents: 0 };
    cur.pedidos += 1;
    if (o.valorCents !== null) cur.totalCents += o.valorCents;
    cur.recebidoCents += o.recebidoCents;
    map.set(key, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.totalCents - a.totalCents || b.pedidos - a.pedidos);
}

export function computeTopProducts(orders: Order[]) {
  const map = new Map<string, { produto: string; quantidade: number; totalCents: number }>();
  for (const o of orders) {
    const label = o.produto.toLowerCase().includes('abc')
      ? 'Topo ABC'
      : o.produto.toLowerCase().includes('impresso')
        ? 'Topo impresso'
        : o.produto.toLowerCase().includes('nome') || o.produto.toLowerCase().includes('idade')
          ? 'Nome / idade'
          : 'Topo simples';
    const cur = map.get(label) || { produto: label, quantidade: 0, totalCents: 0 };
    cur.quantidade += 1;
    if (o.valorCents !== null) cur.totalCents += o.valorCents;
    map.set(label, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.totalCents - a.totalCents);
}

export function getAvailableMonths(orders: Order[], transactions: Transaction[]): string[] {
  const set = new Set<string>([getMonthKey(getTodayISO()), '2026-12']);
  for (const o of orders) set.add(getMonthKey(o.entregaData));
  for (const t of transactions) set.add(getMonthKey(t.data));
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}
