import { CakeSize, Order, TopperType, Transaction } from '../types';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(cents: number): string {
  const safe = Number.isFinite(cents) ? cents : 0;
  return brlFormatter.format(safe / 100);
}

export function formatBRLInput(cents: number | null): string {
  if (cents === null || !Number.isFinite(cents)) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function parseBRLToCents(input: string): number | null {
  const cleaned = input.trim().replace(/R\$\s?/gi, '').replace(/\s/g, '');
  if (!cleaned) return null;
  // Trata formatos "1.234,56" ou "1234.56" ou "28,5" ou "28"
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getMonthKey(dateISO: string): string {
  return dateISO.slice(0, 7); // YYYY-MM
}

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const SHORT_MONTH_NAMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'todos') return 'Todos os meses';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${MONTH_NAMES[m - 1]} de ${y}`;
}

export function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${SHORT_MONTH_NAMES[m - 1]}/${String(y).slice(2)}`;
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatDateShort(dateISO: string): string {
  if (!dateISO) return '—';
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function formatDateFull(dateISO: string): string {
  if (!dateISO) return '—';
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export function formatRelativeDate(dateISO: string, todayISO = getTodayISO()): string {
  if (dateISO === todayISO) return 'Hoje';
  if (dateISO === addDaysISO(todayISO, 1)) return 'Amanhã';
  if (dateISO === addDaysISO(todayISO, -1)) return 'Ontem';
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const wd = WEEKDAY_SHORT[dt.getDay()];
  return `${wd}, ${formatDateShort(dateISO)}`;
}

export function diffDays(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  const a = new Date(fy, (fm || 1) - 1, fd || 1).getTime();
  const b = new Date(ty, (tm || 1) - 1, td || 1).getTime();
  return Math.round((b - a) / 86400000);
}

export function formatCakeSize(size: CakeSize): string {
  switch (size) {
    case '15':
      return 'Bolo até 15 cm';
    case '20':
      return 'Bolo 20 cm';
    case '25_30':
      return 'Bolo 25/30 cm';
    case 'unico':
      return 'Tamanho único';
  }
}

export function formatCakeSizeCompact(size: CakeSize): string {
  switch (size) {
    case '15':
      return '15 cm';
    case '20':
      return '20 cm';
    case '25_30':
      return '25/30 cm';
    case 'unico':
      return 'Único';
  }
}

export function formatTopperType(tipo: TopperType): string {
  switch (tipo) {
    case 'simples':
      return 'Topo simples';
    case 'abc':
      return 'Topo ABC';
    case 'impresso':
      return 'Topo impresso simples';
    case 'nome_idade':
      return 'Nome / idade';
  }
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getOrderPendingCents(order: Order): number {
  if (order.valorCents === null) return 0;
  return Math.max(0, order.valorCents - order.recebidoCents);
}

export function isOrderPaid(order: Order): boolean {
  return order.valorCents !== null && order.valorCents > 0 && order.recebidoCents >= order.valorCents;
}

export function buildOrderReminderMessage(order: Order): string {
  const pending = getOrderPendingCents(order);
  const dateStr = formatDateShort(order.entregaData);
  const horaStr = order.entregaHora ? ` às ${order.entregaHora}` : '';
  if (order.valorCents === null) {
    return `Oi ${order.cliente}! Tudo bem? Aqui é da Rosa Flor de Papel. Passando para confirmar o valor do seu pedido (${order.produto}), com entrega prevista para ${dateStr}${horaStr}.`;
  }
  if (pending > 0 && order.recebidoCents > 0) {
    return `Oi ${order.cliente}! Tudo bem? Seu topo (${order.produto}) para ${dateStr}${horaStr} já está encaminhado. Valor total: ${formatBRL(order.valorCents)} | Sinal recebido: ${formatBRL(order.recebidoCents)} | Restante: ${formatBRL(pending)}.`;
  }
  if (pending > 0) {
    return `Oi ${order.cliente}! Tudo bem? Aqui é da Rosa Flor de Papel. Passando para lembrar do seu pedido (${order.produto}) para ${dateStr}${horaStr}, no valor de ${formatBRL(order.valorCents)}.`;
  }
  return `Oi ${order.cliente}! Tudo bem? Seu topo (${order.produto}) para ${dateStr}${horaStr} já está registrado e pago (${formatBRL(order.valorCents)}). Qualquer dúvida estou por aqui!`;
}

export function buildQuoteMessage(params: {
  itensResumo: string;
  valorFinalCents: number;
  sinalCents: number;
  sinalPercentual: number;
  urgente: boolean;
  urgenciaPercentual: number;
}): string {
  const lines = [
    'Olá! Segue o orçamento da Rosa Flor de Papel:',
    '',
    params.itensResumo,
    params.urgente ? `(Inclui taxa de urgência de ${params.urgenciaPercentual}% para entrega em menos de 48h)` : '',
    '',
    `Valor total: ${formatBRL(params.valorFinalCents)}`,
    `Sinal para reservar (${params.sinalPercentual}%): ${formatBRL(params.sinalCents)}`,
    `Restante na entrega: ${formatBRL(Math.max(0, params.valorFinalCents - params.sinalCents))}`,
    '',
    'Para agendar, me envie o tema, nome, idade, tamanho do bolo e data da entrega.',
  ].filter((l, i, arr) => !(l === '' && arr[i - 1] === ''));
  return lines.join('\n').trim();
}

function escapeCSV(val: string | number): string {
  const str = String(val ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportMonthlyCSV(orders: Order[], transactions: Transaction[], monthLabel: string): void {
  const header = [
    'Tipo',
    'Data',
    'Hora',
    'Cliente / Categoria',
    'Produto / Descrição',
    'Bolo',
    'Valor (R$)',
    'Recebido (R$)',
    'Pendente (R$)',
    'Feito',
    'Entregue',
    'Pago',
    'Observações',
  ];

  const rows: (string | number)[][] = [];

  for (const o of orders) {
    const pendente = o.valorCents !== null ? Math.max(0, o.valorCents - o.recebidoCents) : 0;
    rows.push([
      'Encomenda',
      formatDateFull(o.entregaData),
      o.entregaHora || '',
      o.cliente,
      o.produto,
      formatCakeSizeCompact(o.bolo),
      o.valorCents !== null ? (o.valorCents / 100).toFixed(2).replace('.', ',') : 'Sem valor',
      (o.recebidoCents / 100).toFixed(2).replace('.', ','),
      o.valorCents !== null ? (pendente / 100).toFixed(2).replace('.', ',') : '',
      o.feito ? 'Sim' : 'Não',
      o.entregue ? 'Sim' : 'Não',
      isOrderPaid(o) ? 'Sim' : 'Não',
      o.observacoes || '',
    ]);
  }

  for (const t of transactions) {
    const tipoLabel = t.tipo === 'gasto' ? 'Gasto' : t.tipo === 'retirada' ? 'Retirada' : 'Entrada avulsa';
    rows.push([
      tipoLabel,
      formatDateFull(t.data),
      '',
      t.categoria,
      t.descricao,
      '',
      (t.valorCents / 100).toFixed(2).replace('.', ','),
      t.tipo === 'entrada' ? (t.valorCents / 100).toFixed(2).replace('.', ',') : '',
      '',
      '',
      '',
      '',
      t.observacoes || '',
    ]);
  }

  const csvContent =
    '\uFEFF' + [header.map(escapeCSV).join(';'), ...rows.map((r) => r.map(escapeCSV).join(';'))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = monthLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `rosa-flor-de-papel-${safeName}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJSONFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
