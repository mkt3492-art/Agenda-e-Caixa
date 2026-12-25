export type AppTab = 'inicio' | 'agenda' | 'preco' | 'caixa' | 'planilha' | 'ajustes';

export type CakeSize = '15' | '20' | '25_30' | 'unico';

export type TopperType = 'simples' | 'abc' | 'impresso' | 'nome_idade';

export interface Order {
  id: string;
  cliente: string;
  telefone?: string;
  produto: string;
  bolo: CakeSize;
  entregaData: string; // YYYY-MM-DD
  entregaHora: string; // HH:MM
  valorCents: number | null; // null = sem valor definido
  recebidoCents: number; // sinal ou pagamento parcial/total
  feito: boolean;
  entregue: boolean;
  urgente?: boolean;
  observacoes: string;
  criadoEm: string;
  atualizadoEm: string;
}

export type TransactionType = 'gasto' | 'retirada' | 'entrada';

export interface Transaction {
  id: string;
  tipo: TransactionType;
  categoria: string;
  descricao: string;
  data: string; // YYYY-MM-DD
  valorCents: number;
  observacoes: string;
  criadoEm: string;
}

export interface SupplyItem {
  id: string;
  nome: string;
  unidade: string;
  quantidadePacote: number;
  precoPacoteCents: number;
  estoqueAtual: number;
  estoqueMinimo: number;
  atualizadoEm: string;
}

export interface PriceTable {
  simples: {
    '15': number; // cents
    '20': number;
    '25_30': number;
  };
  abc: {
    '15': number;
    '20': number;
    '25_30': number;
  };
  impresso: number;
  nomeIdadeMin: number;
}

export interface ProductionEstimates {
  simplesCustoCents: number;
  simplesMinutos: number;
  abcCustoCents: number;
  abcMinutos: number;
  impressoCustoCents: number;
  impressoMinutos: number;
  nomeIdadeCustoCents: number;
  nomeIdadeMinutos: number;
}

export interface AppSettings {
  potinhos: {
    salario: number; // %
    caixa: number; // %
    investir: number; // %
  };
  saldoReal: {
    contaCents: number;
    dinheiroCents: number;
    dataConferencia: string; // YYYY-MM-DD
  };
  precosBase: PriceTable;
  estimativas: ProductionEstimates;
  urgenciaPercentual: number; // default 30
  sinalPercentual: number; // default 50
  metaSalarioCents: number; // default 200000 (R$ 2.000,00)
  notificacoesAtivas: boolean;
}

export interface AppState {
  version: number;
  orders: Order[];
  transactions: Transaction[];
  supplies: SupplyItem[];
  settings: AppSettings;
  seededDecember2026: boolean;
  ultimoBackup?: string;
}

export interface QuoteItem {
  id: string;
  tipo: TopperType;
  bolo: CakeSize;
  quantidade: number;
  valorUnitarioCustomCents?: number;
}

export interface OrderPrefill {
  produto: string;
  bolo: CakeSize;
  valorCents: number;
  urgente?: boolean;
  observacoes?: string;
  recebidoCents?: number;
}
