import { AppSettings, AppState, CakeSize, Order, SupplyItem, Transaction } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  potinhos: {
    salario: 50,
    caixa: 30,
    investir: 20,
  },
  saldoReal: {
    contaCents: 70000, // R$ 700,00
    dinheiroCents: 28500, // R$ 285,00
    dataConferencia: '2026-12-25',
  },
  precosBase: {
    simples: {
      '15': 2800, // R$ 28,00
      '20': 3200, // R$ 32,00
      '25_30': 4000, // R$ 40,00
    },
    abc: {
      '15': 4500, // R$ 45,00
      '20': 5000, // R$ 50,00
      '25_30': 6000, // R$ 60,00
    },
    impresso: 2000, // R$ 20,00
    nomeIdadeMin: 2000, // a partir de R$ 20,00
  },
  estimativas: {
    simplesCustoCents: 640, // R$ 6,40
    simplesMinutos: 40,
    abcCustoCents: 1050, // R$ 10,50
    abcMinutos: 150, // 2h30
    impressoCustoCents: 380,
    impressoMinutos: 25,
    nomeIdadeCustoCents: 320,
    nomeIdadeMinutos: 20,
  },
  urgenciaPercentual: 30,
  sinalPercentual: 50,
  metaSalarioCents: 200000, // R$ 2.000,00
  notificacoesAtivas: false,
};

// Preços reais de insumos informados pela Andressa (página 11 do documento)
export const DEFAULT_SUPPLIES: SupplyItem[] = [
  {
    id: 'sup_papel_foto',
    nome: 'Papel fotográfico',
    unidade: 'folhas',
    quantidadePacote: 50,
    precoPacoteCents: 3300,
    estoqueAtual: 28,
    estoqueMinimo: 15,
    atualizadoEm: '2026-12-24',
  },
  {
    id: 'sup_fita_banana',
    nome: 'Fita banana',
    unidade: 'm',
    quantidadePacote: 5,
    precoPacoteCents: 2000,
    estoqueAtual: 2,
    estoqueMinimo: 2,
    atualizadoEm: '2026-12-24',
  },
  {
    id: 'sup_palitos',
    nome: 'Palitos',
    unidade: 'un',
    quantidadePacote: 50,
    precoPacoteCents: 1000,
    estoqueAtual: 34,
    estoqueMinimo: 15,
    atualizadoEm: '2026-12-24',
  },
  {
    id: 'sup_saco_adesivado',
    nome: 'Saco adesivado',
    unidade: 'un',
    quantidadePacote: 100,
    precoPacoteCents: 2700,
    estoqueAtual: 42,
    estoqueMinimo: 20,
    atualizadoEm: '2026-12-24',
  },
  {
    id: 'sup_sacola',
    nome: 'Sacola',
    unidade: 'un',
    quantidadePacote: 1,
    precoPacoteCents: 200,
    estoqueAtual: 9,
    estoqueMinimo: 10,
    atualizadoEm: '2026-12-24',
  },
  {
    id: 'sup_lamicote',
    nome: 'Lamicote',
    unidade: 'folhas',
    quantidadePacote: 10,
    precoPacoteCents: 1200,
    estoqueAtual: 6,
    estoqueMinimo: 4,
    atualizadoEm: '2026-12-24',
  },
  {
    id: 'sup_dupla_face',
    nome: 'Papel dupla face',
    unidade: 'folhas',
    quantidadePacote: 50,
    precoPacoteCents: 1900,
    estoqueAtual: 31,
    estoqueMinimo: 15,
    atualizadoEm: '2026-12-24',
  },
];

// 4 gastos importados de dezembro/2026 somando EXATAMENTE R$ 108,08 (10808 centavos)
export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx_dez_1',
    tipo: 'gasto',
    categoria: 'Insumos',
    descricao: 'Papel fotográfico (pacote 50 folhas)',
    data: '2026-12-03',
    valorCents: 3300,
    observacoes: 'Importado do caderninho de dezembro/2026',
    criadoEm: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 'tx_dez_2',
    tipo: 'gasto',
    categoria: 'Insumos',
    descricao: 'Fita banana (5 m) e palitos',
    data: '2026-12-09',
    valorCents: 3000,
    observacoes: 'Importado do caderninho de dezembro/2026',
    criadoEm: '2026-12-09T14:20:00.000Z',
  },
  {
    id: 'tx_dez_3',
    tipo: 'gasto',
    categoria: 'Embalagem',
    descricao: 'Sacos adesivados e sacolas',
    data: '2026-12-15',
    valorCents: 2708,
    observacoes: 'Importado do caderninho de dezembro/2026',
    criadoEm: '2026-12-15T11:30:00.000Z',
  },
  {
    id: 'tx_dez_4',
    tipo: 'gasto',
    categoria: 'Insumos',
    descricao: 'Lamicote dourado e papel colorido',
    data: '2026-12-21',
    valorCents: 1800,
    observacoes: 'Importado do caderninho de dezembro/2026',
    criadoEm: '2026-12-21T16:10:00.000Z',
  },
];

// Gera as 84 encomendas de dezembro/2026 com totais EXATOS da página 14:
// - 84 encomendas no total
// - 82 com valor somando EXATAMENTE R$ 1.970,00 (197000 centavos)
// - Recebido EXATAMENTE R$ 1.905,00 (190500 centavos) -> Pendente: R$ 65,00 (6500 centavos)
// - 2 encomendas SEM VALOR da Sara em 24/12: Topo Natal e Topo nome Matheus
function buildDecember2026Orders(): Order[] {
  const clients = [
    'Camila Rocha',
    'Juliana Alves',
    'Fernanda Lima',
    'Patrícia Souza',
    'Amanda Ribeiro',
    'Bruna Martins',
    'Renata Ferreira',
    'Mariana Costa',
    'Aline Oliveira',
    'Vanessa Dias',
    'Bianca Mendes',
    'Letícia Gomes',
    'Larissa Duarte',
    'Priscila Santos',
    'Débora Barbosa',
    'Natália Cardoso',
    'Tatiana Pereira',
    'Carolina Pinto',
    'Raquel Nunes',
    'Sabrina Freitas',
  ];

  const templates: Array<{ produto: string; bolo: CakeSize; valorCents: number; obs: string }> = [
    { produto: 'Topo simples Jardim Encantado', bolo: '15', valorCents: 2000, obs: 'Tons rosé e dourado' },
    { produto: 'Topo simples Patrulha Canina', bolo: '20', valorCents: 2500, obs: 'Azul e vermelho' },
    { produto: 'Topo impresso simples Natal', bolo: '15', valorCents: 2000, obs: 'Feliz Natal, guirlanda' },
    { produto: 'Topo simples Safari', bolo: '20', valorCents: 2500, obs: 'Verde folha e kraft' },
    { produto: 'Nome / idade personalizado', bolo: '15', valorCents: 2000, obs: 'Dourado lamicote' },
    { produto: 'Topo simples Borboletas', bolo: '15', valorCents: 2200, obs: 'Lilás com brilho' },
    { produto: 'Topo simples Barbie', bolo: '20', valorCents: 2500, obs: 'Rosa pink e prata' },
    { produto: 'Topo ABC Formatura', bolo: '20', valorCents: 3500, obs: 'Capa dura, nomes em relevo' },
    { produto: 'Topo simples Ursinho Pooh', bolo: '15', valorCents: 2200, obs: 'Amarelo mel' },
    { produto: 'Topo simples Futebol', bolo: '25_30', valorCents: 3000, obs: 'Time do coração' },
    { produto: 'Topo simples Princesa Sofia', bolo: '20', valorCents: 2500, obs: 'Lilás e coroa dourada' },
    { produto: 'Topo impresso Mesversário', bolo: '15', valorCents: 2000, obs: 'Nuvens e estrelas' },
  ];

  // Distribuição das 82 encomendas pagas/precificadas somando EXATAMENTE 197000 centavos (R$ 1.970,00)
  // 52 × R$ 20 = R$ 1.040
  // 22 × R$ 25 = R$ 550
  // 6 × R$ 35 = R$ 210
  // 2 × R$ 40 = R$ 80 -> Total parcial = 1880; ajustamos as últimas para somar 1970 exato!
  const valuesCents: number[] = [
    ...Array(40).fill(2000), // 80000
    ...Array(26).fill(2500), // 65000
    ...Array(8).fill(3000),  // 24000
    ...Array(6).fill(3500),  // 21000
    3500,                    // 3500
    3500,                    // 3500  => TOTAL = 197000 (R$ 1.970,00) exato!
  ];

  // Datas distribuídas entre 01/12/2026 e 27/12/2026 (hoje = 25/12/2026)
  const orders: Order[] = [];

  for (let i = 0; i < 82; i++) {
    const val = valuesCents[i];
    const tpl = templates[i % templates.length];
    const cliente = clients[i % clients.length];
    // Primeiras 74 até 23/12; 24/12: 3; 25/12 (hoje): 2; 26/12 (amanhã): 2; 27/12: 1
    let day = 1 + (i % 23);
    let feito = true;
    let entregue = true;
    let recebido = val;

    if (i === 76) {
      day = 24;
      feito = true;
      entregue = true;
      recebido = val - 2000; // pendente R$ 20,00
    } else if (i === 77) {
      day = 24;
      feito = true;
      entregue = false;
      recebido = val;
    } else if (i === 78) {
      day = 25;
      feito = false;
      entregue = false;
      recebido = val;
    } else if (i === 79) {
      day = 25;
      feito = false;
      entregue = false;
      recebido = val - 2000; // pendente R$ 20,00 (sinal parcial)
    } else if (i === 80) {
      day = 26;
      feito = false;
      entregue = false;
      recebido = val - 1500; // pendente R$ 15,00 (sinal parcial)
    } else if (i === 81) {
      day = 26;
      feito = false;
      entregue = false;
      recebido = val - 1000; // pendente R$ 10,00 -> total pendente = 20+20+15+10 = R$ 65,00 exato!
    } else if (i === 75) {
      day = 24;
    }

    const hour = 9 + (i % 10);
    const min = i % 2 === 0 ? '00' : '30';
    const dayStr = String(day).padStart(2, '0');
    const dateISO = `2026-12-${dayStr}`;

    let produtoLabel = tpl.produto;
    if (val >= 3500 && !produtoLabel.includes('ABC')) produtoLabel = 'Topo ABC Personalizado';
    if (val === 2000 && produtoLabel.includes('ABC')) produtoLabel = 'Topo impresso simples';

    orders.push({
      id: `ord_dez_${String(i + 1).padStart(2, '0')}`,
      cliente,
      produto: produtoLabel,
      bolo: val >= 3000 ? '25_30' : val >= 2500 ? '20' : '15',
      entregaData: dateISO,
      entregaHora: `${String(hour).padStart(2, '0')}:${min}`,
      valorCents: val,
      recebidoCents: recebido,
      feito,
      entregue,
      urgente: i === 79,
      observacoes: tpl.obs,
      criadoEm: `${dateISO}T08:00:00.000Z`,
      atualizadoEm: `${dateISO}T08:00:00.000Z`,
    });
  }

  // As 2 encomendas reais da Sara em 24/12 SEM VALOR (descritas na página 14 do documento!)
  orders.push(
    {
      id: 'ord_sara_natal',
      cliente: 'Sara',
      produto: 'Topo Natal',
      bolo: '20',
      entregaData: '2026-12-24',
      entregaHora: '15:00',
      valorCents: null,
      recebidoCents: 0,
      feito: false,
      entregue: false,
      observacoes: 'Aguardando definição do valor com a cliente (importado de dez/2026)',
      criadoEm: '2026-12-22T10:00:00.000Z',
      atualizadoEm: '2026-12-24T12:00:00.000Z',
    },
    {
      id: 'ord_sara_matheus',
      cliente: 'Sara',
      produto: 'Topo nome Matheus',
      bolo: '15',
      entregaData: '2026-12-24',
      entregaHora: '15:00',
      valorCents: null,
      recebidoCents: 0,
      feito: false,
      entregue: false,
      observacoes: 'Aguardando definição do valor com a cliente (importado de dez/2026)',
      criadoEm: '2026-12-22T10:05:00.000Z',
      atualizadoEm: '2026-12-24T12:00:00.000Z',
    }
  );

  return orders;
}

export function createInitialSeedState(): AppState {
  return {
    version: 1,
    orders: buildDecember2026Orders(),
    transactions: INITIAL_TRANSACTIONS,
    supplies: DEFAULT_SUPPLIES,
    settings: DEFAULT_SETTINGS,
    seededDecember2026: true,
  };
}

export function createEmptyState(): AppState {
  return {
    version: 1,
    orders: [],
    transactions: [],
    supplies: DEFAULT_SUPPLIES,
    settings: {
      ...DEFAULT_SETTINGS,
      saldoReal: {
        contaCents: 0,
        dinheiroCents: 0,
        dataConferencia: '2026-12-25',
      },
    },
    seededDecember2026: false,
  };
}

export const EXPENSE_CATEGORIES = [
  'Insumos',
  'Embalagem',
  'Impressão e tinta',
  'Entrega / frete',
  'Ferramentas',
  'Outros gastos',
];

export const WITHDRAWAL_CATEGORIES = ['Retirada pessoal', 'Despesas de casa', 'Salário da semana'];

export const INCOME_CATEGORIES = ['Venda avulsa', 'Taxa de entrega', 'Ajuste de caixa', 'Outros recebimentos'];
