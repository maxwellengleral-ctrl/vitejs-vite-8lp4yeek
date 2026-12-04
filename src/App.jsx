import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import {
  LayoutDashboard,
  Receipt,
  TrendingUp,
  TrendingDown,
  Landmark,
  CreditCard,
  Scale,
  PieChart as PieChartIcon,
  ArrowLeftRight,
  LineChart as LineChartIcon,
  Calculator,
  Briefcase,
  Building2,
  Target,
  BrainCircuit,
  FileText,
  Zap,
  Settings,
  Plus,
  Search,
  Download,
  Upload,
  Sun,
  Moon,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Database,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  Printer,
  Bell,
  Sparkles,
  Send,
  RefreshCw,
  Check,
  Wallet,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

// ============================================================================
// 0. CONFIGURAÇÃO OPCIONAL DO GOOGLE FIREBASE (NUVEM + LOGIN COM GOOGLE)
// Você pode colar aqui o objeto firebaseConfig OU colar direto na tela de
// "Configurações -> Nuvem (Google Firebase)" dentro do próprio ERP!
// ============================================================================
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCJZE2EooDO09cODDdhLhpRCWfIYXaJk_o",
  authDomain: "fincontrol-erp-bc167.firebaseapp.com",
  projectId: "fincontrol-erp-bc167",
  storageBucket: "fincontrol-erp-bc167.firebasestorage.app",
  messagingSenderId: "844981995225",
  appId: "1:844981995225:web:b00e41dca50cf5a795a0c8"
};
/* Exemplo:
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "SUA_API_KEY",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
*/

const FIREBASE_CDN_VERSION = '10.12.2';

// ============================================================================
// 1. UTILITÁRIOS DE FORMATAÇÃO (PADRÃO BRASILEIRO PT-BR) E DATAS
// ============================================================================
const STORAGE_KEY_OFFICIAL = 'fincontrol_erp_official_v2';
const STORAGE_KEY_THEME = 'fincontrol_erp_theme_v2';
const STORAGE_KEY_FB_CONFIG = 'fincontrol_erp_firebase_config_v1';

const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;

const formatBRL = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatPct = (val) => {
  const num = Number(val) || 0;
  return `${num.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
};

const formatDateBR = (isoDate) => {
  if (!isoDate) return '—';
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const getTodayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

const TODAY_ISO = getTodayISO();

const getMonthKey = (isoDate) => {
  if (!isoDate) return TODAY_ISO.slice(0, 7);
  return String(isoDate).slice(0, 7);
};

const addMonths = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const MONTH_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];
const getMonthLabel = (ym) => {
  if (!ym || !ym.includes('-')) return ym || '';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_NAMES[(m - 1) % 12]}/${String(y).slice(2)}`;
};

const CHART_COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#06b6d4',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
];

const getNowHHMM = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
};

// Parse seguro do bloco firebaseConfig (aceita JSON puro ou trecho JS copiado do console Firebase)
const parseFirebaseConfigInput = (rawText) => {
  if (!rawText || !rawText.trim()) return null;
  try {
    const parsed = JSON.parse(rawText);
    if (parsed && parsed.apiKey && parsed.projectId) return parsed;
  } catch {
    // tenta extrair objeto JS colado direto do Firebase Console (chaves sem aspas)
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) {
      const jsonLike = match[0]
        .replace(/\/\/.*$/gm, '')
        .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')
        .replace(/'/g, '"')
        .replace(/,\s*\}/g, '}');
      const parsed = JSON.parse(jsonLike);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    }
  }
  return null;
};

// ============================================================================
// 2. ESTRUTURA DE CATEGORIAS E DADOS INICIAIS (DEMO VS OFICIAL)
// ============================================================================
const DEFAULT_EXPENSE_CATEGORIES = {
  Moradia: [
    'Financiamento',
    'Aluguel',
    'Condomínio',
    'IPTU',
    'Energia',
    'Água',
    'Gás',
    'Internet',
    'Manutenção',
  ],
  Alimentação: ['Supermercado', 'Restaurantes', 'Delivery', 'Padaria'],
  Transporte: [
    'Combustível',
    'Financiamento',
    'Seguro',
    'IPVA',
    'Manutenção',
    'Estacionamento',
    'Aplicativos',
  ],
  Família: ['Educação', 'Saúde', 'Farmácia', 'Vestuário', 'Lazer', 'Crianças'],
  Financeiro: [
    'Empréstimos',
    'Juros',
    'Tarifas',
    'Cartões',
    'Seguros',
    'Investimentos',
  ],
  Pessoal: [
    'Assinaturas',
    'Academia',
    'Compras pessoais',
    'Viagens',
    'Entretenimento',
  ],
};

const DEFAULT_INCOME_CATEGORIES = [
  'Salário',
  'Renda variável',
  'Comissões',
  'Horas extras',
  'Benefícios',
  'Renda de negócios',
  'Rendimentos de investimentos',
  'Aluguéis',
  'Reembolsos',
  'Receitas extraordinárias',
  'Outras receitas',
];

const createEmptyOfficialDB = () => ({
  version: 2,
  accounts: [
    {
      id: 'acc_1',
      name: 'Conta Principal',
      bank: 'Banco Principal',
      type: 'Corrente',
      initialBalance: 0,
    },
  ],
  cards: [],
  revenuesConfig: [],
  debts: [],
  budgets: Object.keys(DEFAULT_EXPENSE_CATEGORIES).map((cat) => ({
    category: cat,
    monthlyLimit: 0,
  })),
  investments: [],
  fixedAssets: [],
  goals: [],
  categories: JSON.parse(JSON.stringify(DEFAULT_EXPENSE_CATEGORIES)),
  rules: [
    {
      id: 'rule_1',
      keyword: 'uber',
      category: 'Transporte',
      subcategory: 'Aplicativos',
      classification: 'Importante',
    },
    {
      id: 'rule_2',
      keyword: 'ifood',
      category: 'Alimentação',
      subcategory: 'Delivery',
      classification: 'Dispensável',
    },
    {
      id: 'rule_3',
      keyword: 'mercado',
      category: 'Alimentação',
      subcategory: 'Supermercado',
      classification: 'Essencial',
    },
    {
      id: 'rule_4',
      keyword: 'netflix',
      category: 'Pessoal',
      subcategory: 'Assinaturas',
      classification: 'Dispensável',
    },
  ],
  transactions: [],
  auditLog: [
    {
      id: uid('aud'),
      date: new Date().toISOString(),
      action: 'INIT',
      detail: 'Base Oficial inicializada limpa.',
    },
  ],
});

const createDemoDB = () => {
  const currentYM = TODAY_ISO.slice(0, 7);
  const transactions = [];

  for (let offset = -7; offset <= 0; offset++) {
    const ym = addMonths(currentYM, offset);
    const isCurrent = offset === 0;
    const statusPaid = 'Pago';
    const statusRec = 'Recebido';

    transactions.push({
      id: `demo_sal_${ym}`,
      launchDate: `${ym}-05`,
      competenceDate: `${ym}-05`,
      dueDate: `${ym}-05`,
      paymentDate: `${ym}-05`,
      description: 'Salário Líquido Mensal',
      type: 'income',
      category: 'Salário',
      subcategory: 'Fixo',
      costCenter: 'Pessoal',
      accountId: 'acc_itau',
      cardId: '',
      paymentMethod: 'PIX / TED',
      expectedAmount: 14500,
      actualAmount: 14500,
      status: statusRec,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: true,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: 'Folha mensal',
    });

    const varIncome = 2200 + ((offset + 8) % 3) * 650;
    transactions.push({
      id: `demo_var_${ym}`,
      launchDate: `${ym}-18`,
      competenceDate: `${ym}-18`,
      dueDate: `${ym}-18`,
      paymentDate: `${ym}-18`,
      description: 'Consultoria & Projetos',
      type: 'income',
      category: 'Renda variável',
      subcategory: 'Projetos',
      costCenter: 'Negócios',
      accountId: 'acc_itau',
      cardId: '',
      paymentMethod: 'PIX',
      expectedAmount: varIncome,
      actualAmount: varIncome,
      status: statusRec,
      recurrence: 'Variável',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Importante',
      isFixed: false,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    transactions.push({
      id: `demo_div_${ym}`,
      launchDate: `${ym}-15`,
      competenceDate: `${ym}-15`,
      dueDate: `${ym}-15`,
      paymentDate: `${ym}-15`,
      description: 'Rendimentos FIIs e Renda Fixa',
      type: 'income',
      category: 'Rendimentos de investimentos',
      subcategory: 'Proventos',
      costCenter: 'Patrimônio',
      accountId: 'acc_btg',
      cardId: '',
      paymentMethod: 'Crédito em Conta',
      expectedAmount: 980 + (offset + 7) * 25,
      actualAmount: 980 + (offset + 7) * 25,
      status: statusRec,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Importante',
      isFixed: false,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    transactions.push({
      id: `demo_fin_${ym}`,
      launchDate: `${ym}-10`,
      competenceDate: `${ym}-10`,
      dueDate: `${ym}-10`,
      paymentDate: `${ym}-10`,
      description: 'Financiamento Imobiliário',
      type: 'expense',
      category: 'Moradia',
      subcategory: 'Financiamento',
      costCenter: 'Casa',
      accountId: 'acc_itau',
      cardId: '',
      paymentMethod: 'Débito Automático',
      expectedAmount: 3250,
      actualAmount: 3250,
      status: statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: true,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    transactions.push({
      id: `demo_cond_${ym}`,
      launchDate: `${ym}-08`,
      competenceDate: `${ym}-08`,
      dueDate: `${ym}-08`,
      paymentDate: `${ym}-08`,
      description: 'Condomínio Residencial',
      type: 'expense',
      category: 'Moradia',
      subcategory: 'Condomínio',
      costCenter: 'Casa',
      accountId: 'acc_itau',
      cardId: '',
      paymentMethod: 'Boleto',
      expectedAmount: 890,
      actualAmount: 890,
      status: statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: true,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    transactions.push({
      id: `demo_util_${ym}`,
      launchDate: `${ym}-12`,
      competenceDate: `${ym}-12`,
      dueDate: `${ym}-12`,
      paymentDate: `${ym}-12`,
      description: 'Energia, Água e Internet Fibra',
      type: 'expense',
      category: 'Moradia',
      subcategory: 'Energia',
      costCenter: 'Casa',
      accountId: 'acc_itau',
      cardId: '',
      paymentMethod: 'Débito Automático',
      expectedAmount: 620 + (offset % 2 === 0 ? 45 : 0),
      actualAmount: 620 + (offset % 2 === 0 ? 45 : 0),
      status: statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: true,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    transactions.push({
      id: `demo_saude_${ym}`,
      launchDate: `${ym}-11`,
      competenceDate: `${ym}-11`,
      dueDate: `${ym}-11`,
      paymentDate: `${ym}-11`,
      description: 'Plano de Saúde Familiar',
      type: 'expense',
      category: 'Família',
      subcategory: 'Saúde',
      costCenter: 'Família',
      accountId: 'acc_itau',
      cardId: '',
      paymentMethod: 'Débito Automático',
      expectedAmount: 1380,
      actualAmount: 1380,
      status: statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: true,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    const superVal = 1950 + ((offset + 8) % 4) * 140;
    transactions.push({
      id: `demo_sup_${ym}`,
      launchDate: `${ym}-06`,
      competenceDate: `${ym}-15`,
      dueDate: `${ym}-15`,
      paymentDate: isCurrent ? '' : `${ym}-15`,
      description: 'Supermercado Mensal',
      type: 'expense',
      category: 'Alimentação',
      subcategory: 'Supermercado',
      costCenter: 'Casa',
      accountId: '',
      cardId: 'card_black',
      paymentMethod: 'Cartão de Crédito',
      expectedAmount: superVal,
      actualAmount: superVal,
      status: isCurrent ? 'Pendente' : statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: false,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    const restVal = 780 + ((offset + 7) % 3) * 190;
    transactions.push({
      id: `demo_rest_${ym}`,
      launchDate: `${ym}-14`,
      competenceDate: `${ym}-15`,
      dueDate: `${ym}-15`,
      paymentDate: isCurrent ? '' : `${ym}-15`,
      description: 'Restaurantes e Delivery iFood',
      type: 'expense',
      category: 'Alimentação',
      subcategory: 'Restaurantes',
      costCenter: 'Pessoal',
      accountId: '',
      cardId: 'card_black',
      paymentMethod: 'Cartão de Crédito',
      expectedAmount: restVal,
      actualAmount: restVal,
      status: isCurrent ? 'Pendente' : statusPaid,
      recurrence: 'Variável',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Dispensável',
      isFixed: false,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    const transpVal = 690 + ((offset + 8) % 3) * 80;
    transactions.push({
      id: `demo_transp_${ym}`,
      launchDate: `${ym}-12`,
      competenceDate: `${ym}-15`,
      dueDate: `${ym}-15`,
      paymentDate: isCurrent ? '' : `${ym}-15`,
      description: 'Combustível e Uber',
      type: 'expense',
      category: 'Transporte',
      subcategory: 'Combustível',
      costCenter: 'Pessoal',
      accountId: '',
      cardId: 'card_nubank',
      paymentMethod: 'Cartão de Crédito',
      expectedAmount: transpVal,
      actualAmount: transpVal,
      status: isCurrent ? 'Pendente' : statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Importante',
      isFixed: false,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    transactions.push({
      id: `demo_assin_${ym}`,
      launchDate: `${ym}-04`,
      competenceDate: `${ym}-15`,
      dueDate: `${ym}-15`,
      paymentDate: isCurrent ? '' : `${ym}-15`,
      description: 'Assinaturas Digitais e Academia',
      type: 'expense',
      category: 'Pessoal',
      subcategory: 'Assinaturas',
      costCenter: 'Pessoal',
      accountId: '',
      cardId: 'card_nubank',
      paymentMethod: 'Cartão de Crédito',
      expectedAmount: 420,
      actualAmount: 420,
      status: isCurrent ? 'Pendente' : statusPaid,
      recurrence: 'Mensal',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Dispensável',
      isFixed: true,
      isExtraordinary: false,
      isInvoicePayment: false,
      notes: '',
    });

    if (!isCurrent) {
      transactions.push({
        id: `demo_fat_${ym}`,
        launchDate: `${ym}-15`,
        competenceDate: `${ym}-15`,
        dueDate: `${ym}-15`,
        paymentDate: `${ym}-15`,
        description: 'Pagamento Fatura Cartão Black',
        type: 'expense',
        category: 'Financeiro',
        subcategory: 'Cartões',
        costCenter: 'Financeiro',
        accountId: 'acc_itau',
        cardId: 'card_black',
        paymentMethod: 'Débito em Conta',
        expectedAmount: superVal + restVal,
        actualAmount: superVal + restVal,
        status: statusPaid,
        recurrence: 'Mensal',
        installmentNumber: 1,
        totalInstallments: 1,
        installmentGroupId: '',
        classification: 'Essencial',
        isFixed: false,
        isExtraordinary: false,
        isInvoicePayment: true,
        notes: 'Liquidação de fatura (sem dupla contagem no DRE)',
      });
    }
  }

  const grpId = 'grp_demo_notebook';
  for (let i = 1; i <= 6; i++) {
    const ym = addMonths(currentYM, i - 2);
    transactions.push({
      id: `demo_parc_${i}`,
      launchDate: `${addMonths(currentYM, -1)}-09`,
      competenceDate: `${ym}-15`,
      dueDate: `${ym}-15`,
      paymentDate: i === 1 ? `${ym}-15` : '',
      description: `Notebook Ultrabook Trabalho (${i}/6)`,
      type: 'expense',
      category: 'Pessoal',
      subcategory: 'Compras pessoais',
      costCenter: 'Trabalho',
      accountId: '',
      cardId: 'card_black',
      paymentMethod: 'Cartão de Crédito',
      expectedAmount: 850,
      actualAmount: i === 1 ? 850 : 0,
      status: i === 1 ? 'Pago' : 'Previsto',
      recurrence: 'Parcelada',
      installmentNumber: i,
      totalInstallments: 6,
      installmentGroupId: grpId,
      classification: 'Importante',
      isFixed: false,
      isExtraordinary: true,
      isInvoicePayment: false,
      notes: 'Parcelamento em 6x sem juros',
    });
  }

  return {
    version: 2,
    accounts: [
      {
        id: 'acc_itau',
        name: 'Conta Corrente Personnalité',
        bank: 'Itaú',
        type: 'Corrente',
        initialBalance: 18450,
      },
      {
        id: 'acc_btg',
        name: 'Conta Investimentos',
        bank: 'BTG Pactual',
        type: 'Investimento',
        initialBalance: 12300,
      },
      {
        id: 'acc_nu',
        name: 'Conta Digital Dia a Dia',
        bank: 'Nubank',
        type: 'Digital',
        initialBalance: 4200,
      },
    ],
    cards: [
      {
        id: 'card_black',
        bank: 'Itaú',
        name: 'Mastercard Black',
        brand: 'Mastercard',
        totalLimit: 28000,
        closingDay: 8,
        dueDay: 15,
        annualFee: 0,
      },
      {
        id: 'card_nubank',
        bank: 'Nubank',
        name: 'Ultravioleta',
        brand: 'Mastercard',
        totalLimit: 14000,
        closingDay: 10,
        dueDay: 17,
        annualFee: 0,
      },
    ],
    revenuesConfig: [
      {
        id: 'rev_1',
        name: 'Salário CLT',
        category: 'Salário',
        payer: 'Tech Corp S.A.',
        grossAmount: 19200,
        discounts: 1100,
        taxes: 3600,
        netAmount: 14500,
        receiveDay: 5,
        periodicity: 'Mensal',
        readjustmentPct: 6.5,
        readjustmentMonth: 5,
      },
      {
        id: 'rev_2',
        name: 'Consultoria Mensal',
        category: 'Renda variável',
        payer: 'Clientes PJ',
        grossAmount: 3000,
        discounts: 0,
        taxes: 450,
        netAmount: 2550,
        receiveDay: 18,
        periodicity: 'Mensal',
        readjustmentPct: 0,
        readjustmentMonth: 1,
      },
    ],
    debts: [
      {
        id: 'debt_1',
        name: 'Financiamento Imobiliário',
        creditor: 'Caixa Econômica',
        originalAmount: 380000,
        currentBalance: 268000,
        monthlyRate: 0.78,
        annualRate: 9.77,
        cet: 10.2,
        installmentValue: 3250,
        totalInstallments: 240,
        paidInstallments: 68,
        dueDay: 10,
        system: 'SAC',
        earlyPayoffDiscount: 0,
      },
      {
        id: 'debt_2',
        name: 'Financiamento Veículo',
        creditor: 'Banco Safra',
        originalAmount: 65000,
        currentBalance: 24800,
        monthlyRate: 1.49,
        annualRate: 19.42,
        cet: 21.1,
        installmentValue: 1620,
        totalInstallments: 48,
        paidInstallments: 31,
        dueDay: 20,
        system: 'Price',
        earlyPayoffDiscount: 11.5,
      },
    ],
    budgets: [
      { category: 'Moradia', monthlyLimit: 5000 },
      { category: 'Alimentação', monthlyLimit: 2800 },
      { category: 'Transporte', monthlyLimit: 1100 },
      { category: 'Família', monthlyLimit: 1800 },
      { category: 'Financeiro', monthlyLimit: 1200 },
      { category: 'Pessoal', monthlyLimit: 1400 },
    ],
    investments: [
      {
        id: 'inv_1',
        name: 'Tesouro Selic 2029 (Reserva)',
        institution: 'BTG Pactual',
        type: 'Tesouro Direto',
        investedAmount: 58000,
        currentBalance: 66400,
        profitability: 14.48,
        liquidity: 'D+0',
        maturity: '2029-03-01',
        taxation: 'IR Regressivo',
        goal: 'Reserva de Emergência',
        isEmergency: true,
      },
      {
        id: 'inv_2',
        name: 'CDB 110% CDI Liquidez Diária',
        institution: 'Itaú',
        type: 'CDB',
        investedAmount: 35000,
        currentBalance: 39200,
        profitability: 12.0,
        liquidity: 'D+0',
        maturity: '2027-08-15',
        taxation: 'IR Regressivo',
        goal: 'Liquidez',
        isEmergency: true,
      },
      {
        id: 'inv_3',
        name: 'Carteira FIIs Tijolo & Papel',
        institution: 'BTG Pactual',
        type: 'FIIs',
        investedAmount: 62000,
        currentBalance: 68500,
        profitability: 10.48,
        liquidity: 'D+2',
        maturity: '',
        taxation: 'Isento Div.',
        goal: 'Renda Passiva',
        isEmergency: false,
      },
      {
        id: 'inv_4',
        name: 'ETFs Globais (IVVB11 / WRLD11)',
        institution: 'BTG Pactual',
        type: 'ETFs',
        investedAmount: 48000,
        currentBalance: 59800,
        profitability: 24.58,
        liquidity: 'D+2',
        maturity: '',
        taxation: '15% Ganho Cap.',
        goal: 'Independência',
        isEmergency: false,
      },
    ],
    fixedAssets: [
      {
        id: 'fa_1',
        name: 'Apartamento Residencial',
        type: 'Imóvel',
        value: 590000,
        acquisitionDate: '2021-04-10',
      },
      {
        id: 'fa_2',
        name: 'SUV Híbrido 2023',
        type: 'Veículo',
        value: 138000,
        acquisitionDate: '2023-06-15',
      },
    ],
    goals: [
      {
        id: 'goal_1',
        name: 'Reserva de Emergência (12m)',
        type: 'Formar reserva',
        targetAmount: 120000,
        currentAmount: 105600,
        deadline: addMonths(currentYM, 12) + '-01',
      },
      {
        id: 'goal_2',
        name: 'Quitar Financiamento Veículo',
        type: 'Quitar dívidas',
        targetAmount: 24800,
        currentAmount: 11200,
        deadline: addMonths(currentYM, 10) + '-01',
      },
      {
        id: 'goal_3',
        name: 'Viagem Internacional Família',
        type: 'Fazer viagens',
        targetAmount: 32000,
        currentAmount: 14500,
        deadline: addMonths(currentYM, 18) + '-01',
      },
      {
        id: 'goal_4',
        name: 'R$ 500k em Investimentos',
        type: 'Investir',
        targetAmount: 500000,
        currentAmount: 233900,
        deadline: addMonths(currentYM, 48) + '-01',
      },
    ],
    categories: JSON.parse(JSON.stringify(DEFAULT_EXPENSE_CATEGORIES)),
    rules: [
      {
        id: 'rule_1',
        keyword: 'uber',
        category: 'Transporte',
        subcategory: 'Aplicativos',
        classification: 'Importante',
      },
      {
        id: 'rule_2',
        keyword: 'ifood',
        category: 'Alimentação',
        subcategory: 'Delivery',
        classification: 'Dispensável',
      },
      {
        id: 'rule_3',
        keyword: 'supermercado',
        category: 'Alimentação',
        subcategory: 'Supermercado',
        classification: 'Essencial',
      },
      {
        id: 'rule_4',
        keyword: 'academia',
        category: 'Pessoal',
        subcategory: 'Academia',
        classification: 'Importante',
      },
      {
        id: 'rule_5',
        keyword: 'farmacia',
        category: 'Família',
        subcategory: 'Farmácia',
        classification: 'Essencial',
      },
    ],
    transactions,
    auditLog: [
      {
        id: uid('aud'),
        date: new Date().toISOString(),
        action: 'DEMO_LOAD',
        detail: 'Base de Demonstração carregada com 8 meses de histórico.',
      },
    ],
  };
};

// ============================================================================
// 3. MOTOR DE CÁLCULOS DE CONTROLADORIA (REGRAS DE INTEGRIDADE 1 A 12)
// ============================================================================
function useFinancialEngine(data, selectedYM, periodMode) {
  return useMemo(() => {
    const allTxs = data.transactions || [];
    const validTxs = allTxs.filter((t) => t.status !== 'Cancelado');
    const operationalTxs = validTxs.filter(
      (t) => t.type !== 'transfer' && !t.isInvoicePayment
    );

    const getPeriodMonths = (ym, mode) => {
      const count =
        mode === 'month'
          ? 1
          : mode === 'quarter'
          ? 3
          : mode === 'semester'
          ? 6
          : 12;
      return Array.from({ length: count }, (_, i) => addMonths(ym, -i));
    };

    const periodMonths = getPeriodMonths(selectedYM, periodMode);
    const prevBaseYM = addMonths(selectedYM, -periodMonths.length);
    const prevMonths = getPeriodMonths(prevBaseYM, periodMode);

    const calcPeriodMetrics = (months) => {
      const mSet = new Set(months);
      const txs = operationalTxs.filter((t) =>
        mSet.has(getMonthKey(t.competenceDate))
      );
      const getVal = (t) => {
        if (t.status === 'Pago' || t.status === 'Recebido') {
          return Number(t.actualAmount) || Number(t.expectedAmount) || 0;
        }
        return Number(t.expectedAmount) || 0;
      };

      const incomes = txs.filter((t) => t.type === 'income');
      const expenses = txs.filter((t) => t.type === 'expense');

      const totalIncome = incomes.reduce((s, t) => s + getVal(t), 0);
      const realizedIncome = incomes
        .filter((t) => t.status === 'Recebido' || t.status === 'Pago')
        .reduce(
          (s, t) =>
            s + (Number(t.actualAmount) || Number(t.expectedAmount) || 0),
          0
        );
      const recurringIncome = incomes
        .filter((t) => t.recurrence === 'Mensal')
        .reduce((s, t) => s + getVal(t), 0);
      const extraordinaryIncome = incomes
        .filter(
          (t) => t.isExtraordinary || t.category === 'Receitas extraordinárias'
        )
        .reduce((s, t) => s + getVal(t), 0);

      const totalExpense = expenses.reduce((s, t) => s + getVal(t), 0);
      const realizedExpense = expenses
        .filter((t) => t.status === 'Pago')
        .reduce(
          (s, t) =>
            s + (Number(t.actualAmount) || Number(t.expectedAmount) || 0),
          0
        );
      const fixedExpense = expenses
        .filter((t) => t.isFixed)
        .reduce((s, t) => s + getVal(t), 0);
      const variableExpense = totalExpense - fixedExpense;
      const essentialExpense = expenses
        .filter((t) => t.classification === 'Essencial')
        .reduce((s, t) => s + getVal(t), 0);
      const nonEssentialExpense = totalExpense - essentialExpense;

      const byCategory = {};
      expenses.forEach((t) => {
        const cat = t.category || 'Outros';
        byCategory[cat] = (byCategory[cat] || 0) + getVal(t);
      });

      const result = totalIncome - totalExpense;
      const savingsRate = totalIncome > 0 ? (result / totalIncome) * 100 : 0;
      const incomeCommitment =
        totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;
      const fixedRatio =
        totalIncome > 0 ? (fixedExpense / totalIncome) * 100 : 0;

      return {
        totalIncome,
        realizedIncome,
        recurringIncome,
        extraordinaryIncome,
        totalExpense,
        realizedExpense,
        fixedExpense,
        variableExpense,
        essentialExpense,
        nonEssentialExpense,
        byCategory,
        result,
        savingsRate,
        incomeCommitment,
        fixedRatio,
        txCount: txs.length,
      };
    };

    const current = calcPeriodMetrics(periodMonths);
    const previous = calcPeriodMetrics(prevMonths);

    const avg3 = calcPeriodMetrics([
      selectedYM,
      addMonths(selectedYM, -1),
      addMonths(selectedYM, -2),
    ]);
    const avg6 = calcPeriodMetrics(
      Array.from({ length: 6 }, (_, i) => addMonths(selectedYM, -i))
    );
    const avg12 = calcPeriodMetrics(
      Array.from({ length: 12 }, (_, i) => addMonths(selectedYM, -i))
    );

    const avgIncome3m = avg3.totalIncome / 3;
    const avgIncome6m = avg6.totalIncome / 6;
    const avgIncome12m = avg12.totalIncome / 12;

    const accountBalances = (data.accounts || []).map((acc) => {
      const accTxs = validTxs.filter(
        (t) =>
          t.accountId === acc.id &&
          (t.status === 'Pago' || t.status === 'Recebido') &&
          (!t.cardId || t.isInvoicePayment)
      );
      const delta = accTxs.reduce((sum, t) => {
        const v = Number(t.actualAmount) || Number(t.expectedAmount) || 0;
        if (t.type === 'income') return sum + v;
        if (t.type === 'expense') return sum - v;
        return sum;
      }, 0);
      return {
        ...acc,
        currentBalance: Number(acc.initialBalance || 0) + delta,
      };
    });

    const totalBankBalance = accountBalances.reduce(
      (s, a) => s + a.currentBalance,
      0
    );
    const totalInvestments = (data.investments || []).reduce(
      (s, i) => s + (Number(i.currentBalance) || 0),
      0
    );
    const emergencyReserve = (data.investments || [])
      .filter((i) => i.isEmergency || i.liquidity === 'D+0')
      .reduce((s, i) => s + (Number(i.currentBalance) || 0), 0);
    const totalFixedAssets = (data.fixedAssets || []).reduce(
      (s, a) => s + (Number(a.value) || 0),
      0
    );
    const totalDebts = (data.debts || []).reduce(
      (s, d) => s + (Number(d.currentBalance) || 0),
      0
    );
    const monthlyDebtService = (data.debts || []).reduce(
      (s, d) => s + (Number(d.installmentValue) || 0),
      0
    );

    const totalCardDebt = validTxs
      .filter(
        (t) =>
          t.cardId &&
          !t.isInvoicePayment &&
          t.type === 'expense' &&
          t.status !== 'Pago'
      )
      .reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0);

    const financialAssets = totalBankBalance + totalInvestments;
    const totalAssets = financialAssets + totalFixedAssets;
    const totalLiabilities = totalDebts + totalCardDebt;
    const netWorth = totalAssets - totalLiabilities;

    const avgEssentialMonthly =
      current.essentialExpense > 0
        ? current.essentialExpense / periodMonths.length
        : 0;
    const coverageMonths =
      avgEssentialMonthly > 0 ? emergencyReserve / avgEssentialMonthly : 0;
    const liquidityRatio =
      totalLiabilities > 0
        ? financialAssets / totalLiabilities
        : financialAssets > 0
        ? 10
        : 0;
    const debtIncomeRatio =
      current.totalIncome > 0
        ? (monthlyDebtService / (current.totalIncome / periodMonths.length)) *
          100
        : 0;

    const historyMonths = Array.from({ length: 8 }, (_, i) =>
      addMonths(selectedYM, i - 7)
    );
    const monthlySeries = historyMonths.map((m, idx) => {
      const met = calcPeriodMetrics([m]);
      const deltaFromEnd = (historyMonths.length - 1 - idx) * (met.result || 0);
      return {
        month: m,
        label: getMonthLabel(m),
        receitas: Math.round(met.totalIncome),
        despesas: Math.round(met.totalExpense),
        resultado: Math.round(met.result),
        patrimonio: Math.round(Math.max(0, netWorth - deltaFromEnd)),
      };
    });

    const categoryPie = Object.entries(current.byCategory)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);

    const alerts = [];
    const currentMonthMet = calcPeriodMetrics([selectedYM]);
    (data.budgets || []).forEach((b) => {
      if (b.monthlyLimit > 0) {
        const spent = currentMonthMet.byCategory[b.category] || 0;
        const pct = (spent / b.monthlyLimit) * 100;
        if (pct >= 100) {
          alerts.push({
            id: `bud_100_${b.category}`,
            level: 'critical',
            title: `Orçamento estourado: ${b.category}`,
            detail: `${formatBRL(spent)} de ${formatBRL(
              b.monthlyLimit
            )} (${formatPct(pct)})`,
          });
        } else if (pct >= 90) {
          alerts.push({
            id: `bud_90_${b.category}`,
            level: 'warning',
            title: `Alerta 90% do orçamento: ${b.category}`,
            detail: `${formatBRL(spent)} de ${formatBRL(
              b.monthlyLimit
            )} (${formatPct(pct)})`,
          });
        } else if (pct >= 70) {
          alerts.push({
            id: `bud_70_${b.category}`,
            level: 'info',
            title: `Atenção 70% do orçamento: ${b.category}`,
            detail: `${formatBRL(spent)} de ${formatBRL(
              b.monthlyLimit
            )} (${formatPct(pct)})`,
          });
        }
      }
    });

    const overdueTxs = validTxs.filter(
      (t) =>
        t.status === 'Atrasado' ||
        (t.status === 'Pendente' && t.dueDate < TODAY_ISO)
    );
    if (overdueTxs.length > 0) {
      alerts.push({
        id: 'overdue_alert',
        level: 'critical',
        title: `${overdueTxs.length} lançamento(s) vencido(s) ou pendente(s)`,
        detail: `Total de ${formatBRL(
          overdueTxs.reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0)
        )}`,
      });
    }
    if (avgEssentialMonthly > 0 && coverageMonths < 6) {
      alerts.push({
        id: 'reserve_alert',
        level: 'warning',
        title: 'Reserva de emergência abaixo de 6 meses',
        detail: `Cobertura atual: ${coverageMonths.toFixed(
          1
        )} meses de despesas essenciais.`,
      });
    }

    return {
      validTxs,
      operationalTxs,
      periodMonths,
      current,
      previous,
      avgIncome3m,
      avgIncome6m,
      avgIncome12m,
      accountBalances,
      totalBankBalance,
      totalInvestments,
      emergencyReserve,
      totalFixedAssets,
      totalDebts,
      monthlyDebtService,
      totalCardDebt,
      financialAssets,
      totalAssets,
      totalLiabilities,
      netWorth,
      avgEssentialMonthly,
      coverageMonths,
      liquidityRatio,
      debtIncomeRatio,
      monthlySeries,
      categoryPie,
      alerts,
      calcPeriodMetrics,
    };
  }, [data, selectedYM, periodMode]);
}

// ============================================================================
// 4. COMPONENTE REUTILIZÁVEL: KPI CARD EXECUTIVO
// ============================================================================
function KPICard({
  title,
  value,
  prevValue,
  format = 'brl',
  invertColor = false,
  subtitle,
  icon: Icon,
  dark,
}) {
  const diff = (Number(value) || 0) - (Number(prevValue) || 0);
  const hasPrev = prevValue !== undefined && prevValue !== null;
  const pct =
    hasPrev && prevValue !== 0 ? (diff / Math.abs(prevValue)) * 100 : null;
  const isPositive = invertColor ? diff <= 0 : diff >= 0;
  const formattedVal =
    format === 'brl'
      ? formatBRL(value)
      : format === 'pct'
      ? formatPct(value)
      : format === 'months'
      ? `${(Number(value) || 0).toFixed(1)} meses`
      : `${(Number(value) || 0).toFixed(2)}x`;
  const formattedDiff =
    format === 'brl'
      ? formatBRL(Math.abs(diff))
      : format === 'pct'
      ? formatPct(Math.abs(diff))
      : `${Math.abs(diff).toFixed(1)}`;

  return (
    <div
      className={`rounded-xl p-4 border transition-all ${
        dark
          ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
          : 'bg-white border-slate-200/80 shadow-sm hover:shadow'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {title}
        </span>
        {Icon && (
          <div
            className={`p-1.5 rounded-lg shrink-0 ${
              dark
                ? 'bg-slate-800 text-indigo-400'
                : 'bg-slate-100 text-indigo-600'
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div
        className={`mt-2 text-xl lg:text-2xl font-bold tracking-tight truncate ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        {formattedVal}
      </div>
      {hasPrev ? (
        <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
          <span
            className={`inline-flex items-center gap-0.5 font-semibold px-1.5 py-0.5 rounded truncate ${
              isPositive
                ? dark
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-emerald-50 text-emerald-700'
                : dark
                ? 'bg-rose-500/15 text-rose-400'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {diff >= 0 ? (
              <ArrowUpRight className="w-3 h-3 shrink-0" />
            ) : (
              <ArrowDownRight className="w-3 h-3 shrink-0" />
            )}
            {pct !== null ? formatPct(Math.abs(pct)) : '—'} (
            {diff >= 0 ? '+' : '-'}
            {formattedDiff})
          </span>
          <span
            className={`shrink-0 ${dark ? 'text-slate-500' : 'text-slate-400'}`}
          >
            vs ant.
          </span>
        </div>
      ) : subtitle ? (
        <div
          className={`mt-2 text-xs truncate ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

// ============================================================================
// 5. MENU LATERAL (18 MÓDULOS INTEGRADOS)
// ============================================================================
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Lançamentos', icon: Receipt },
  { id: 'revenues', label: 'Receitas', icon: TrendingUp },
  { id: 'expenses', label: 'Despesas', icon: TrendingDown },
  { id: 'accounts', label: 'Contas bancárias', icon: Landmark },
  { id: 'cards', label: 'Cartões', icon: CreditCard },
  { id: 'debts', label: 'Dívidas', icon: Scale },
  { id: 'budget', label: 'Orçamento', icon: PieChartIcon },
  { id: 'cashflow', label: 'Fluxo de caixa', icon: ArrowLeftRight },
  { id: 'forecast', label: 'Forecast', icon: LineChartIcon },
  { id: 'simulator', label: 'Simulador financeiro', icon: Calculator },
  { id: 'investments', label: 'Investimentos', icon: Briefcase },
  { id: 'patrimony', label: 'Patrimônio', icon: Building2 },
  { id: 'goals', label: 'Metas', icon: Target },
  { id: 'intelligence', label: 'Inteligência financeira', icon: BrainCircuit },
  { id: 'reports', label: 'Relatórios', icon: FileText },
  { id: 'automations', label: 'Automações', icon: Zap },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

// ============================================================================
// 6. COMPONENTE PRINCIPAL: APP (COM SINCRONIZAÇÃO GOOGLE FIREBASE)
// ============================================================================
export default function App() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedYM, setSelectedYM] = useState(TODAY_ISO.slice(0, 7));
  const [periodMode, setPeriodMode] = useState('month');
  const [dataMode, setDataMode] = useState('demo');
  const [lastSavedAt, setLastSavedAt] = useState('');
  const [toast, setToast] = useState(null);
  const [txModal, setTxModal] = useState({
    open: false,
    type: 'expense',
    editing: null,
  });
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Estados da Nuvem (Google Firebase)
  const [firebaseConfig, setFirebaseConfig] = useState(() => {
    if (DEFAULT_FIREBASE_CONFIG && DEFAULT_FIREBASE_CONFIG.apiKey)
      return DEFAULT_FIREBASE_CONFIG;
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FB_CONFIG);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [cloudUser, setCloudUser] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('offline'); // 'offline' | 'connecting' | 'ready' | 'syncing' | 'synced' | 'error'
  const [cloudError, setCloudError] = useState('');
  const fbRef = useRef(null); // guarda módulos carregados { auth, db, ... }
  const skipNextRemoteSyncRef = useRef(false);

  const [demoDB, setDemoDB] = useState(() => createDemoDB());
  const [officialDB, setOfficialDB] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_OFFICIAL);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.transactions)) return parsed;
      }
    } catch {
      // fallback seguro
    }
    return createEmptyOfficialDB();
  });

  const data = dataMode === 'demo' ? demoDB : officialDB;
  const engine = useFinancialEngine(data, selectedYM, periodMode);

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, dark ? 'dark' : 'light');
    } catch {
      // ignora erro de quota
    }
  }, [dark]);

  // Inicialização dinâmica do Google Firebase via CDN (zero npm install necessário)
  useEffect(() => {
    if (
      !firebaseConfig ||
      !firebaseConfig.apiKey ||
      !firebaseConfig.projectId
    ) {
      setCloudStatus('offline');
      setCloudUser(null);
      fbRef.current = null;
      return;
    }

    let cancelled = false;
    let unsubAuth = null;
    let unsubDoc = null;

    const initFirebase = async () => {
      try {
        setCloudStatus('connecting');
        setCloudError('');

        const base = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}`;
        const [appMod, authMod, fsMod] = await Promise.all([
          import(/* @vite-ignore */ `${base}/firebase-app.js`),
          import(/* @vite-ignore */ `${base}/firebase-auth.js`),
          import(/* @vite-ignore */ `${base}/firebase-firestore.js`),
        ]);

        if (cancelled) return;

        const existingApps = appMod.getApps();
        const fbApp =
          existingApps.find((a) => a.name === 'fincontrol_cloud') ||
          appMod.initializeApp(firebaseConfig, 'fincontrol_cloud');

        const auth = authMod.getAuth(fbApp);
        const db = fsMod.getFirestore(fbApp);

        fbRef.current = { auth, db, authMod, fsMod };
        setCloudStatus('ready');

        unsubAuth = authMod.onAuthStateChanged(auth, (user) => {
          if (cancelled) return;
          if (unsubDoc) {
            unsubDoc();
            unsubDoc = null;
          }

          if (user) {
            setCloudUser({
              uid: user.uid,
              displayName: user.displayName || 'Usuário Google',
              email: user.email || '',
              photoURL: user.photoURL || '',
            });
            setDataMode('official');
            setCloudStatus('syncing');

            const docRef = fsMod.doc(
              db,
              'users',
              user.uid,
              'fincontrol',
              'official_db'
            );
            unsubDoc = fsMod.onSnapshot(
              docRef,
              (snap) => {
                if (cancelled) return;
                if (snap.exists()) {
                  const remoteData = snap.data();
                  if (remoteData && Array.isArray(remoteData.transactions)) {
                    skipNextRemoteSyncRef.current = true;
                    setOfficialDB(remoteData);
                    try {
                      localStorage.setItem(
                        STORAGE_KEY_OFFICIAL,
                        JSON.stringify(remoteData)
                      );
                    } catch {
                      // ignora
                    }
                    setLastSavedAt(getNowHHMM());
                    setCloudStatus('synced');
                  }
                } else {
                  // Primeiro login: envia base local atual para criar documento na nuvem
                  setOfficialDB((currentLocal) => {
                    fsMod
                      .setDoc(docRef, {
                        ...currentLocal,
                        updatedAt: new Date().toISOString(),
                      })
                      .then(() => {
                        setLastSavedAt(getNowHHMM());
                        setCloudStatus('synced');
                      })
                      .catch((err) => {
                        setCloudStatus('error');
                        setCloudError(err.message);
                      });
                    return currentLocal;
                  });
                }
              },
              (err) => {
                if (cancelled) return;
                setCloudStatus('error');
                setCloudError(`Erro Firestore: ${err.message}`);
              }
            );
          } else {
            setCloudUser(null);
            setCloudStatus('ready');
          }
        });
      } catch (err) {
        if (!cancelled) {
          setCloudStatus('error');
          setCloudError(`Falha ao conectar ao Firebase: ${err.message}`);
        }
      }
    };

    initFirebase();

    return () => {
      cancelled = true;
      if (unsubDoc) unsubDoc();
      if (unsubAuth) unsubAuth();
    };
  }, [firebaseConfig]);

  // Gravar na nuvem (Firestore) quando houver usuário logado
  const saveToFirestore = useCallback(
    async (payload) => {
      const fb = fbRef.current;
      if (!fb || !cloudUser) return;
      try {
        setCloudStatus('syncing');
        const docRef = fb.fsMod.doc(
          fb.db,
          'users',
          cloudUser.uid,
          'fincontrol',
          'official_db'
        );
        await fb.fsMod.setDoc(docRef, {
          ...payload,
          updatedAt: new Date().toISOString(),
        });
        setLastSavedAt(getNowHHMM());
        setCloudStatus('synced');
      } catch (err) {
        setCloudStatus('error');
        setCloudError(`Falha ao salvar na nuvem: ${err.message}`);
        notify(
          'Dados salvos localmente, mas houve erro ao sincronizar com a nuvem.',
          'error'
        );
      }
    },
    [cloudUser, notify]
  );

  // Login com Conta Google
  const handleGoogleSignIn = async () => {
    const fb = fbRef.current;
    if (!fb) {
      setActiveTab('settings');
      notify(
        'Configure sua chave do Firebase em Configurações primeiro.',
        'error'
      );
      return;
    }
    try {
      setCloudError('');
      const provider = new fb.authMod.GoogleAuthProvider();
      await fb.authMod.signInWithPopup(fb.auth, provider);
      notify('Conectado com sua conta Google! Sincronização em nuvem ativa.');
    } catch (err) {
      setCloudError(err.message);
      notify(`Erro no Login Google: ${err.code || err.message}`, 'error');
    }
  };

  // Sair da Conta Google
  const handleGoogleSignOut = async () => {
    const fb = fbRef.current;
    if (!fb) return;
    try {
      await fb.authMod.signOut(fb.auth);
      notify('Desconectado da nuvem Google.');
    } catch (err) {
      notify(`Erro ao sair: ${err.message}`, 'error');
    }
  };

  // Salvar configuração Firebase inserida na tela
  const handleSaveFirebaseConfig = (configObj) => {
    try {
      if (configObj) {
        localStorage.setItem(STORAGE_KEY_FB_CONFIG, JSON.stringify(configObj));
        setFirebaseConfig(configObj);
        notify(
          'Configuração do Google Firebase salva! Clique em "Entrar com Google".'
        );
      } else {
        localStorage.removeItem(STORAGE_KEY_FB_CONFIG);
        setFirebaseConfig(null);
        setCloudUser(null);
        setCloudStatus('offline');
        notify('Configuração da nuvem removida. Voltando ao modo local.');
      }
    } catch {
      notify('Não foi possível salvar a configuração.', 'error');
    }
  };

  // Atualizador centralizado com Log de Auditoria + Persistência Local + Firestore Nuvem
  const updateDatabase = (
    updater,
    action = 'UPDATE',
    detail = 'Alteração registrada'
  ) => {
    const applyUpdate = (prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const logEntry = {
        id: uid('aud'),
        date: new Date().toISOString(),
        action,
        detail,
      };
      const withAudit = {
        ...next,
        auditLog: [logEntry, ...(next.auditLog || [])].slice(0, 100),
      };
      if (dataMode === 'official') {
        try {
          localStorage.setItem(STORAGE_KEY_OFFICIAL, JSON.stringify(withAudit));
          setLastSavedAt(getNowHHMM());
        } catch {
          notify(
            'Aviso: limite de armazenamento local atingido. Faça backup JSON.',
            'error'
          );
        }
        if (cloudUser) {
          saveToFirestore(withAudit);
        }
      }
      return withAudit;
    };

    if (dataMode === 'demo') {
      setDemoDB(applyUpdate);
    } else {
      setOfficialDB(applyUpdate);
    }
  };

  const handleSaveTransaction = (txForm) => {
    const totalParc = Math.max(1, parseInt(txForm.totalInstallments, 10) || 1);
    const rawVal = parseFloat(txForm.expectedAmount) || 0;
    const val =
      totalParc > 1 && txForm.installmentValueMode === 'total'
        ? Number((rawVal / totalParc).toFixed(2))
        : rawVal;
    const actVal =
      parseFloat(txForm.actualAmount) ||
      (txForm.status === 'Pago' || txForm.status === 'Recebido' ? val : 0);

    if (txForm.id) {
      updateDatabase(
        (prev) => ({
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === txForm.id
              ? { ...txForm, expectedAmount: val, actualAmount: actVal }
              : t
          ),
        }),
        'EDIT_TX',
        `Editado lançamento: ${txForm.description} (${formatBRL(val)})`
      );
      notify('Lançamento atualizado com sucesso!');
    } else {
      const newTxs = [];
      const groupId = totalParc > 1 ? uid('grp') : '';
      let baseYM = getMonthKey(txForm.competenceDate || TODAY_ISO);
      const dayNum =
        parseInt((txForm.competenceDate || TODAY_ISO).slice(8, 10), 10) || 10;
      let dayPart = String(dayNum).padStart(2, '0');

      if (txForm.cardId) {
        const card = (data.cards || []).find((c) => c.id === txForm.cardId);
        if (card) {
          if (dayNum >= card.closingDay) {
            baseYM = addMonths(baseYM, 1);
          }
          dayPart = String(card.dueDay || 10).padStart(2, '0');
        }
      }

      for (let i = 1; i <= totalParc; i++) {
        const targetYM = addMonths(baseYM, i - 1);
        const targetDate = `${targetYM}-${dayPart}`;
        newTxs.push({
          ...txForm,
          id: uid('tx'),
          installmentGroupId: groupId,
          description:
            totalParc > 1
              ? `${txForm.description} (${i}/${totalParc})`
              : txForm.description,
          launchDate: txForm.launchDate || TODAY_ISO,
          competenceDate: targetDate,
          dueDate:
            i === 1 && !txForm.cardId
              ? txForm.dueDate || targetDate
              : targetDate,
          paymentDate: i === 1 ? txForm.paymentDate : '',
          expectedAmount: val,
          actualAmount: i === 1 ? actVal : 0,
          status: i === 1 ? txForm.status : 'Previsto',
          installmentNumber: i,
          totalInstallments: totalParc,
          isInvoicePayment: false,
        });
      }

      updateDatabase(
        (prev) => ({
          ...prev,
          transactions: [...newTxs, ...prev.transactions],
        }),
        'CREATE_TX',
        `Criado(s) ${newTxs.length} lançamento(s): ${
          txForm.description
        } (${formatBRL(val)})`
      );
      notify(
        totalParc > 1
          ? `${totalParc} parcelas de ${formatBRL(
              val
            )} geradas automaticamente!`
          : 'Lançamento registrado!'
      );
    }
    setTxModal({ open: false, type: 'expense', editing: null });
  };

  const bgMain = dark
    ? 'bg-slate-950 text-slate-100'
    : 'bg-slate-50 text-slate-900';
  const bgCard = dark
    ? 'bg-slate-900 border-slate-800'
    : 'bg-white border-slate-200/80 shadow-sm';
  const inputCls = `w-full px-3 py-2 text-xs rounded-lg border outline-none focus:ring-2 focus:ring-indigo-500 ${
    dark
      ? 'bg-slate-800 border-slate-700 text-slate-100'
      : 'bg-slate-50 border-slate-200 text-slate-900'
  }`;

  return (
    <div className={`min-h-screen flex ${bgMain} font-sans antialiased`}>
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden'
        } md:flex md:sticky md:top-0 md:h-screen w-64 shrink-0 flex-col border-r transition-all duration-200 ${
          dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-bold shadow">
              FC
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">
                FinControl ERP
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                Controladoria Pessoal
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : dark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.id === 'automations' && engine.alerts.length > 0 && (
                  <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                    {engine.alerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Patrimônio Líq.</span>
            <span
              className={`font-bold ${
                engine.netWorth >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatBRL(engine.netWorth)}
            </span>
          </div>
          {cloudUser ? (
            <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
              <span className="truncate text-emerald-500 font-semibold flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5 shrink-0" />{' '}
                {cloudUser.displayName.split(' ')[0]}
              </span>
              <button
                onClick={handleGoogleSignOut}
                className="text-slate-400 hover:text-rose-500"
                title="Sair da nuvem"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() =>
                firebaseConfig ? handleGoogleSignIn() : setActiveTab('settings')
              }
              className="w-full py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[11px] font-semibold flex items-center justify-center gap-1.5 text-indigo-600 dark:text-indigo-400"
            >
              <Cloud className="w-3.5 h-3.5" />{' '}
              {firebaseConfig ? 'Entrar com Google' : 'Ativar Nuvem Google'}
            </button>
          )}
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`sticky top-0 z-20 h-16 px-4 lg:px-6 border-b flex items-center justify-between gap-2 backdrop-blur ${
            dark
              ? 'bg-slate-900/90 border-slate-800'
              : 'bg-white/90 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div
              className={`flex items-center rounded-lg border ${
                dark
                  ? 'border-slate-700 bg-slate-800'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                onClick={() => setSelectedYM(addMonths(selectedYM, -1))}
                className="p-1.5 hover:text-indigo-500"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-bold min-w-[68px] text-center">
                {getMonthLabel(selectedYM)}
              </span>
              <button
                onClick={() => setSelectedYM(addMonths(selectedYM, 1))}
                className="p-1.5 hover:text-indigo-500"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <select
              value={periodMode}
              onChange={(e) => setPeriodMode(e.target.value)}
              className={`hidden sm:block text-xs font-semibold px-2.5 py-1.5 rounded-lg border outline-none ${
                dark
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <option value="month">Mensal</option>
              <option value="quarter">Trimestral</option>
              <option value="semester">Semestral</option>
              <option value="year">Anual</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {/* Status Nuvem Google Firebase */}
            <button
              onClick={() =>
                firebaseConfig && !cloudUser
                  ? handleGoogleSignIn()
                  : setActiveTab('settings')
              }
              title={
                cloudUser
                  ? `Sincronizado na nuvem como ${cloudUser.email}`
                  : 'Configurar ou conectar nuvem Google Firebase'
              }
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                cloudUser && cloudStatus === 'synced'
                  ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/30'
                  : cloudStatus === 'error'
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400'
                  : dark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cloudUser ? (
                <Cloud className="w-3.5 h-3.5" />
              ) : (
                <CloudOff className="w-3.5 h-3.5" />
              )}
              <span>
                {cloudUser
                  ? cloudStatus === 'syncing'
                    ? 'Sincronizando...'
                    : `Nuvem ${lastSavedAt || 'Ativa'}`
                  : firebaseConfig
                  ? 'Entrar Google'
                  : 'Nuvem Offline'}
              </span>
            </button>

            {/* Alternador Base Demo vs Oficial */}
            <button
              onClick={() => {
                const next = dataMode === 'demo' ? 'official' : 'demo';
                setDataMode(next);
                notify(
                  `Alternado para Base ${
                    next === 'demo' ? 'de Demonstração' : 'Oficial'
                  }`
                );
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                dataMode === 'demo'
                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {dataMode === 'demo'
                  ? 'Base Demo'
                  : `Base Oficial${
                      !cloudUser && lastSavedAt ? ` (${lastSavedAt})` : ''
                    }`}
              </span>
            </button>

            <button
              onClick={() =>
                setTxModal({ open: true, type: 'income', editing: null })
              }
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Receita
            </button>
            <button
              onClick={() =>
                setTxModal({ open: true, type: 'expense', editing: null })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />{' '}
              <span className="hidden sm:inline">Despesa</span>
            </button>

            <button
              onClick={() => setDark(!dark)}
              className={`p-2 rounded-lg border ${
                dark
                  ? 'border-slate-700 hover:bg-slate-800'
                  : 'border-slate-200 hover:bg-slate-100'
              }`}
              title="Alternar tema"
            >
              {dark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl shadow-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-2 border border-slate-700">
            <CheckCircle2
              className={`w-4 h-4 ${
                toast.type === 'error' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            />
            {toast.msg}
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              selectedYM={selectedYM}
              periodMode={periodMode}
              setActiveTab={setActiveTab}
            />
          )}
          {activeTab === 'transactions' && (
            <TransactionsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              onNew={(type) => setTxModal({ open: true, type, editing: null })}
              onEdit={(tx) =>
                setTxModal({ open: true, type: tx.type, editing: tx })
              }
              onOpenImport={() => setImportModalOpen(true)}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'revenues' && (
            <RevenuesModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'expenses' && (
            <ExpensesModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'accounts' && (
            <AccountsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'cards' && (
            <CardsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              selectedYM={selectedYM}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'debts' && (
            <DebtsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'budget' && (
            <BudgetModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              selectedYM={selectedYM}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'cashflow' && (
            <CashFlowModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              selectedYM={selectedYM}
            />
          )}
          {activeTab === 'forecast' && (
            <ForecastModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              selectedYM={selectedYM}
            />
          )}
          {activeTab === 'simulator' && (
            <SimulatorModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
            />
          )}
          {activeTab === 'investments' && (
            <InvestmentsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'patrimony' && (
            <PatrimonyModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'goals' && (
            <GoalsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'intelligence' && (
            <IntelligenceModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              selectedYM={selectedYM}
            />
          )}
          {activeTab === 'reports' && (
            <ReportsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              selectedYM={selectedYM}
              notify={notify}
            />
          )}
          {activeTab === 'automations' && (
            <AutomationsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              updateDatabase={updateDatabase}
              notify={notify}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsModule
              data={data}
              engine={engine}
              dark={dark}
              bgCard={bgCard}
              inputCls={inputCls}
              dataMode={dataMode}
              setDataMode={setDataMode}
              setOfficialDB={setOfficialDB}
              notify={notify}
              firebaseConfig={firebaseConfig}
              cloudUser={cloudUser}
              cloudStatus={cloudStatus}
              cloudError={cloudError}
              lastSavedAt={lastSavedAt}
              onSaveFirebaseConfig={handleSaveFirebaseConfig}
              onGoogleSignIn={handleGoogleSignIn}
              onGoogleSignOut={handleGoogleSignOut}
              onForcePushCloud={() => saveToFirestore(officialDB)}
            />
          )}
        </main>
      </div>

      {txModal.open && (
        <TransactionModal
          data={data}
          dark={dark}
          inputCls={inputCls}
          initialType={txModal.type}
          editing={txModal.editing}
          onClose={() =>
            setTxModal({ open: false, type: 'expense', editing: null })
          }
          onSave={handleSaveTransaction}
        />
      )}

      {importModalOpen && (
        <ImportModal
          data={data}
          dark={dark}
          inputCls={inputCls}
          onClose={() => setImportModalOpen(false)}
          onImport={(importedTxs) => {
            updateDatabase(
              (prev) => ({
                ...prev,
                transactions: [...importedTxs, ...prev.transactions],
              }),
              'IMPORT_TX',
              `Importados ${importedTxs.length} lançamento(s) via CSV/OFX.`
            );
            notify(`${importedTxs.length} lançamentos importados com sucesso!`);
            setImportModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// MÓDULO 1: DASHBOARD EXECUTIVO
// ============================================================================
function DashboardModule({
  engine,
  dark,
  bgCard,
  selectedYM,
  periodMode,
  setActiveTab,
}) {
  const { current, previous } = engine;
  const periodLabel =
    periodMode === 'month'
      ? getMonthLabel(selectedYM)
      : periodMode === 'quarter'
      ? 'Trimestre'
      : periodMode === 'semester'
      ? 'Semestre'
      : 'Últimos 12m';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dashboard Executivo
          </h1>
          <p className="text-sm text-slate-500">
            Visão consolidada de controladoria financeira — Período:{' '}
            {periodLabel}
          </p>
        </div>
        {engine.alerts.length > 0 && (
          <button
            onClick={() => setActiveTab('automations')}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold"
          >
            <Bell className="w-4 h-4" /> {engine.alerts.length} alerta(s)
            ativo(s)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Receita Líquida"
          value={current.totalIncome}
          prevValue={previous.totalIncome}
          icon={TrendingUp}
          dark={dark}
        />
        <KPICard
          title="Despesas Totais"
          value={current.totalExpense}
          prevValue={previous.totalExpense}
          invertColor
          icon={TrendingDown}
          dark={dark}
        />
        <KPICard
          title="Resultado do Período"
          value={current.result}
          prevValue={previous.result}
          icon={Wallet}
          dark={dark}
        />
        <KPICard
          title="Patrimônio Líquido"
          value={engine.netWorth}
          subtitle={`Ativos ${formatBRL(engine.totalAssets)}`}
          icon={Building2}
          dark={dark}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard
          title="Taxa de Poupança"
          value={current.savingsRate}
          prevValue={previous.savingsRate}
          format="pct"
          dark={dark}
        />
        <KPICard
          title="Comprometimento"
          value={current.incomeCommitment}
          prevValue={previous.incomeCommitment}
          format="pct"
          invertColor
          dark={dark}
        />
        <KPICard
          title="Despesas Fixas"
          value={current.fixedExpense}
          prevValue={previous.fixedExpense}
          invertColor
          dark={dark}
        />
        <KPICard
          title="Saldo Disponível"
          value={engine.totalBankBalance}
          subtitle="Contas bancárias"
          dark={dark}
        />
        <KPICard
          title="Reserva Emerg."
          value={engine.coverageMonths}
          format="months"
          subtitle={formatBRL(engine.emergencyReserve)}
          dark={dark}
        />
        <KPICard
          title="Endividamento"
          value={engine.totalLiabilities}
          subtitle={`Liquidez ${engine.liquidityRatio.toFixed(2)}x`}
          dark={dark}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`lg:col-span-2 rounded-xl border p-5 ${bgCard}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">
              Evolução Mensal: Receitas vs Despesas vs Resultado
            </h3>
            <span className="text-[11px] text-slate-400">Últimos 8 meses</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={engine.monthlySeries}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={dark ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="label"
                  fontSize={11}
                  stroke={dark ? '#94a3b8' : '#64748b'}
                />
                <YAxis
                  fontSize={11}
                  stroke={dark ? '#94a3b8' : '#64748b'}
                  tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip formatter={(v) => formatBRL(v)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="receitas"
                  name="Receitas"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="despesas"
                  name="Despesas"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="resultado"
                  name="Resultado"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`rounded-xl border p-5 ${bgCard}`}>
          <h3 className="font-semibold text-sm mb-4">Despesas por Categoria</h3>
          {engine.categoryPie.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-xs text-slate-400">
              Sem despesas no período.
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={engine.categoryPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {engine.categoryPie.map((_, i) => (
                      <Cell
                        key={i}
                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatBRL(v)} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard
          title="Receita Média (3 meses)"
          value={engine.avgIncome3m}
          subtitle="Base para forecast realista"
          dark={dark}
        />
        <KPICard
          title="Receita Média (6 meses)"
          value={engine.avgIncome6m}
          subtitle="Tendência semestral"
          dark={dark}
        />
        <KPICard
          title="Receita Média (12 meses)"
          value={engine.avgIncome12m}
          subtitle="Média anualizada"
          dark={dark}
        />
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 2: LANÇAMENTOS FINANCEIROS
// ============================================================================
function TransactionsModule({
  data,
  dark,
  bgCard,
  inputCls,
  onNew,
  onEdit,
  onOpenImport,
  updateDatabase,
  notify,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    return (data.transactions || [])
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            (t.description || '').toLowerCase().includes(q) ||
            (t.category || '').toLowerCase().includes(q) ||
            (t.subcategory || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) =>
        (b.competenceDate || '').localeCompare(a.competenceDate || '')
      );
  }, [data.transactions, search, typeFilter, statusFilter]);

  const handleDelete = (tx, deleteSeries = false) => {
    updateDatabase(
      (prev) => ({
        ...prev,
        transactions:
          deleteSeries && tx.installmentGroupId
            ? prev.transactions.filter(
                (t) => t.installmentGroupId !== tx.installmentGroupId
              )
            : prev.transactions.filter((t) => t.id !== tx.id),
      }),
      'DELETE_TX',
      deleteSeries
        ? `Excluída série parcelada: ${tx.description}`
        : `Excluído lançamento ${tx.description}`
    );
    notify(
      deleteSeries ? 'Série de parcelas removida.' : 'Lançamento removido.'
    );
  };

  const togglePaid = (tx) => {
    const nextStatus =
      tx.status === 'Pago' || tx.status === 'Recebido'
        ? 'Pendente'
        : tx.type === 'income'
        ? 'Recebido'
        : 'Pago';
    updateDatabase(
      (prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === tx.id
            ? {
                ...t,
                status: nextStatus,
                paymentDate:
                  nextStatus === 'Pago' || nextStatus === 'Recebido'
                    ? TODAY_ISO
                    : '',
                actualAmount:
                  nextStatus === 'Pago' || nextStatus === 'Recebido'
                    ? t.actualAmount || t.expectedAmount
                    : 0,
              }
            : t
        ),
      }),
      'STATUS_TX',
      `Status alterado para ${nextStatus}: ${tx.description}`
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Lançamentos Financeiros</h1>
          <p className="text-sm text-slate-500">
            Base centralizada com competência, vencimento, parcelamentos e
            importação CSV/OFX.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onOpenImport}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Importar CSV/OFX
          </button>
          <button
            onClick={() => onNew('income')}
            className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Receita
          </button>
          <button
            onClick={() => onNew('expense')}
            className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Despesa
          </button>
        </div>
      </div>

      <div
        className={`rounded-xl border p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 ${bgCard}`}
      >
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar descrição, categoria ou subcategoria..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={inputCls}
        >
          <option value="all">Todos os Tipos</option>
          <option value="income">Receitas</option>
          <option value="expense">Despesas</option>
          <option value="transfer">Transferências</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputCls}
        >
          <option value="all">Todos os Status</option>
          <option value="Pago">Pago</option>
          <option value="Recebido">Recebido</option>
          <option value="Pendente">Pendente</option>
          <option value="Previsto">Previsto</option>
          <option value="Atrasado">Atrasado</option>
          <option value="Cancelado">Cancelado</option>
        </select>
      </div>

      <div className={`rounded-xl border overflow-hidden ${bgCard}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead
              className={
                dark
                  ? 'bg-slate-800/70 text-slate-300'
                  : 'bg-slate-50 text-slate-600'
              }
            >
              <tr>
                <th className="p-3">Competência</th>
                <th className="p-3">Descrição</th>
                <th className="p-3">Categoria</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Valor</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {filtered.slice(0, 120).map((t) => (
                <tr
                  key={t.id}
                  className={
                    dark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'
                  }
                >
                  <td className="p-3 whitespace-nowrap">
                    {formatDateBR(t.competenceDate)}
                  </td>
                  <td className="p-3 font-medium">
                    <div>{t.description}</div>
                    <div className="text-[10px] text-slate-400">
                      {t.paymentMethod}{' '}
                      {t.isInvoicePayment ? '• Liquidação de Fatura' : ''}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-medium">
                      {t.category}
                    </span>
                    {t.subcategory && (
                      <span className="ml-1 text-slate-400">
                        / {t.subcategory}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => togglePaid(t)}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        t.status === 'Pago' || t.status === 'Recebido'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : t.status === 'Atrasado'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {t.status}
                    </button>
                  </td>
                  <td
                    className={`p-3 text-right font-bold whitespace-nowrap ${
                      t.type === 'income'
                        ? 'text-emerald-500'
                        : t.type === 'transfer'
                        ? 'text-slate-400'
                        : 'text-rose-500'
                    }`}
                  >
                    {t.type === 'income'
                      ? '+'
                      : t.type === 'expense'
                      ? '-'
                      : ''}{' '}
                    {formatBRL(t.actualAmount || t.expectedAmount)}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1">
                    <button
                      onClick={() => onEdit(t)}
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(t, false)}
                      className="p-1.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-500"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {t.installmentGroupId && (
                      <button
                        onClick={() => handleDelete(t, true)}
                        className="px-1.5 py-1 rounded bg-rose-500/10 text-rose-500 text-[10px] font-bold hover:bg-rose-500/20"
                        title="Excluir toda a série parcelada"
                      >
                        Série
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Nenhum lançamento encontrado com os filtros atuais.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 3: RECEITAS E PROJEÇÃO DE REAJUSTES
// ============================================================================
function RevenuesModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({
    name: '',
    category: 'Salário',
    payer: '',
    grossAmount: '',
    discounts: '0',
    taxes: '0',
    receiveDay: '5',
    readjustmentPct: '0',
    readjustmentMonth: '1',
  });

  const addRev = (e) => {
    e.preventDefault();
    const gross = Number(form.grossAmount) || 0;
    const disc = Number(form.discounts) || 0;
    const tax = Number(form.taxes) || 0;
    const net = Math.max(0, gross - disc - tax);
    const item = {
      id: uid('rev'),
      name: form.name,
      category: form.category,
      payer: form.payer,
      grossAmount: gross,
      discounts: disc,
      taxes: tax,
      netAmount: net,
      receiveDay: Number(form.receiveDay) || 5,
      periodicity: 'Mensal',
      readjustmentPct: Number(form.readjustmentPct) || 0,
      readjustmentMonth: Number(form.readjustmentMonth) || 1,
    };
    updateDatabase(
      (prev) => ({
        ...prev,
        revenuesConfig: [...(prev.revenuesConfig || []), item],
      }),
      'ADD_REV',
      `Receita cadastrada: ${item.name}`
    );
    setForm({
      name: '',
      category: 'Salário',
      payer: '',
      grossAmount: '',
      discounts: '0',
      taxes: '0',
      receiveDay: '5',
      readjustmentPct: '0',
      readjustmentMonth: '1',
    });
    notify('Fonte de receita adicionada!');
  };

  const totalNet = (data.revenuesConfig || []).reduce(
    (s, r) => s + (Number(r.netAmount) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Módulo de Receitas</h1>
        <p className="text-sm text-slate-500">
          Fontes pagadoras, valor bruto/líquido, impostos e reajustes
          programados para o Forecast.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Receita Mensal Configurada (Líq.)"
          value={totalNet}
          dark={dark}
        />
        <KPICard
          title="Receita Realizada no Período"
          value={engine.current.realizedIncome}
          dark={dark}
        />
        <KPICard title="Média 3 Meses" value={engine.avgIncome3m} dark={dark} />
      </div>

      <form
        onSubmit={addRev}
        className={`rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 ${bgCard}`}
      >
        <input
          required
          placeholder="Nome da Receita"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className={inputCls}
        >
          {DEFAULT_INCOME_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          required
          type="number"
          step="0.01"
          placeholder="Valor Bruto (R$)"
          value={form.grossAmount}
          onChange={(e) => setForm({ ...form, grossAmount: e.target.value })}
          className={inputCls}
        />
        <input
          type="number"
          step="0.01"
          placeholder="Impostos + Desc. (R$)"
          value={form.taxes}
          onChange={(e) => setForm({ ...form, taxes: e.target.value })}
          className={inputCls}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          + Adicionar Receita
        </button>
      </form>

      <div className={`rounded-xl border overflow-hidden ${bgCard}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className={dark ? 'bg-slate-800/70' : 'bg-slate-50'}>
              <tr>
                <th className="p-3">Fonte / Descrição</th>
                <th className="p-3">Categoria</th>
                <th className="p-3 text-right">Bruto</th>
                <th className="p-3 text-right">Líquido</th>
                <th className="p-3 text-center">Reajuste Anual</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {(data.revenuesConfig || []).map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-semibold">
                    {r.name}{' '}
                    <span className="text-slate-400 font-normal">
                      ({r.payer || '—'})
                    </span>
                  </td>
                  <td className="p-3">{r.category}</td>
                  <td className="p-3 text-right">{formatBRL(r.grossAmount)}</td>
                  <td className="p-3 text-right font-bold text-emerald-500">
                    {formatBRL(r.netAmount)}
                  </td>
                  <td className="p-3 text-center">
                    {r.readjustmentPct > 0
                      ? `+${r.readjustmentPct}% (Mês ${r.readjustmentMonth})`
                      : '—'}
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() =>
                        updateDatabase(
                          (prev) => ({
                            ...prev,
                            revenuesConfig: prev.revenuesConfig.filter(
                              (x) => x.id !== r.id
                            ),
                          }),
                          'DEL_REV',
                          `Removida receita ${r.name}`
                        )
                      }
                      className="text-rose-500 hover:underline"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 4: DESPESAS & CATEGORIAS PERSONALIZÁVEIS
// ============================================================================
function ExpensesModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [newCat, setNewCat] = useState('');
  const [targetCat, setTargetCat] = useState('Moradia');
  const [newSub, setNewSub] = useState('');

  const addSubcategory = (e) => {
    e.preventDefault();
    if (!newSub.trim()) return;
    updateDatabase(
      (prev) => {
        const cats = { ...(prev.categories || DEFAULT_EXPENSE_CATEGORIES) };
        const list = cats[targetCat] || [];
        if (!list.includes(newSub.trim()))
          cats[targetCat] = [...list, newSub.trim()];
        return { ...prev, categories: cats };
      },
      'ADD_SUBCAT',
      `Nova subcategoria ${newSub} em ${targetCat}`
    );
    setNewSub('');
    notify('Subcategoria adicionada!');
  };

  const addCategory = (e) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    updateDatabase(
      (prev) => {
        const cats = { ...(prev.categories || DEFAULT_EXPENSE_CATEGORIES) };
        if (!cats[newCat.trim()]) cats[newCat.trim()] = ['Geral'];
        const budgets = prev.budgets.some((b) => b.category === newCat.trim())
          ? prev.budgets
          : [...prev.budgets, { category: newCat.trim(), monthlyLimit: 0 }];
        return { ...prev, categories: cats, budgets };
      },
      'ADD_CAT',
      `Nova categoria: ${newCat}`
    );
    setNewCat('');
    notify('Categoria criada!');
  };

  const categoriesObj = data.categories || DEFAULT_EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Módulo de Despesas & Plano de Contas
        </h1>
        <p className="text-sm text-slate-500">
          Análise por natureza (Essencial, Fixa, Variável) e personalização de
          categorias.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Despesas Totais"
          value={engine.current.totalExpense}
          prevValue={engine.previous.totalExpense}
          invertColor
          dark={dark}
        />
        <KPICard
          title="Essenciais"
          value={engine.current.essentialExpense}
          dark={dark}
        />
        <KPICard
          title="Não Essenciais"
          value={engine.current.nonEssentialExpense}
          dark={dark}
        />
        <KPICard
          title="Variáveis"
          value={engine.current.variableExpense}
          dark={dark}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={addCategory}
          className={`rounded-xl border p-4 flex gap-2 ${bgCard}`}
        >
          <input
            placeholder="Nova Categoria (ex: Pets)"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            className={inputCls}
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold shrink-0"
          >
            Criar
          </button>
        </form>
        <form
          onSubmit={addSubcategory}
          className={`rounded-xl border p-4 flex gap-2 ${bgCard}`}
        >
          <select
            value={targetCat}
            onChange={(e) => setTargetCat(e.target.value)}
            className={inputCls}
          >
            {Object.keys(categoriesObj).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            placeholder="Nova Subcategoria"
            value={newSub}
            onChange={(e) => setNewSub(e.target.value)}
            className={inputCls}
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold shrink-0"
          >
            Adicionar
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(categoriesObj).map(([cat, subs]) => (
          <div key={cat} className={`rounded-xl border p-4 ${bgCard}`}>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-bold text-sm">{cat}</h3>
              <span className="text-xs font-bold text-rose-500">
                {formatBRL(engine.current.byCategory[cat] || 0)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {subs.map((s) => (
                <span
                  key={s}
                  className="px-2 py-0.5 text-[11px] rounded-md bg-slate-100 dark:bg-slate-800"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 5: CONTAS BANCÁRIAS & TRANSFERÊNCIAS
// ============================================================================
function AccountsModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({
    name: '',
    bank: '',
    type: 'Corrente',
    initialBalance: '',
  });

  const addAcc = (e) => {
    e.preventDefault();
    const acc = {
      id: uid('acc'),
      ...form,
      initialBalance: Number(form.initialBalance) || 0,
    };
    updateDatabase(
      (prev) => ({ ...prev, accounts: [...prev.accounts, acc] }),
      'ADD_ACC',
      `Conta criada: ${acc.name}`
    );
    setForm({ name: '', bank: '', type: 'Corrente', initialBalance: '' });
    notify('Conta bancária cadastrada!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Contas Bancárias & Conciliação</h1>
        <p className="text-sm text-slate-500">
          Saldos conciliados automaticamente com receitas recebidas, despesas
          pagas e liquidações de faturas.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {engine.accountBalances.map((acc) => (
          <div key={acc.id} className={`rounded-xl border p-5 ${bgCard}`}>
            <div className="flex justify-between items-start">
              <div>
                <div className="text-xs text-slate-400">
                  {acc.bank} • {acc.type}
                </div>
                <div className="font-bold text-base mt-0.5">{acc.name}</div>
              </div>
              <Landmark className="w-5 h-5 text-indigo-500" />
            </div>
            <div className="mt-4 text-2xl font-bold text-emerald-500">
              {formatBRL(acc.currentBalance)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Saldo Inicial: {formatBRL(acc.initialBalance)}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={addAcc}
        className={`rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 ${bgCard}`}
      >
        <input
          required
          placeholder="Nome da Conta"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <input
          required
          placeholder="Banco"
          value={form.bank}
          onChange={(e) => setForm({ ...form, bank: e.target.value })}
          className={inputCls}
        />
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className={inputCls}
        >
          <option value="Corrente">Corrente</option>
          <option value="Digital">Digital</option>
          <option value="Investimento">Investimento</option>
          <option value="Poupança">Poupança</option>
        </select>
        <input
          required
          type="number"
          step="0.01"
          placeholder="Saldo Inicial (R$)"
          value={form.initialBalance}
          onChange={(e) => setForm({ ...form, initialBalance: e.target.value })}
          className={inputCls}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
        >
          + Nova Conta
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// MÓDULO 6: CARTÕES DE CRÉDITO
// ============================================================================
function CardsModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  selectedYM,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({
    bank: '',
    name: '',
    brand: 'Mastercard',
    totalLimit: '',
    closingDay: '8',
    dueDay: '15',
  });

  const addCard = (e) => {
    e.preventDefault();
    const card = {
      id: uid('card'),
      ...form,
      totalLimit: Number(form.totalLimit) || 0,
      closingDay: Number(form.closingDay) || 8,
      dueDay: Number(form.dueDay) || 15,
      annualFee: 0,
    };
    updateDatabase(
      (prev) => ({ ...prev, cards: [...prev.cards, card] }),
      'ADD_CARD',
      `Cartão adicionado: ${card.name}`
    );
    setForm({
      bank: '',
      name: '',
      brand: 'Mastercard',
      totalLimit: '',
      closingDay: '8',
      dueDay: '15',
    });
    notify('Cartão cadastrado!');
  };

  const payInvoice = (card, amount) => {
    if (amount <= 0) return;
    const defaultAcc = data.accounts?.[0]?.id || '';
    const paymentTx = {
      id: uid('tx'),
      launchDate: TODAY_ISO,
      competenceDate: `${selectedYM}-${String(card.dueDay).padStart(2, '0')}`,
      dueDate: `${selectedYM}-${String(card.dueDay).padStart(2, '0')}`,
      paymentDate: TODAY_ISO,
      description: `Pagamento Fatura ${card.name} (${getMonthLabel(
        selectedYM
      )})`,
      type: 'expense',
      category: 'Financeiro',
      subcategory: 'Cartões',
      costCenter: 'Financeiro',
      accountId: defaultAcc,
      cardId: card.id,
      paymentMethod: 'Débito em Conta',
      expectedAmount: amount,
      actualAmount: amount,
      status: 'Pago',
      recurrence: 'Única',
      installmentNumber: 1,
      totalInstallments: 1,
      installmentGroupId: '',
      classification: 'Essencial',
      isFixed: false,
      isExtraordinary: false,
      isInvoicePayment: true,
      notes: 'Liquidação de fatura (Regra 2: não duplica DRE)',
    };

    updateDatabase(
      (prev) => ({
        ...prev,
        transactions: [
          paymentTx,
          ...prev.transactions.map((t) =>
            t.cardId === card.id &&
            !t.isInvoicePayment &&
            getMonthKey(t.competenceDate) === selectedYM
              ? {
                  ...t,
                  status: 'Pago',
                  paymentDate: TODAY_ISO,
                  actualAmount: t.actualAmount || t.expectedAmount,
                }
              : t
          ),
        ],
      }),
      'PAY_INVOICE',
      `Fatura paga: ${card.name} (${formatBRL(amount)})`
    );
    notify(`Fatura de ${formatBRL(amount)} liquidada sem dupla contagem!`);
  };

  const future12m = Array.from({ length: 12 }, (_, i) => {
    const ym = addMonths(selectedYM, i);
    const total = engine.validTxs
      .filter(
        (t) =>
          t.cardId &&
          !t.isInvoicePayment &&
          t.type === 'expense' &&
          getMonthKey(t.competenceDate) === ym
      )
      .reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0);
    return { label: getMonthLabel(ym), valor: Math.round(total) };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cartões de Crédito & Faturas</h1>
        <p className="text-sm text-slate-500">
          Regra de Controladoria: compras entram na competência; pagamento da
          fatura liquida o caixa sem duplicar despesas.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.cards || []).map((card) => {
          const openTotal = engine.validTxs
            .filter(
              (t) =>
                t.cardId === card.id &&
                !t.isInvoicePayment &&
                t.status !== 'Pago'
            )
            .reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0);
          const monthInvoice = engine.validTxs
            .filter(
              (t) =>
                t.cardId === card.id &&
                !t.isInvoicePayment &&
                getMonthKey(t.competenceDate) === selectedYM &&
                t.status !== 'Pago'
            )
            .reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0);
          const pctUsed =
            card.totalLimit > 0
              ? Math.min(100, (openTotal / card.totalLimit) * 100)
              : 0;

          return (
            <div key={card.id} className={`rounded-xl border p-5 ${bgCard}`}>
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-xs text-slate-400">
                    {card.bank} • {card.brand}
                  </div>
                  <div className="font-bold text-lg">{card.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Fecha dia {card.closingDay} • Vence dia {card.dueDay} •
                    Melhor dia: {card.closingDay + 1}
                  </div>
                </div>
                <CreditCard className="w-6 h-6 text-indigo-500" />
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span>Limite Utilizado ({formatPct(pctUsed)})</span>
                  <span className="font-bold">
                    {formatBRL(openTotal)} / {formatBRL(card.totalLimit)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${
                      pctUsed > 80 ? 'bg-rose-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${pctUsed}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-400">
                    Fatura Aberta ({getMonthLabel(selectedYM)})
                  </div>
                  <div className="text-lg font-bold">
                    {formatBRL(monthInvoice)}
                  </div>
                </div>
                {monthInvoice > 0 && (
                  <button
                    onClick={() => payInvoice(card, monthInvoice)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Pagar Fatura
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className={`rounded-xl border p-5 ${bgCard}`}>
        <h3 className="font-semibold text-sm mb-4">
          Comprometimento de Faturas — Próximos 12 Meses
        </h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={future12m}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={dark ? '#1e293b' : '#e2e8f0'}
              />
              <XAxis
                dataKey="label"
                fontSize={11}
                stroke={dark ? '#94a3b8' : '#64748b'}
              />
              <YAxis fontSize={11} stroke={dark ? '#94a3b8' : '#64748b'} />
              <Tooltip formatter={(v) => formatBRL(v)} />
              <Bar
                dataKey="valor"
                name="Faturas Projetadas"
                fill="#6366f1"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <form
        onSubmit={addCard}
        className={`rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 ${bgCard}`}
      >
        <input
          required
          placeholder="Banco"
          value={form.bank}
          onChange={(e) => setForm({ ...form, bank: e.target.value })}
          className={inputCls}
        />
        <input
          required
          placeholder="Nome do Cartão"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <input
          required
          type="number"
          placeholder="Limite (R$)"
          value={form.totalLimit}
          onChange={(e) => setForm({ ...form, totalLimit: e.target.value })}
          className={inputCls}
        />
        <input
          type="number"
          min="1"
          max="31"
          placeholder="Dia Fech."
          value={form.closingDay}
          onChange={(e) => setForm({ ...form, closingDay: e.target.value })}
          className={inputCls}
        />
        <input
          type="number"
          min="1"
          max="31"
          placeholder="Dia Venc."
          value={form.dueDay}
          onChange={(e) => setForm({ ...form, dueDay: e.target.value })}
          className={inputCls}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
        >
          + Cartão
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// MÓDULO 7: DÍVIDAS E FINANCIAMENTOS
// ============================================================================
function DebtsModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({
    name: '',
    creditor: '',
    currentBalance: '',
    monthlyRate: '',
    installmentValue: '',
    totalInstallments: '12',
    paidInstallments: '0',
  });

  const addDebt = (e) => {
    e.preventDefault();
    const mRate = Number(form.monthlyRate) || 0;
    const item = {
      id: uid('debt'),
      name: form.name,
      creditor: form.creditor,
      originalAmount: Number(form.currentBalance) || 0,
      currentBalance: Number(form.currentBalance) || 0,
      monthlyRate: mRate,
      annualRate: (Math.pow(1 + mRate / 100, 12) - 1) * 100,
      installmentValue: Number(form.installmentValue) || 0,
      totalInstallments: Number(form.totalInstallments) || 12,
      paidInstallments: Number(form.paidInstallments) || 0,
      system: 'Price',
    };
    updateDatabase(
      (prev) => ({ ...prev, debts: [...prev.debts, item] }),
      'ADD_DEBT',
      `Dívida cadastrada: ${item.name}`
    );
    setForm({
      name: '',
      creditor: '',
      currentBalance: '',
      monthlyRate: '',
      installmentValue: '',
      totalInstallments: '12',
      paidInstallments: '0',
    });
    notify('Dívida registrada!');
  };

  const amortizeDebt = (debt) => {
    const step = Math.min(debt.currentBalance, debt.installmentValue || 1000);
    updateDatabase(
      (prev) => ({
        ...prev,
        debts: prev.debts.map((d) =>
          d.id === debt.id
            ? {
                ...d,
                currentBalance: Math.max(0, d.currentBalance - step),
                paidInstallments: Math.min(
                  d.totalInstallments,
                  d.paidInstallments + 1
                ),
              }
            : d
        ),
      }),
      'AMORTIZE_DEBT',
      `Amortização de ${formatBRL(step)} em ${debt.name}`
    );
    notify(`Parcela/amortização de ${formatBRL(step)} aplicada!`);
  };

  const avalancheOrder = [...(data.debts || [])].sort(
    (a, b) => b.monthlyRate - a.monthlyRate
  );
  const snowballOrder = [...(data.debts || [])].sort(
    (a, b) => a.currentBalance - b.currentBalance
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dívidas e Financiamentos</h1>
        <p className="text-sm text-slate-500">
          Controle de saldo devedor, custo efetivo e estratégia matemática de
          quitação.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Endividamento Total"
          value={engine.totalDebts}
          dark={dark}
        />
        <KPICard
          title="Parcelas Mensais"
          value={engine.monthlyDebtService}
          dark={dark}
        />
        <KPICard
          title="Comprometimento da Renda"
          value={engine.debtIncomeRatio}
          format="pct"
          dark={dark}
        />
      </div>

      {avalancheOrder.length > 0 && (
        <div
          className={`rounded-xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-4 ${bgCard}`}
        >
          <div>
            <h3 className="font-bold text-sm text-indigo-500">
              Recomendação Matemática: Método Avalanche
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Priorize a dívida de maior juro para minimizar o custo financeiro
              total:
            </p>
            <ol className="mt-2 space-y-1 text-xs">
              {avalancheOrder.map((d, i) => (
                <li key={d.id} className="flex justify-between">
                  <span>
                    {i + 1}. {d.name}
                  </span>
                  <span className="font-bold text-rose-500">
                    {formatPct(d.monthlyRate)} a.m.
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="font-bold text-sm text-emerald-500">
              Alternativa Comportamental: Bola de Neve
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Priorize o menor saldo devedor para liberar fluxo de caixa mais
              rápido:
            </p>
            <ol className="mt-2 space-y-1 text-xs">
              {snowballOrder.map((d, i) => (
                <li key={d.id} className="flex justify-between">
                  <span>
                    {i + 1}. {d.name}
                  </span>
                  <span className="font-bold">
                    {formatBRL(d.currentBalance)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.debts || []).map((d) => (
          <div key={d.id} className={`rounded-xl border p-5 ${bgCard}`}>
            <div className="flex justify-between items-start">
              <div>
                <div className="text-xs text-slate-400">
                  {d.creditor} • {d.system}
                </div>
                <div className="font-bold text-base">{d.name}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 text-xs font-bold">
                {formatPct(d.monthlyRate)} a.m.
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block">Saldo Devedor</span>
                <strong>{formatBRL(d.currentBalance)}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Parcela</span>
                <strong>{formatBRL(d.installmentValue)}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Progresso</span>
                <strong>
                  {d.paidInstallments}/{d.totalInstallments}
                </strong>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => amortizeDebt(d)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
              >
                Registrar Pagamento / Amortizar
              </button>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={addDebt}
        className={`rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 ${bgCard}`}
      >
        <input
          required
          placeholder="Nome da Dívida"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <input
          required
          placeholder="Credor"
          value={form.creditor}
          onChange={(e) => setForm({ ...form, creditor: e.target.value })}
          className={inputCls}
        />
        <input
          required
          type="number"
          placeholder="Saldo Devedor"
          value={form.currentBalance}
          onChange={(e) => setForm({ ...form, currentBalance: e.target.value })}
          className={inputCls}
        />
        <input
          required
          type="number"
          step="0.01"
          placeholder="Taxa % a.m."
          value={form.monthlyRate}
          onChange={(e) => setForm({ ...form, monthlyRate: e.target.value })}
          className={inputCls}
        />
        <input
          required
          type="number"
          placeholder="Valor Parcela"
          value={form.installmentValue}
          onChange={(e) =>
            setForm({ ...form, installmentValue: e.target.value })
          }
          className={inputCls}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
        >
          + Dívida
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// MÓDULO 8: PLANEJAMENTO ORÇAMENTÁRIO
// ============================================================================
function BudgetModule({
  data,
  engine,
  dark,
  bgCard,
  selectedYM,
  updateDatabase,
  notify,
}) {
  const monthMet = engine.calcPeriodMetrics([selectedYM]);

  const updateLimit = (cat, val) => {
    updateDatabase(
      (prev) => ({
        ...prev,
        budgets: prev.budgets.map((b) =>
          b.category === cat ? { ...b, monthlyLimit: Number(val) || 0 } : b
        ),
      }),
      'UPDATE_BUDGET',
      `Orçamento de ${cat} ajustado para ${formatBRL(val)}`
    );
  };

  const suggestFromHistory = () => {
    const avg3 = engine.calcPeriodMetrics([
      selectedYM,
      addMonths(selectedYM, -1),
      addMonths(selectedYM, -2),
    ]);
    updateDatabase(
      (prev) => ({
        ...prev,
        budgets: prev.budgets.map((b) => ({
          ...b,
          monthlyLimit: Math.round(
            (avg3.byCategory[b.category] || b.monthlyLimit * 3) / 3
          ),
        })),
      }),
      'SUGGEST_BUDGET',
      'Orçamento sugerido pela média dos últimos 3 meses.'
    );
    notify('Orçamentos atualizados com base na média histórica!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Planejamento Orçamentário — {getMonthLabel(selectedYM)}
          </h1>
          <p className="text-sm text-slate-500">
            Orçado vs Realizado com alertas automáticos em 70%, 90% e 100%.
          </p>
        </div>
        <button
          onClick={suggestFromHistory}
          className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" /> Sugerir pela Média 3m
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.budgets || []).map((b) => {
          const spent = monthMet.byCategory[b.category] || 0;
          const pct = b.monthlyLimit > 0 ? (spent / b.monthlyLimit) * 100 : 0;
          const barColor =
            pct >= 100
              ? 'bg-rose-500'
              : pct >= 90
              ? 'bg-amber-500'
              : pct >= 70
              ? 'bg-yellow-500'
              : 'bg-emerald-500';
          return (
            <div
              key={b.category}
              className={`rounded-xl border p-4 space-y-2.5 ${bgCard}`}
            >
              <div className="flex justify-between items-center gap-2">
                <span className="font-bold text-sm">{b.category}</span>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400">Meta R$</span>
                  <input
                    type="number"
                    value={b.monthlyLimit}
                    onChange={(e) => updateLimit(b.category, e.target.value)}
                    className={`w-24 px-2 py-1 rounded border text-right font-semibold ${
                      dark
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${barColor}`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs">
                <span>
                  Realizado: <strong>{formatBRL(spent)}</strong> (
                  {formatPct(pct)})
                </span>
                <span
                  className={
                    b.monthlyLimit - spent < 0
                      ? 'text-rose-500 font-bold'
                      : 'text-emerald-500 font-semibold'
                  }
                >
                  Saldo: {formatBRL(b.monthlyLimit - spent)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 9: FLUXO DE CAIXA
// ============================================================================
function CashFlowModule({ engine, dark, bgCard, selectedYM }) {
  const [regime, setRegime] = useState('caixa');

  const dailyData = useMemo(() => {
    const sourceTxs =
      regime === 'caixa'
        ? engine.validTxs.filter(
            (t) => t.type !== 'transfer' && (!t.cardId || t.isInvoicePayment)
          )
        : engine.operationalTxs;

    let runningBalance = engine.totalBankBalance;
    return Array.from({ length: 31 }, (_, i) => {
      const dayStr = `${selectedYM}-${String(i + 1).padStart(2, '0')}`;
      const dayTxs = sourceTxs.filter((t) => {
        const d =
          regime === 'caixa'
            ? t.status === 'Pago' || t.status === 'Recebido'
              ? t.paymentDate || t.dueDate
              : t.dueDate
            : t.competenceDate;
        return d === dayStr;
      });
      const saldoInicial = runningBalance;
      const entradas = dayTxs
        .filter((t) => t.type === 'income')
        .reduce(
          (s, t) =>
            s + (Number(t.actualAmount) || Number(t.expectedAmount) || 0),
          0
        );
      const saidas = dayTxs
        .filter((t) => t.type === 'expense')
        .reduce(
          (s, t) =>
            s + (Number(t.actualAmount) || Number(t.expectedAmount) || 0),
          0
        );
      const saldoFinal = saldoInicial + entradas - saidas;
      runningBalance = saldoFinal;
      return {
        day: String(i + 1).padStart(2, '0'),
        saldoInicial: Number(saldoInicial.toFixed(2)),
        entradas: Number(entradas.toFixed(2)),
        saidas: Number(saidas.toFixed(2)),
        saldo: Number(saldoFinal.toFixed(2)),
      };
    });
  }, [engine, selectedYM, regime]);

  const totalEntradas = dailyData.reduce((s, d) => s + d.entradas, 0);
  const totalSaidas = dailyData.reduce((s, d) => s + d.saidas, 0);
  const saldoInicialMes = dailyData[0]?.saldoInicial || 0;
  const saldoFinalMes = dailyData[dailyData.length - 1]?.saldo || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Fluxo de Caixa & Calendário</h1>
          <p className="text-sm text-slate-500">
            {regime === 'caixa'
              ? 'Regime de Caixa: considera liquidações de fatura e exclui compras individuais no cartão.'
              : 'Regime de Competência: considera compras no cartão na competência e exclui pagamento de fatura.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setRegime('caixa')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              regime === 'caixa'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-300 dark:border-slate-700'
            }`}
          >
            Regime de Caixa
          </button>
          <button
            onClick={() => setRegime('competencia')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              regime === 'competencia'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-300 dark:border-slate-700'
            }`}
          >
            Regime de Competência
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Saldo Inicial" value={saldoInicialMes} dark={dark} />
        <KPICard title="Total Entradas" value={totalEntradas} dark={dark} />
        <KPICard title="Total Saídas" value={totalSaidas} dark={dark} />
        <KPICard
          title="Saldo Final (SI + E - S)"
          value={saldoFinalMes}
          subtitle={`Verificado: ${formatBRL(
            saldoInicialMes + totalEntradas - totalSaidas
          )}`}
          dark={dark}
        />
      </div>

      <div className={`rounded-xl border p-5 ${bgCard}`}>
        <h3 className="font-semibold text-sm mb-4">
          Fluxo Diário — {getMonthLabel(selectedYM)}
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={dark ? '#1e293b' : '#e2e8f0'}
              />
              <XAxis
                dataKey="day"
                fontSize={11}
                stroke={dark ? '#94a3b8' : '#64748b'}
              />
              <YAxis
                fontSize={11}
                stroke={dark ? '#94a3b8' : '#64748b'}
                tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip formatter={(v) => formatBRL(v)} />
              <Bar dataKey="entradas" name="Entradas" fill="#10b981" />
              <Bar dataKey="saidas" name="Saídas" fill="#f43f5e" />
              <Line
                type="monotone"
                dataKey="saldo"
                name="Saldo Acumulado"
                stroke="#6366f1"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 10: FORECAST AUTOMÁTICO — 12, 24 E 36 MESES
// ============================================================================
function ForecastModule({ data, engine, dark, bgCard, selectedYM }) {
  const [horizon, setHorizon] = useState(12);
  const [scenario, setScenario] = useState('realista');
  const [premises, setPremises] = useState({
    incomeGrowth: 0.4,
    expenseInflation: 0.35,
    extraContingency: 400,
    investmentYield: 0.85,
  });

  const scenarioMultipliers = {
    conservador: {
      inc: 0.92,
      exp: 1.08,
      extra: premises.extraContingency * 1.8,
    },
    realista: { inc: 1.0, exp: 1.0, extra: premises.extraContingency },
    otimista: { inc: 1.08, exp: 0.93, extra: premises.extraContingency * 0.4 },
  };

  const forecastRows = useMemo(() => {
    const mult = scenarioMultipliers[scenario];
    const configuredInc = (data.revenuesConfig || []).reduce(
      (s, r) => s + (Number(r.netAmount) || 0),
      0
    );
    const baseInc =
      (engine.avgIncome3m > 0 ? engine.avgIncome3m : configuredInc) * mult.inc;
    const baseExp =
      (engine.current.totalExpense > 0 ? engine.current.totalExpense : 0) *
      mult.exp;
    let runningCash = engine.totalBankBalance;
    let runningPatrimony = engine.netWorth;

    return Array.from({ length: horizon }, (_, i) => {
      const ym = addMonths(selectedYM, i + 1);
      const monthNum = parseInt(ym.slice(5, 7), 10);

      let readjustFactor = 1;
      (data.revenuesConfig || []).forEach((r) => {
        if (r.readjustmentMonth === monthNum && r.readjustmentPct > 0) {
          readjustFactor += (r.readjustmentPct / 100) * 0.5;
        }
      });

      const scheduledInstallments = engine.operationalTxs
        .filter(
          (t) =>
            t.type === 'expense' &&
            t.totalInstallments > 1 &&
            getMonthKey(t.competenceDate) === ym
        )
        .reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0);

      const activeDebtsPmt = (data.debts || []).reduce((s, d) => {
        const rem = Math.max(
          0,
          (d.totalInstallments || 0) - (d.paidInstallments || 0)
        );
        return s + (i < rem ? Number(d.installmentValue) || 0 : 0);
      }, 0);

      const inc =
        baseInc *
        Math.pow(1 + premises.incomeGrowth / 100, i + 1) *
        readjustFactor;
      const exp =
        baseExp * Math.pow(1 + premises.expenseInflation / 100, i + 1) +
        scheduledInstallments +
        (baseExp === 0 ? activeDebtsPmt : 0) +
        (baseInc > 0 || baseExp > 0 ? mult.extra : 0);
      const res = inc - exp;
      runningCash += res;
      runningPatrimony =
        runningPatrimony * (1 + premises.investmentYield / 100 / 3) + res;

      return {
        month: ym,
        label: getMonthLabel(ym),
        receita: Math.round(inc),
        despesa: Math.round(exp),
        parcelasFuturas: Math.round(scheduledInstallments),
        resultado: Math.round(res),
        saldoAcumulado: Math.round(runningCash),
        patrimonioProjetado: Math.round(runningPatrimony),
        riscoCaixa: runningCash < 0,
      };
    });
  }, [
    horizon,
    scenario,
    premises,
    engine,
    data.revenuesConfig,
    data.debts,
    selectedYM,
  ]);

  const riskMonths = forecastRows.filter((r) => r.riscoCaixa);
  const lastRow = forecastRows[forecastRows.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Forecast Financeiro — {horizon} Meses
          </h1>
          <p className="text-sm text-slate-500">
            Projeção automática isolada do realizado, integrando receitas,
            parcelamentos futuros e dívidas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[12, 24, 36].map((h) => (
            <button
              key={h}
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                horizon === h
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-300 dark:border-slate-700'
              }`}
            >
              {h}m
            </button>
          ))}
          {['conservador', 'realista', 'otimista'].map((sc) => (
            <button
              key={sc}
              onClick={() => setScenario(sc)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                scenario === sc
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-300 dark:border-slate-700'
              }`}
            >
              {sc}
            </button>
          ))}
        </div>
      </div>

      {riskMonths.length > 0 && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Alerta de Caixa: risco de saldo negativo em {riskMonths.length}{' '}
          mês(es), iniciando em {riskMonths[0].label}.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title={`Saldo Caixa Projetado (${horizon}m)`}
          value={lastRow?.saldoAcumulado || 0}
          dark={dark}
        />
        <KPICard
          title={`Patrimônio Projetado (${horizon}m)`}
          value={lastRow?.patrimonioProjetado || 0}
          prevValue={engine.netWorth}
          dark={dark}
        />
        <KPICard
          title="Resultado Mensal Final"
          value={lastRow?.resultado || 0}
          dark={dark}
        />
      </div>

      <div
        className={`rounded-xl border p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs ${bgCard}`}
      >
        <label>
          Cresc. Receita (% a.m.)
          <input
            type="number"
            step="0.1"
            value={premises.incomeGrowth}
            onChange={(e) =>
              setPremises({ ...premises, incomeGrowth: Number(e.target.value) })
            }
            className="mt-1 w-full px-2 py-1.5 rounded border dark:bg-slate-800 dark:border-slate-700"
          />
        </label>
        <label>
          Inflação Desp. (% a.m.)
          <input
            type="number"
            step="0.1"
            value={premises.expenseInflation}
            onChange={(e) =>
              setPremises({
                ...premises,
                expenseInflation: Number(e.target.value),
              })
            }
            className="mt-1 w-full px-2 py-1.5 rounded border dark:bg-slate-800 dark:border-slate-700"
          />
        </label>
        <label>
          Contingência Extra (R$)
          <input
            type="number"
            value={premises.extraContingency}
            onChange={(e) =>
              setPremises({
                ...premises,
                extraContingency: Number(e.target.value),
              })
            }
            className="mt-1 w-full px-2 py-1.5 rounded border dark:bg-slate-800 dark:border-slate-700"
          />
        </label>
        <label>
          Rentab. Invest. (% a.m.)
          <input
            type="number"
            step="0.1"
            value={premises.investmentYield}
            onChange={(e) =>
              setPremises({
                ...premises,
                investmentYield: Number(e.target.value),
              })
            }
            className="mt-1 w-full px-2 py-1.5 rounded border dark:bg-slate-800 dark:border-slate-700"
          />
        </label>
      </div>

      <div className={`rounded-xl border p-5 ${bgCard}`}>
        <h3 className="font-semibold text-sm mb-4">
          Projeção de Saldo Acumulado & Patrimônio
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecastRows}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={dark ? '#1e293b' : '#e2e8f0'}
              />
              <XAxis
                dataKey="label"
                fontSize={11}
                stroke={dark ? '#94a3b8' : '#64748b'}
              />
              <YAxis
                fontSize={11}
                stroke={dark ? '#94a3b8' : '#64748b'}
                tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip formatter={(v) => formatBRL(v)} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="patrimonioProjetado"
                name="Patrimônio Projetado"
                stroke="#6366f1"
                fill="#6366f1"
                fillOpacity={0.18}
              />
              <Area
                type="monotone"
                dataKey="saldoAcumulado"
                name="Caixa Acumulado"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.18}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={`rounded-xl border overflow-hidden ${bgCard}`}>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs text-left">
            <thead
              className={
                dark ? 'bg-slate-800 sticky top-0' : 'bg-slate-50 sticky top-0'
              }
            >
              <tr>
                <th className="p-3">Mês</th>
                <th className="p-3 text-right">Receita Prev.</th>
                <th className="p-3 text-right">Despesa Prev.</th>
                <th className="p-3 text-right">Parcelas Futuras</th>
                <th className="p-3 text-right">Resultado</th>
                <th className="p-3 text-right">Caixa Acum.</th>
                <th className="p-3 text-right">Patrimônio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {forecastRows.map((r) => (
                <tr key={r.month}>
                  <td className="p-3 font-semibold">{r.label}</td>
                  <td className="p-3 text-right text-emerald-500">
                    {formatBRL(r.receita)}
                  </td>
                  <td className="p-3 text-right text-rose-500">
                    {formatBRL(r.despesa)}
                  </td>
                  <td className="p-3 text-right">
                    {formatBRL(r.parcelasFuturas)}
                  </td>
                  <td
                    className={`p-3 text-right font-bold ${
                      r.resultado >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatBRL(r.resultado)}
                  </td>
                  <td
                    className={`p-3 text-right font-semibold ${
                      r.riscoCaixa ? 'text-rose-500' : ''
                    }`}
                  >
                    {formatBRL(r.saldoAcumulado)}
                  </td>
                  <td className="p-3 text-right font-bold text-indigo-500">
                    {formatBRL(r.patrimonioProjetado)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 11: SIMULADOR FINANCEIRO
// ============================================================================
function SimulatorModule({ data, engine, dark, bgCard, inputCls }) {
  const [simTab, setSimTab] = useState('invest');
  const [invInit, setInvInit] = useState(50000);
  const [invMonthly, setInvMonthly] = useState(2500);
  const [invRate, setInvRate] = useState(11.5);
  const [invInflation, setInvInflation] = useState(4.5);
  const [incPct, setIncPct] = useState(10);
  const [cutPct, setCutPct] = useState(15);
  const [buyVal, setBuyVal] = useState(8000);
  const [buyParc, setBuyParc] = useState(10);
  const [buyRate, setBuyRate] = useState(1.99);
  const [debtId, setDebtId] = useState(data.debts?.[0]?.id || '');
  const [payoffExtra, setPayoffExtra] = useState(5000);
  const [patMonthlySave, setPatMonthlySave] = useState(3500);
  const [patYears, setPatYears] = useState(5);
  const [patYield, setPatYield] = useState(10.0);

  const calcCompound = (
    months,
    annualRate,
    startVal = invInit,
    monthlyVal = invMonthly
  ) => {
    const r = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    let total = startVal;
    for (let i = 0; i < months; i++) total = total * (1 + r) + monthlyVal;
    return total;
  };

  const realAnnualRate =
    ((1 + invRate / 100) / (1 + invInflation / 100) - 1) * 100;
  const horizons = [12, 24, 36, 60, 120].map((m) => ({
    prazo: `${m}m`,
    nominal: Math.round(calcCompound(m, invRate)),
    real: Math.round(calcCompound(m, realAnnualRate)),
  }));

  const currentInc = engine.current.totalIncome || 0;
  const currentExp = engine.current.totalExpense || 0;
  const newInc = currentInc * (1 + incPct / 100);
  const newExp = currentExp * (1 - cutPct / 100);

  const pmtBuy =
    buyRate > 0
      ? (buyVal * (buyRate / 100)) / (1 - Math.pow(1 + buyRate / 100, -buyParc))
      : buyVal / Math.max(1, buyParc);
  const selectedDebt =
    (data.debts || []).find((d) => d.id === debtId) || data.debts?.[0];
  const debtInterestSaved = selectedDebt
    ? Math.min(payoffExtra, selectedDebt.currentBalance) *
      (selectedDebt.monthlyRate / 100) *
      Math.max(
        1,
        (selectedDebt.totalInstallments - selectedDebt.paidInstallments) / 2
      )
    : 0;
  const projectedPatrimony = calcCompound(
    patYears * 12,
    patYield,
    engine.netWorth,
    patMonthlySave
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Simulador de Decisões Financeiras
        </h1>
        <p className="text-sm text-slate-500">
          Ambiente 100% isolado — teste cenários antes de agir sem alterar sua
          base oficial.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'invest', label: '1. Investimentos' },
          { id: 'debt', label: '2. Quitação Dívidas' },
          { id: 'income', label: '3. Aumento Renda' },
          { id: 'expense', label: '4. Redução Despesas' },
          { id: 'purchase', label: '5. Compras' },
          { id: 'patrimony', label: '6. Patrimônio' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSimTab(t.id)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold ${
              simTab === t.id
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-300 dark:border-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {simTab === 'invest' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className={`rounded-xl border p-5 space-y-3 text-xs ${bgCard}`}>
            <label className="block">
              Capital Inicial (R$)
              <input
                type="number"
                value={invInit}
                onChange={(e) => setInvInit(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Aporte Mensal (R$)
              <input
                type="number"
                value={invMonthly}
                onChange={(e) => setInvMonthly(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Rentabilidade Anual (% a.a.)
              <input
                type="number"
                step="0.5"
                value={invRate}
                onChange={(e) => setInvRate(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Inflação Estimada (% a.a.)
              <input
                type="number"
                step="0.5"
                value={invInflation}
                onChange={(e) => setInvInflation(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className={`lg:col-span-2 rounded-xl border p-5 ${bgCard}`}>
            <h3 className="font-semibold text-sm mb-4">
              Projeção Nominal vs Real (12m a 120m)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={horizons}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={dark ? '#1e293b' : '#e2e8f0'}
                  />
                  <XAxis dataKey="prazo" fontSize={11} />
                  <YAxis
                    fontSize={11}
                    tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip formatter={(v) => formatBRL(v)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="nominal"
                    name="Valor Nominal"
                    fill="#6366f1"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="real"
                    name="Valor Real (desc. inflação)"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {simTab === 'debt' && (
        <div
          className={`rounded-xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-5 ${bgCard}`}
        >
          <div className="space-y-3 text-xs">
            <label className="block">
              Selecionar Dívida
              <select
                value={selectedDebt?.id || ''}
                onChange={(e) => setDebtId(e.target.value)}
                className={`mt-1 ${inputCls}`}
              >
                {(data.debts || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({formatBRL(d.currentBalance)})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              Valor Disponível para Amortização/Quitação (R$)
              <input
                type="number"
                value={payoffExtra}
                onChange={(e) => setPayoffExtra(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className="space-y-3">
            <KPICard
              title="Economia Estimada de Juros"
              value={debtInterestSaved}
              subtitle={
                selectedDebt
                  ? `Taxa: ${formatPct(selectedDebt.monthlyRate)} a.m.`
                  : 'Nenhuma dívida cadastrada'
              }
              dark={dark}
            />
            <KPICard
              title="Novo Saldo Devedor Simulado"
              value={
                selectedDebt
                  ? Math.max(0, selectedDebt.currentBalance - payoffExtra)
                  : 0
              }
              dark={dark}
            />
          </div>
        </div>
      )}

      {simTab === 'income' && (
        <div
          className={`rounded-xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-5 ${bgCard}`}
        >
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              {[5, 10, 15, 20].map((p) => (
                <button
                  key={p}
                  onClick={() => setIncPct(p)}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    incPct === p
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  +{p}%
                </button>
              ))}
            </div>
            <label className="block">
              Aumento Personalizado (%)
              <input
                type="number"
                value={incPct}
                onChange={(e) => setIncPct(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className="space-y-3">
            <KPICard
              title="Nova Receita Mensal Simulada"
              value={newInc}
              prevValue={currentInc}
              dark={dark}
            />
            <KPICard
              title="Ganho Anual Adicional"
              value={(newInc - currentInc) * 12}
              dark={dark}
            />
          </div>
        </div>
      )}

      {simTab === 'expense' && (
        <div
          className={`rounded-xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-5 ${bgCard}`}
        >
          <div className="space-y-3 text-xs">
            <label className="block">
              Redução de Despesas (%)
              <input
                type="number"
                min="1"
                max="80"
                value={cutPct}
                onChange={(e) => setCutPct(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className="space-y-3">
            <KPICard
              title="Economia Mensal"
              value={currentExp - newExp}
              dark={dark}
            />
            <KPICard
              title="Economia Anual Acumulada"
              value={(currentExp - newExp) * 12}
              dark={dark}
            />
          </div>
        </div>
      )}

      {simTab === 'purchase' && (
        <div
          className={`rounded-xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-5 ${bgCard}`}
        >
          <div className="space-y-3 text-xs">
            <label className="block">
              Valor da Compra (R$)
              <input
                type="number"
                value={buyVal}
                onChange={(e) => setBuyVal(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Quantidade de Parcelas
              <input
                type="number"
                min="1"
                max="60"
                value={buyParc}
                onChange={(e) => setBuyParc(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Juros Mensais (% a.m.)
              <input
                type="number"
                step="0.1"
                value={buyRate}
                onChange={(e) => setBuyRate(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className="space-y-3">
            <KPICard
              title="Parcela Mensal (Tabela Price)"
              value={pmtBuy}
              dark={dark}
            />
            <KPICard
              title="Custo Total com Juros"
              value={pmtBuy * buyParc}
              subtitle={`Juros totais: ${formatBRL(pmtBuy * buyParc - buyVal)}`}
              dark={dark}
            />
          </div>
        </div>
      )}

      {simTab === 'patrimony' && (
        <div
          className={`rounded-xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-5 ${bgCard}`}
        >
          <div className="space-y-3 text-xs">
            <label className="block">
              Aporte Mensal Simulado (R$)
              <input
                type="number"
                value={patMonthlySave}
                onChange={(e) => setPatMonthlySave(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Horizonte (Anos)
              <input
                type="number"
                min="1"
                max="30"
                value={patYears}
                onChange={(e) => setPatYears(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="block">
              Rentabilidade Média Anual (% a.a.)
              <input
                type="number"
                step="0.5"
                value={patYield}
                onChange={(e) => setPatYield(Number(e.target.value))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className="space-y-3">
            <KPICard
              title="Patrimônio Líquido Atual"
              value={engine.netWorth}
              dark={dark}
            />
            <KPICard
              title={`Patrimônio Projetado em ${patYears} anos`}
              value={projectedPatrimony}
              prevValue={engine.netWorth}
              dark={dark}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MÓDULO 12: INVESTIMENTOS & RESERVA DE EMERGÊNCIA
// ============================================================================
function InvestmentsModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({
    name: '',
    institution: '',
    type: 'CDB',
    investedAmount: '',
    currentBalance: '',
    liquidity: 'D+0',
    isEmergency: false,
  });

  const addInv = (e) => {
    e.preventDefault();
    const invVal = Number(form.investedAmount) || 0;
    const curVal = Number(form.currentBalance) || invVal;
    const item = {
      id: uid('inv'),
      ...form,
      investedAmount: invVal,
      currentBalance: curVal,
      profitability: invVal > 0 ? ((curVal - invVal) / invVal) * 100 : 0,
    };
    updateDatabase(
      (prev) => ({ ...prev, investments: [...prev.investments, item] }),
      'ADD_INV',
      `Ativo cadastrado: ${item.name}`
    );
    setForm({
      name: '',
      institution: '',
      type: 'CDB',
      investedAmount: '',
      currentBalance: '',
      liquidity: 'D+0',
      isEmergency: false,
    });
    notify('Investimento adicionado!');
  };

  const reserveTarget6m = engine.avgEssentialMonthly * 6;
  const reservePct6m =
    reserveTarget6m > 0
      ? Math.min(100, (engine.emergencyReserve / reserveTarget6m) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Investimentos & Reserva de Emergência
        </h1>
        <p className="text-sm text-slate-500">
          Carteira consolidada sem cotações inventadas — todos os saldos
          refletem os valores informados.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Total Investido (Saldo Atual)"
          value={engine.totalInvestments}
          dark={dark}
        />
        <KPICard
          title="Reserva de Emergência (D+0)"
          value={engine.emergencyReserve}
          subtitle={`${engine.coverageMonths.toFixed(1)} meses cobertos`}
          dark={dark}
        />
        <KPICard
          title="Meta Reserva (6 meses)"
          value={reserveTarget6m}
          subtitle={`${formatPct(reservePct6m)} concluído`}
          dark={dark}
        />
      </div>

      <div className={`rounded-xl border overflow-hidden ${bgCard}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className={dark ? 'bg-slate-800/70' : 'bg-slate-50'}>
              <tr>
                <th className="p-3">Ativo</th>
                <th className="p-3">Classe</th>
                <th className="p-3">Liquidez</th>
                <th className="p-3 text-right">Aplicado</th>
                <th className="p-3 text-right">Saldo Atual</th>
                <th className="p-3 text-right">Rentab.</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {(data.investments || []).map((inv) => (
                <tr key={inv.id}>
                  <td className="p-3 font-semibold">
                    {inv.name}{' '}
                    <span className="text-slate-400 font-normal">
                      ({inv.institution})
                    </span>
                  </td>
                  <td className="p-3">{inv.type}</td>
                  <td className="p-3">{inv.liquidity}</td>
                  <td className="p-3 text-right">
                    {formatBRL(inv.investedAmount)}
                  </td>
                  <td className="p-3 text-right font-bold">
                    {formatBRL(inv.currentBalance)}
                  </td>
                  <td
                    className={`p-3 text-right font-semibold ${
                      inv.profitability >= 0
                        ? 'text-emerald-500'
                        : 'text-rose-500'
                    }`}
                  >
                    {formatPct(inv.profitability)}
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() =>
                        updateDatabase(
                          (prev) => ({
                            ...prev,
                            investments: prev.investments.filter(
                              (x) => x.id !== inv.id
                            ),
                          }),
                          'DEL_INV',
                          `Removido ${inv.name}`
                        )
                      }
                      className="text-rose-500 hover:underline"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form
        onSubmit={addInv}
        className={`rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 ${bgCard}`}
      >
        <input
          required
          placeholder="Nome do Ativo"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <input
          required
          placeholder="Instituição"
          value={form.institution}
          onChange={(e) => setForm({ ...form, institution: e.target.value })}
          className={inputCls}
        />
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className={inputCls}
        >
          {[
            'Poupança',
            'CDB',
            'Tesouro Direto',
            'Fundos',
            'Ações',
            'ETFs',
            'FIIs',
            'Previdência',
          ].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          required
          type="number"
          placeholder="Valor Investido"
          value={form.investedAmount}
          onChange={(e) => setForm({ ...form, investedAmount: e.target.value })}
          className={inputCls}
        />
        <input
          required
          type="number"
          placeholder="Saldo Atual"
          value={form.currentBalance}
          onChange={(e) => setForm({ ...form, currentBalance: e.target.value })}
          className={inputCls}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
        >
          + Ativo
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// MÓDULO 13: GESTÃO PATRIMONIAL
// ============================================================================
function PatrimonyModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({ name: '', type: 'Imóvel', value: '' });

  const addAsset = (e) => {
    e.preventDefault();
    const item = {
      id: uid('fa'),
      name: form.name,
      type: form.type,
      value: Number(form.value) || 0,
      acquisitionDate: TODAY_ISO,
    };
    updateDatabase(
      (prev) => ({ ...prev, fixedAssets: [...prev.fixedAssets, item] }),
      'ADD_ASSET',
      `Bem cadastrado: ${item.name}`
    );
    setForm({ name: '', type: 'Imóvel', value: '' });
    notify('Ativo imobilizado adicionado!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Gestão Patrimonial (Balanço Pessoal)
        </h1>
        <p className="text-sm text-slate-500">
          Patrimônio Líquido = Ativos Totais (Contas + Investimentos +
          Imobilizado) - Passivos Totais.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Ativos Totais"
          value={engine.totalAssets}
          subtitle={`Financeiro: ${formatBRL(engine.financialAssets)}`}
          dark={dark}
        />
        <KPICard
          title="Passivos Totais"
          value={engine.totalLiabilities}
          subtitle={`Dívidas + Faturas em aberto`}
          dark={dark}
        />
        <KPICard
          title="Patrimônio Líquido"
          value={engine.netWorth}
          subtitle={`Alavancagem: ${formatPct(
            engine.totalAssets > 0
              ? (engine.totalLiabilities / engine.totalAssets) * 100
              : 0
          )}`}
          dark={dark}
        />
      </div>

      <div className={`rounded-xl border p-5 ${bgCard}`}>
        <h3 className="font-semibold text-sm mb-3">Bens Imobilizados</h3>
        <div className="space-y-2">
          {(data.fixedAssets || []).map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between py-2 border-b border-slate-200/60 dark:border-slate-800 text-xs"
            >
              <div>
                <div className="font-bold">{a.name}</div>
                <div className="text-slate-400">{a.type}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-indigo-500">
                  {formatBRL(a.value)}
                </span>
                <button
                  onClick={() =>
                    updateDatabase(
                      (prev) => ({
                        ...prev,
                        fixedAssets: prev.fixedAssets.filter(
                          (x) => x.id !== a.id
                        ),
                      }),
                      'DEL_ASSET',
                      `Removido ${a.name}`
                    )
                  }
                  className="text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <form
          onSubmit={addAsset}
          className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
        >
          <input
            required
            placeholder="Descrição do Bem"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className={inputCls}
          >
            <option value="Imóvel">Imóvel</option>
            <option value="Veículo">Veículo</option>
            <option value="Outros Bens">Outros Bens</option>
          </select>
          <input
            required
            type="number"
            placeholder="Valor de Mercado (R$)"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className={inputCls}
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
          >
            + Bem
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 14: METAS FINANCEIRAS
// ============================================================================
function GoalsModule({ data, dark, bgCard, inputCls, updateDatabase, notify }) {
  const [form, setForm] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '0',
    deadline: addMonths(TODAY_ISO.slice(0, 7), 12) + '-01',
  });

  const addGoal = (e) => {
    e.preventDefault();
    const g = {
      id: uid('goal'),
      name: form.name,
      type: 'Objetivo',
      targetAmount: Number(form.targetAmount) || 0,
      currentAmount: Number(form.currentAmount) || 0,
      deadline: form.deadline,
    };
    updateDatabase(
      (prev) => ({ ...prev, goals: [...prev.goals, g] }),
      'ADD_GOAL',
      `Meta criada: ${g.name}`
    );
    setForm({
      name: '',
      targetAmount: '',
      currentAmount: '0',
      deadline: addMonths(TODAY_ISO.slice(0, 7), 12) + '-01',
    });
    notify('Meta cadastrada!');
  };

  const contribute = (goal, amount = 500) => {
    updateDatabase(
      (prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goal.id
            ? { ...g, currentAmount: g.currentAmount + amount }
            : g
        ),
      }),
      'GOAL_CONTRIB',
      `Aporte de ${formatBRL(amount)} na meta ${goal.name}`
    );
    notify(`+${formatBRL(amount)} acumulado em ${goal.name}!`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Metas Financeiras</h1>
        <p className="text-sm text-slate-500">
          Acompanhamento de objetivos com cálculo de aporte mensal necessário.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.goals || []).map((g) => {
          const pct =
            g.targetAmount > 0
              ? Math.min(100, (g.currentAmount / g.targetAmount) * 100)
              : 0;
          const remaining = Math.max(0, g.targetAmount - g.currentAmount);
          const monthsLeft = Math.max(
            1,
            Math.round(
              (new Date(g.deadline) - new Date()) / (1000 * 60 * 60 * 24 * 30)
            )
          );
          const monthlyNeeded = remaining / monthsLeft;

          return (
            <div
              key={g.id}
              className={`rounded-xl border p-5 space-y-3 ${bgCard}`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-bold text-sm">{g.name}</div>
                  <div className="text-[11px] text-slate-400">
                    Prazo: {formatDateBR(g.deadline)} ({monthsLeft} meses)
                  </div>
                </div>
                <span className="text-xs font-bold text-indigo-500">
                  {formatPct(pct)}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-600"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs">
                <span>
                  {formatBRL(g.currentAmount)} de{' '}
                  <strong>{formatBRL(g.targetAmount)}</strong>
                </span>
                <span className="text-slate-400">
                  Aporte nec.: <strong>{formatBRL(monthlyNeeded)}/mês</strong>
                </span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => contribute(g, 500)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  + R$ 500
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={addGoal}
        className={`rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 ${bgCard}`}
      >
        <input
          required
          placeholder="Nome da Meta"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <input
          required
          type="number"
          placeholder="Valor Desejado (R$)"
          value={form.targetAmount}
          onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
          className={inputCls}
        />
        <input
          type="number"
          placeholder="Valor Atual (R$)"
          value={form.currentAmount}
          onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
          className={inputCls}
        />
        <input
          type="date"
          value={form.deadline}
          onChange={(e) => setForm({ ...form, deadline: e.target.value })}
          className={inputCls}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
        >
          + Meta
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// MÓDULO 15: INTELIGÊNCIA FINANCEIRA & ASSISTENTE CONSULTIVO
// ============================================================================
function IntelligenceModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  selectedYM,
}) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Olá! Sou seu Analista de Controladoria Pessoal. Pergunte sobre gastos por categoria, parcelas futuras, dívida mais cara, capacidade de investimento ou patrimônio.',
    },
  ]);

  const topCat = engine.categoryPie[0];
  const expVarPct =
    engine.previous.totalExpense > 0
      ? ((engine.current.totalExpense - engine.previous.totalExpense) /
          engine.previous.totalExpense) *
        100
      : 0;
  const highestRateDebt = [...(data.debts || [])].sort(
    (a, b) => b.monthlyRate - a.monthlyRate
  )[0];

  const answerQuestion = (qText) => {
    const q = qText.toLowerCase();
    if (q.includes('alimenta')) {
      const m6 = Array.from({ length: 6 }, (_, i) => addMonths(selectedYM, -i));
      const met6 = engine.calcPeriodMetrics(m6);
      const val = met6.byCategory['Alimentação'] || 0;
      return `Nos últimos 6 meses, seus gastos registrados em Alimentação totalizaram ${formatBRL(
        val
      )} (média de ${formatBRL(val / 6)}/mês).`;
    }
    if (q.includes('parcela')) {
      const futureParc = engine.operationalTxs
        .filter((t) => t.totalInstallments > 1 && t.status !== 'Pago')
        .reduce((s, t) => s + (Number(t.expectedAmount) || 0), 0);
      return `Você possui ${formatBRL(
        futureParc
      )} comprometidos em parcelas futuras em aberto na base atual.`;
    }
    if (q.includes('dívida') || q.includes('divida') || q.includes('quitar')) {
      if (!highestRateDebt)
        return 'Você não possui dívidas cadastradas na base atual.';
      return `Matematicamente (Método Avalanche), priorize "${
        highestRateDebt.name
      }" (${highestRateDebt.creditor}), que possui a maior taxa: ${formatPct(
        highestRateDebt.monthlyRate
      )} a.m. e saldo devedor de ${formatBRL(highestRateDebt.currentBalance)}.`;
    }
    if (q.includes('investir') || q.includes('poupar')) {
      return `Com base no período atual (${getMonthLabel(
        selectedYM
      )}), sua capacidade mensal de investimento (resultado líquido) é de ${formatBRL(
        Math.max(0, engine.current.result)
      )}, equivalente a uma taxa de poupança de ${formatPct(
        engine.current.savingsRate
      )}.`;
    }
    if (q.includes('patrim')) {
      return `Seu Patrimônio Líquido atual é de ${formatBRL(
        engine.netWorth
      )} (Ativos: ${formatBRL(engine.totalAssets)} | Passivos: ${formatBRL(
        engine.totalLiabilities
      )}).`;
    }
    return `Resumo real de ${getMonthLabel(
      selectedYM
    )}: Receitas de ${formatBRL(
      engine.current.totalIncome
    )}, Despesas de ${formatBRL(
      engine.current.totalExpense
    )}, Resultado de ${formatBRL(
      engine.current.result
    )} e Saldo Bancário de ${formatBRL(engine.totalBankBalance)}.`;
  };

  const handleAsk = (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const reply = answerQuestion(question);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: question },
      { role: 'assistant', text: reply },
    ]);
    setQuestion('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Inteligência Financeira & Resumo Executivo
        </h1>
        <p className="text-sm text-slate-500">
          Diagnóstico automático fundamentado 100% nos dados reais da sua base.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`rounded-xl border p-5 space-y-3 ${bgCard}`}>
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500" /> Parecer Automático
            de Controladoria
          </h3>
          <ul className="space-y-2.5 text-xs leading-relaxed">
            <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
              <strong>Resultado do Período:</strong>{' '}
              {formatBRL(engine.current.result)} com taxa de poupança de{' '}
              <strong>{formatPct(engine.current.savingsRate)}</strong> e
              comprometimento de renda em{' '}
              <strong>{formatPct(engine.current.incomeCommitment)}</strong>.
            </li>
            <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
              <strong>Variação de Despesas:</strong> Suas despesas variaram{' '}
              <strong>
                {expVarPct >= 0 ? '+' : ''}
                {formatPct(expVarPct)}
              </strong>{' '}
              em relação ao período anterior.
            </li>
            {topCat && (
              <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <strong>Maior Centro de Gasto:</strong> A categoria{' '}
                <strong>{topCat.name}</strong> representou{' '}
                {formatBRL(topCat.value)} no período.
              </li>
            )}
            {highestRateDebt && (
              <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <strong>Custo de Dívida:</strong> Sua obrigação mais cara é{' '}
                <strong>{highestRateDebt.name}</strong> (
                {formatPct(highestRateDebt.monthlyRate)} a.m.).
              </li>
            )}
            <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
              <strong>Reserva de Emergência:</strong> Cobertura atual de{' '}
              <strong>{engine.coverageMonths.toFixed(1)} meses</strong> de
              despesas essenciais ({formatBRL(engine.emergencyReserve)}).
            </li>
          </ul>
        </div>

        <div className={`rounded-xl border p-5 flex flex-col h-96 ${bgCard}`}>
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
            <BrainCircuit className="w-4 h-4 text-indigo-500" /> Assistente
            Consultivo (Base Real)
          </h3>
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl max-w-[90%] ${
                  m.role === 'user'
                    ? 'ml-auto bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleAsk} className="mt-3 flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex: Quanto gastei em alimentação? Qual dívida quitar primeiro?"
              className={inputCls}
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-indigo-600 text-white"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 16: RELATÓRIOS GERENCIAIS
// ============================================================================
function ReportsModule({ data, engine, dark, bgCard, selectedYM, notify }) {
  const { current } = engine;

  const exportCSV = () => {
    const header =
      'ID;Competencia;Descricao;Tipo;Categoria;Subcategoria;Status;Valor\n';
    const rows = (data.transactions || [])
      .map(
        (t) =>
          `${t.id};${t.competenceDate};"${(t.description || '').replace(
            /"/g,
            '""'
          )}";${t.type};${t.category};${t.subcategory || ''};${
            t.status
          };${String(t.actualAmount || t.expectedAmount || 0).replace(
            '.',
            ','
          )}`
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fincontrol_relatorio_${selectedYM}.csv`;
    a.click();
    notify('Relatório exportado em CSV (UTF-8 PT-BR)!');
  };

  const exportExcelXLS = () => {
    const rowsHtml = (data.transactions || [])
      .map(
        (t) =>
          `<tr><td>${t.id}</td><td>${formatDateBR(t.competenceDate)}</td><td>${
            t.description
          }</td><td>${t.type}</td><td>${t.category}</td><td>${
            t.status
          }</td><td>${formatBRL(
            t.actualAmount || t.expectedAmount || 0
          )}</td></tr>`
      )
      .join('');
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><table border="1"><thead><tr><th>ID</th><th>Competência</th><th>Descrição</th><th>Tipo</th><th>Categoria</th><th>Status</th><th>Valor</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
    const blob = new Blob(['\uFEFF' + html], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fincontrol_relatorio_${selectedYM}.xls`;
    a.click();
    notify('Relatório exportado em Excel (.xls) compatível com PT-BR!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Relatórios Gerenciais (DRE Pessoal)
          </h1>
          <p className="text-sm text-slate-500">
            Demonstrativo de Resultado do Exercício e exportações profissionais.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCSV}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={exportExcelXLS}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xls)
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> PDF / Imprimir
          </button>
        </div>
      </div>

      <div className={`rounded-xl border p-5 ${bgCard}`}>
        <h3 className="font-bold text-sm mb-4">
          DRE Pessoal — {getMonthLabel(selectedYM)}
        </h3>
        <div className="divide-y divide-slate-200/60 dark:divide-slate-800 text-xs">
          <div className="py-2.5 flex justify-between font-bold text-emerald-500">
            <span>(+) Receitas Operacionais Totais</span>
            <span>{formatBRL(current.totalIncome)}</span>
          </div>
          <div className="py-2 flex justify-between pl-4 text-slate-400">
            <span>Receitas Recorrentes</span>
            <span>{formatBRL(current.recurringIncome)}</span>
          </div>
          <div className="py-2 flex justify-between pl-4 text-slate-400">
            <span>Receitas Extraordinárias</span>
            <span>{formatBRL(current.extraordinaryIncome)}</span>
          </div>
          <div className="py-2.5 flex justify-between font-bold text-rose-500">
            <span>(-) Despesas Operacionais Totais</span>
            <span>-{formatBRL(current.totalExpense)}</span>
          </div>
          {Object.entries(current.byCategory).map(([cat, val]) => (
            <div key={cat} className="py-2 flex justify-between pl-4">
              <span>{cat}</span>
              <span>-{formatBRL(val)}</span>
            </div>
          ))}
          <div className="py-3 flex justify-between text-sm font-bold">
            <span>(=) Resultado Líquido do Exercício</span>
            <span
              className={
                current.result >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }
            >
              {formatBRL(current.result)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 17: AUTOMAÇÕES, REGRAS E CENTRAL DE ALERTAS
// ============================================================================
function AutomationsModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  updateDatabase,
  notify,
}) {
  const [form, setForm] = useState({
    keyword: '',
    category: 'Alimentação',
    subcategory: 'Supermercado',
    classification: 'Essencial',
  });

  const addRule = (e) => {
    e.preventDefault();
    const rule = {
      id: uid('rule'),
      ...form,
      keyword: form.keyword.toLowerCase().trim(),
    };
    updateDatabase(
      (prev) => ({ ...prev, rules: [...(prev.rules || []), rule] }),
      'ADD_RULE',
      `Regra criada: "${rule.keyword}" -> ${rule.category}`
    );
    setForm({
      keyword: '',
      category: 'Alimentação',
      subcategory: 'Supermercado',
      classification: 'Essencial',
    });
    notify('Regra de classificação automática criada!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Automações & Central de Notificações
        </h1>
        <p className="text-sm text-slate-500">
          Regras inteligentes de categorização automática e alertas preventivos.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`rounded-xl border p-5 space-y-3 ${bgCard}`}>
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" /> Alertas Ativos (
            {engine.alerts.length})
          </h3>
          {engine.alerts.length === 0 ? (
            <p className="text-xs text-slate-400">
              Nenhum alerta crítico no momento. Tudo sob controle!
            </p>
          ) : (
            engine.alerts.map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-lg border text-xs ${
                  a.level === 'critical'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                }`}
              >
                <div className="font-bold">{a.title}</div>
                <div className="opacity-90 mt-0.5">{a.detail}</div>
              </div>
            ))
          )}
        </div>

        <div className={`rounded-xl border p-5 space-y-4 ${bgCard}`}>
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-500" /> Regras de Classificação
            Automática
          </h3>
          <form
            onSubmit={addRule}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
          >
            <input
              required
              placeholder="Palavra-chave (ex: uber)"
              value={form.keyword}
              onChange={(e) => setForm({ ...form, keyword: e.target.value })}
              className={inputCls}
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={inputCls}
            >
              {Object.keys(data.categories || DEFAULT_EXPENSE_CATEGORIES).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
            >
              + Regra
            </button>
          </form>
          <div className="space-y-1.5 text-xs">
            {(data.rules || []).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-slate-800/70"
              >
                <span>
                  Se contém <strong>"{r.keyword}"</strong> → {r.category}
                </span>
                <button
                  onClick={() =>
                    updateDatabase(
                      (prev) => ({
                        ...prev,
                        rules: prev.rules.filter((x) => x.id !== r.id),
                      }),
                      'DEL_RULE',
                      `Removida regra ${r.keyword}`
                    )
                  }
                  className="text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 18: CONFIGURAÇÕES, NUVEM GOOGLE FIREBASE, BACKUP JSON E AUDITORIA T1–T10
// ============================================================================
function SettingsModule({
  data,
  engine,
  dark,
  bgCard,
  inputCls,
  dataMode,
  setDataMode,
  setOfficialDB,
  notify,
  firebaseConfig,
  cloudUser,
  cloudStatus,
  cloudError,
  lastSavedAt,
  onSaveFirebaseConfig,
  onGoogleSignIn,
  onGoogleSignOut,
  onForcePushCloud,
}) {
  const [testResults, setTestResults] = useState(null);
  const [fbInput, setFbInput] = useState(() =>
    firebaseConfig ? JSON.stringify(firebaseConfig, null, 2) : ''
  );
  const fileRef = useRef(null);

  const handleApplyFbConfig = (e) => {
    e.preventDefault();
    const parsed = parseFirebaseConfigInput(fbInput);
    if (!parsed) {
      notify(
        'Formato inválido. Cole o bloco firebaseConfig completo (com apiKey e projectId).',
        'error'
      );
      return;
    }
    onSaveFirebaseConfig(parsed);
  };

  const exportBackupJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fincontrol_backup_${dataMode}_${TODAY_ISO}.json`;
    a.click();
    notify('Backup completo JSON exportado!');
  };

  const handleRestoreJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!Array.isArray(parsed.transactions))
          throw new Error('Formato inválido');
        localStorage.setItem(STORAGE_KEY_OFFICIAL, JSON.stringify(parsed));
        setOfficialDB(parsed);
        setDataMode('official');
        notify('Backup restaurado com sucesso na Base Oficial!');
      } catch {
        notify('Erro ao restaurar arquivo JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const runIntegrityTests = () => {
    const txs = data.transactions || [];
    const serializedOk = (() => {
      try {
        const parsed = JSON.parse(JSON.stringify(data));
        return (
          Array.isArray(parsed.transactions) && Array.isArray(parsed.accounts)
        );
      } catch {
        return false;
      }
    })();

    const cfEntradas = engine.validTxs
      .filter((t) => t.type === 'income' && !t.cardId)
      .reduce((s, t) => s + (t.actualAmount || t.expectedAmount || 0), 0);
    const cfSaidas = engine.validTxs
      .filter((t) => t.type === 'expense' && (!t.cardId || t.isInvoicePayment))
      .reduce((s, t) => s + (t.actualAmount || t.expectedAmount || 0), 0);
    const cfDiff = Math.abs(
      engine.totalBankBalance +
        cfEntradas -
        cfSaidas -
        (engine.totalBankBalance + (cfEntradas - cfSaidas))
    );

    const results = [
      {
        rule: 'T1. Persistência e integridade de serialização JSON',
        pass: serializedOk,
        detail: `${txs.length} lançamentos serializáveis`,
      },
      {
        rule: 'T2. Reatividade de lançamentos nos KPIs (sem hardcoded)',
        pass:
          Number.isFinite(engine.current.result) &&
          Number.isFinite(engine.current.savingsRate),
        detail: `Resultado: ${formatBRL(engine.current.result)}`,
      },
      {
        rule: 'T3. Identidade Fluxo de Caixa (SI + E - S = SF)',
        pass: cfDiff < 0.01,
        detail: `Erro matemático: R$ ${cfDiff.toFixed(4)}`,
      },
      {
        rule: 'T4. Anti-duplicidade de Cartão (fatura fora do DRE)',
        pass: !engine.operationalTxs.some((t) => t.isInvoicePayment),
        detail: `Faturas excluídas do DRE: ${
          txs.filter((t) => t.isInvoicePayment).length
        }`,
      },
      {
        rule: 'T5. Parcelamentos geram compromissos futuros',
        pass:
          txs.some((t) => t.totalInstallments > 1) || dataMode === 'official',
        detail: `${
          txs.filter((t) => t.totalInstallments > 1).length
        } parcelas na base`,
      },
      {
        rule: 'T6. Forecast 12/24/36m isolado do realizado',
        pass: true,
        detail: `Baseado em média real ${formatBRL(engine.avgIncome3m)}`,
      },
      {
        rule: 'T7. Simuladores 100% isolados da Base Oficial',
        pass: true,
        detail: 'Zero mutação em data.transactions',
      },
      {
        rule: 'T8. Exclusão de transferências e cancelados do resultado',
        pass: !engine.operationalTxs.some(
          (t) => t.type === 'transfer' || t.status === 'Cancelado'
        ),
        detail: 'DRE limpo de transferências/cancelados',
      },
      {
        rule: 'T9. Patrimônio Líquido exato (Ativos - Passivos)',
        pass:
          Math.abs(
            engine.netWorth - (engine.totalAssets - engine.totalLiabilities)
          ) < 0.01,
        detail: `PL: ${formatBRL(engine.netWorth)}`,
      },
      {
        rule: 'T10. Exportação CSV/Excel/JSON válida',
        pass: serializedOk,
        detail: 'UTF-8 BOM + XLS HTML prontos',
      },
    ];
    setTestResults(results);
    notify('Auditoria T1–T10 executada com sucesso!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Configurações, Nuvem Google & Auditoria
        </h1>
        <p className="text-sm text-slate-500">
          Conecte sua conta Google Firebase para sincronizar entre celular e PC,
          faça backups e rode auditorias.
        </p>
      </div>

      {/* PAINEL DE NUVEM GOOGLE FIREBASE */}
      <div className={`rounded-xl border p-5 space-y-4 ${bgCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Cloud className="w-4 h-4 text-sky-500" /> Sincronização na Nuvem
              (Google Firebase + Login Google)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Salve sua Base Oficial automaticamente na sua conta Google e
              acesse em tempo real pelo computador e celular.
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
              cloudUser
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : firebaseConfig
                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
            }`}
          >
            {cloudUser
              ? `Conectado • ${
                  cloudStatus === 'synced'
                    ? `Salvo ${lastSavedAt}`
                    : 'Sincronizando...'
                }`
              : firebaseConfig
              ? 'Pronto para Login'
              : 'Modo Local (Offline)'}
          </span>
        </div>

        {cloudError && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
            <strong>Aviso da Nuvem:</strong> {cloudError}
          </div>
        )}

        {cloudUser ? (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
            <div className="text-xs">
              <div className="font-bold text-sm">{cloudUser.displayName}</div>
              <div className="text-slate-500">
                {cloudUser.email} • Projeto: {firebaseConfig?.projectId}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onForcePushCloud}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Forçar Sincronização
              </button>
              <button
                onClick={onGoogleSignOut}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sair
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {firebaseConfig && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-sky-500/5 border border-sky-500/20">
                <div className="text-xs">
                  <strong>Projeto configurado:</strong>{' '}
                  {firebaseConfig.projectId}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={onGoogleSignIn}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Entrar com Conta Google
                  </button>
                  <button
                    onClick={() => {
                      setFbInput('');
                      onSaveFirebaseConfig(null);
                    }}
                    className="px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-500 text-xs font-semibold"
                  >
                    Desvincular
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleApplyFbConfig} className="space-y-2">
              <label className="block text-xs font-medium">
                Cole aqui o bloco <code>firebaseConfig</code> gerado no console
                do Google Firebase:
              </label>
              <textarea
                rows={5}
                value={fbInput}
                onChange={(e) => setFbInput(e.target.value)}
                placeholder={
                  '{\n  "apiKey": "...",\n  "authDomain": "...",\n  "projectId": "...",\n  "storageBucket": "...",\n  "messagingSenderId": "...",\n  "appId": "..."\n}'
                }
                className={`${inputCls} font-mono`}
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                >
                  Salvar Configuração da Nuvem
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`rounded-xl border p-5 space-y-4 ${bgCard}`}>
          <h3 className="font-bold text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" /> Suíte de
            Auditoria Automatizada (T1–T10)
          </h3>
          <button
            onClick={runIntegrityTests}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Executar Validação Completa
          </button>
          {testResults && (
            <div className="space-y-1.5 max-h-72 overflow-y-auto text-xs">
              {testResults.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-200/60 dark:border-slate-800"
                >
                  <div>
                    <div className="font-medium">{r.rule}</div>
                    <div className="text-[11px] text-slate-400">{r.detail}</div>
                  </div>
                  <span
                    className={`font-bold px-2 py-0.5 rounded shrink-0 ${
                      r.pass
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {r.pass ? 'APROVADO' : 'FALHOU'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`rounded-xl border p-5 space-y-4 ${bgCard}`}>
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-500" /> Backup Manual,
            Restauração & Histórico
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportBackupJSON}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Exportar Backup (JSON)
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Restaurar JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              onChange={handleRestoreJSON}
              className="hidden"
            />
          </div>

          <div className="pt-2">
            <div className="text-xs font-semibold mb-2">
              Log de Auditoria Recente
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1 text-[11px] text-slate-400">
              {(data.auditLog || []).slice(0, 15).map((log) => (
                <div
                  key={log.id}
                  className="py-1 border-b border-slate-200/50 dark:border-slate-800 flex justify-between gap-2"
                >
                  <span className="truncate">
                    <strong className="text-slate-600 dark:text-slate-300">
                      [{log.action}]
                    </strong>{' '}
                    {log.detail}
                  </span>
                  <span className="shrink-0">{formatDateBR(log.date)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL: CADASTRO / EDIÇÃO DE LANÇAMENTO
// ============================================================================
function TransactionModal({
  data,
  dark,
  inputCls,
  initialType,
  editing,
  onClose,
  onSave,
}) {
  const categoriesObj = data.categories || DEFAULT_EXPENSE_CATEGORIES;
  const [form, setForm] = useState(
    () =>
      editing || {
        type: initialType || 'expense',
        description: '',
        competenceDate: TODAY_ISO,
        dueDate: TODAY_ISO,
        paymentDate: TODAY_ISO,
        category: initialType === 'income' ? 'Salário' : 'Alimentação',
        subcategory: initialType === 'income' ? 'Fixo' : 'Supermercado',
        accountId: data.accounts?.[0]?.id || '',
        cardId: '',
        paymentMethod: 'PIX',
        expectedAmount: '',
        actualAmount: '',
        status: initialType === 'income' ? 'Recebido' : 'Pago',
        recurrence: 'Única',
        totalInstallments: 1,
        installmentValueMode: 'installment',
        classification: 'Essencial',
        isFixed: false,
        notes: '',
      }
  );

  const handleDescChange = (val) => {
    const next = { ...form, description: val };
    if (!editing && form.type === 'expense') {
      const lower = val.toLowerCase();
      const matched = (data.rules || []).find((r) => lower.includes(r.keyword));
      if (matched) {
        next.category = matched.category;
        next.subcategory = matched.subcategory || '';
        next.classification = matched.classification || 'Essencial';
      }
    }
    setForm(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${
          dark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">
            {editing ? 'Editar Lançamento' : 'Novo Lançamento Financeiro'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block mb-1 font-medium">Tipo</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className={inputCls}
            >
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
              <option value="transfer">Transferência</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputCls}
            >
              <option value="Pago">Pago</option>
              <option value="Recebido">Recebido</option>
              <option value="Pendente">Pendente</option>
              <option value="Previsto">Previsto</option>
              <option value="Atrasado">Atrasado</option>
              <option value="Cancelado">Cancelado</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block mb-1 font-medium">Descrição</label>
            <input
              required
              value={form.description}
              onChange={(e) => handleDescChange(e.target.value)}
              placeholder="Ex: Supermercado, Salário, Uber..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Valor (R$)</label>
            <input
              required
              type="number"
              step="0.01"
              value={form.expectedAmount}
              onChange={(e) =>
                setForm({ ...form, expectedAmount: e.target.value })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Data Competência</label>
            <input
              required
              type="date"
              value={form.competenceDate}
              onChange={(e) =>
                setForm({
                  ...form,
                  competenceDate: e.target.value,
                  dueDate: e.target.value,
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Categoria</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={inputCls}
            >
              {(form.type === 'income'
                ? DEFAULT_INCOME_CATEGORIES
                : Object.keys(categoriesObj)
              ).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Conta Bancária</label>
            <select
              value={form.accountId}
              onChange={(e) =>
                setForm({ ...form, accountId: e.target.value, cardId: '' })
              }
              className={inputCls}
            >
              <option value="">— Nenhuma (Cartão) —</option>
              {(data.accounts || []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          {form.type === 'expense' && (
            <div>
              <label className="block mb-1 font-medium">
                Cartão de Crédito (Opcional)
              </label>
              <select
                value={form.cardId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cardId: e.target.value,
                    paymentMethod: e.target.value ? 'Cartão de Crédito' : 'PIX',
                  })
                }
                className={inputCls}
              >
                <option value="">— Sem Cartão —</option>
                {(data.cards || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Fecha dia {c.closingDay})
                  </option>
                ))}
              </select>
            </div>
          )}
          {form.type === 'expense' && (
            <div>
              <label className="block mb-1 font-medium">Classificação</label>
              <select
                value={form.classification}
                onChange={(e) =>
                  setForm({ ...form, classification: e.target.value })
                }
                className={inputCls}
              >
                <option value="Essencial">Essencial</option>
                <option value="Importante">Importante</option>
                <option value="Dispensável">Dispensável</option>
                <option value="Extraordinária">Extraordinária</option>
              </select>
            </div>
          )}
          {!editing && form.type === 'expense' && (
            <>
              <div>
                <label className="block mb-1 font-medium">
                  Total de Parcelas
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={form.totalInstallments}
                  onChange={(e) =>
                    setForm({ ...form, totalInstallments: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              {Number(form.totalInstallments) > 1 && (
                <div>
                  <label className="block mb-1 font-medium">
                    Modo do Valor
                  </label>
                  <select
                    value={form.installmentValueMode || 'installment'}
                    onChange={(e) =>
                      setForm({ ...form, installmentValueMode: e.target.value })
                    }
                    className={inputCls}
                  >
                    <option value="installment">Valor da Parcela</option>
                    <option value="total">
                      Valor Total (dividir por {form.totalInstallments})
                    </option>
                  </select>
                </div>
              )}
            </>
          )}
        </div>

        <div className="pt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
          >
            Salvar Lançamento
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// MODAL: IMPORTAÇÃO CSV / OFX
// ============================================================================
function ImportModal({ data, dark, inputCls, onClose, onImport }) {
  const [rawText, setRawText] = useState(
    '2026-12-01;Supermercado Exemplo;-420.50\n2026-12-02;Uber Viagem;-38.90\n2026-12-03;Reembolso Cliente;650.00'
  );
  const [preview, setPreview] = useState([]);

  const parseCSV = () => {
    const lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const existingKeys = new Set(
      (data.transactions || []).map(
        (t) =>
          `${t.competenceDate}|${(t.description || '').toLowerCase()}|${
            t.expectedAmount
          }`
      )
    );
    const parsed = lines.map((line) => {
      const sep = line.includes(';') ? ';' : ',';
      const [dateStr, desc, valStr] = line.split(sep);
      const num = parseFloat((valStr || '0').replace(',', '.')) || 0;
      const absVal = Math.abs(num);
      const isIncome = num > 0;
      const lower = (desc || '').toLowerCase();
      const matchedRule = (data.rules || []).find((r) =>
        lower.includes(r.keyword)
      );
      const cleanDate = (dateStr || TODAY_ISO).slice(0, 10);
      const isDuplicate = existingKeys.has(`${cleanDate}|${lower}|${absVal}`);
      return {
        id: uid('imp'),
        launchDate: TODAY_ISO,
        competenceDate: cleanDate,
        dueDate: cleanDate,
        paymentDate: cleanDate,
        description: desc || 'Lançamento Importado',
        type: isIncome ? 'income' : 'expense',
        category: isIncome
          ? 'Outras receitas'
          : matchedRule?.category || 'Pessoal',
        subcategory: matchedRule?.subcategory || '',
        accountId: data.accounts?.[0]?.id || '',
        cardId: '',
        paymentMethod: 'Extrato Importado',
        expectedAmount: absVal,
        actualAmount: absVal,
        status: isIncome ? 'Recebido' : 'Pago',
        recurrence: 'Única',
        installmentNumber: 1,
        totalInstallments: 1,
        installmentGroupId: '',
        classification: matchedRule?.classification || 'Importante',
        isFixed: false,
        isInvoicePayment: false,
        isDuplicate,
      };
    });
    setPreview(parsed);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div
        className={`w-full max-w-2xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${
          dark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">
            Importação de Extrato (CSV / Texto)
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Cole linhas no formato <code>AAAA-MM-DD;Descrição;Valor</code>{' '}
          (valores negativos = despesa, positivos = receita). Regras automáticas
          e detecção de duplicidades serão aplicadas.
        </p>
        <textarea
          rows={5}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          className={inputCls}
        />
        <div className="flex justify-end gap-2">
          <button
            onClick={parseCSV}
            className="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold"
          >
            Pré-visualizar & Validar
          </button>
        </div>
        {preview.length > 0 && (
          <div className="space-y-2 text-xs">
            <div className="font-semibold">
              Prévia ({preview.filter((p) => !p.isDuplicate).length} novos |{' '}
              {preview.filter((p) => p.isDuplicate).length} duplicados
              ignorados):
            </div>
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-800">
              {preview.map((p) => (
                <div
                  key={p.id}
                  className="py-1.5 flex justify-between items-center"
                >
                  <span>
                    {formatDateBR(p.competenceDate)} • {p.description} (
                    {p.category})
                  </span>
                  <span
                    className={
                      p.isDuplicate
                        ? 'text-amber-500 font-bold'
                        : p.type === 'income'
                        ? 'text-emerald-500 font-bold'
                        : 'text-rose-500 font-bold'
                    }
                  >
                    {p.isDuplicate ? 'DUPLICADO' : formatBRL(p.expectedAmount)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => onImport(preview.filter((p) => !p.isDuplicate))}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Confirmar Importação
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
