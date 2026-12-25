import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  FileJson,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, AppState, Order } from '../types';
import { computeReminders } from '../lib/calculations';
import {
  downloadJSONFile,
  exportMonthlyCSV,
  formatBRLInput,
  getTodayISO,
  parseBRLToCents,
} from '../lib/format';
import { usePWAInstall } from '../hooks/usePWA';

interface SettingsViewProps {
  state: AppState;
  orders: Order[];
  onSaveSettings: (next: AppSettings, msg?: string) => void;
  onMarkBackupDone: () => void;
  onImportBackup: (data: unknown) => boolean;
  onRestoreDecember: () => void;
  onClearAll: () => void;
  onNotifyToast: (msg: string, tone?: 'default' | 'success' | 'error') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  orders,
  onSaveSettings,
  onMarkBackupDone,
  onImportBackup,
  onRestoreDecember,
  onClearAll,
  onNotifyToast,
}) => {
  const s = state.settings;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [salarioPct, setSalarioPct] = useState(String(s.potinhos.salario));
  const [caixaPct, setCaixaPct] = useState(String(s.potinhos.caixa));
  const [investirPct, setInvestirPct] = useState(String(s.potinhos.investir));

  const [conta, setConta] = useState(formatBRLInput(s.saldoReal.contaCents));
  const [dinheiro, setDinheiro] = useState(formatBRLInput(s.saldoReal.dinheiroCents));
  const [dataConf, setDataConf] = useState(s.saldoReal.dataConferencia);

  const [simp15, setSimp15] = useState(formatBRLInput(s.precosBase.simples['15']));
  const [simp20, setSimp20] = useState(formatBRLInput(s.precosBase.simples['20']));
  const [simp25, setSimp25] = useState(formatBRLInput(s.precosBase.simples['25_30']));
  const [abc15, setAbc15] = useState(formatBRLInput(s.precosBase.abc['15']));
  const [abc20, setAbc20] = useState(formatBRLInput(s.precosBase.abc['20']));
  const [abc25, setAbc25] = useState(formatBRLInput(s.precosBase.abc['25_30']));
  const [impresso, setImpresso] = useState(formatBRLInput(s.precosBase.impresso));
  const [nomeIdade, setNomeIdade] = useState(formatBRLInput(s.precosBase.nomeIdadeMin));

  const [custoSimp, setCustoSimp] = useState(formatBRLInput(s.estimativas.simplesCustoCents));
  const [minSimp, setMinSimp] = useState(String(s.estimativas.simplesMinutos));
  const [custoAbc, setCustoAbc] = useState(formatBRLInput(s.estimativas.abcCustoCents));
  const [minAbc, setMinAbc] = useState(String(s.estimativas.abcMinutos));

  const [urgPct, setUrgPct] = useState(String(s.urgenciaPercentual));
  const [sinalPct, setSinalPct] = useState(String(s.sinalPercentual));
  const [metaSalario, setMetaSalario] = useState(formatBRLInput(s.metaSalarioCents));

  const [confirmAction, setConfirmAction] = useState<'restore' | 'clear' | null>(null);

  const totalPct = (Number(salarioPct) || 0) + (Number(caixaPct) || 0) + (Number(investirPct) || 0);
  const pctValid = totalPct === 100;

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pctValid) {
      onNotifyToast('Os percentuais dos três potinhos devem somar 100%.', 'error');
      return;
    }
    const next: AppSettings = {
      potinhos: {
        salario: Math.max(0, Number(salarioPct) || 0),
        caixa: Math.max(0, Number(caixaPct) || 0),
        investir: Math.max(0, Number(investirPct) || 0),
      },
      saldoReal: {
        contaCents: parseBRLToCents(conta) ?? 0,
        dinheiroCents: parseBRLToCents(dinheiro) ?? 0,
        dataConferencia: dataConf || getTodayISO(),
      },
      precosBase: {
        simples: {
          '15': parseBRLToCents(simp15) ?? s.precosBase.simples['15'],
          '20': parseBRLToCents(simp20) ?? s.precosBase.simples['20'],
          '25_30': parseBRLToCents(simp25) ?? s.precosBase.simples['25_30'],
        },
        abc: {
          '15': parseBRLToCents(abc15) ?? s.precosBase.abc['15'],
          '20': parseBRLToCents(abc20) ?? s.precosBase.abc['20'],
          '25_30': parseBRLToCents(abc25) ?? s.precosBase.abc['25_30'],
        },
        impresso: parseBRLToCents(impresso) ?? s.precosBase.impresso,
        nomeIdadeMin: parseBRLToCents(nomeIdade) ?? s.precosBase.nomeIdadeMin,
      },
      estimativas: {
        ...s.estimativas,
        simplesCustoCents: parseBRLToCents(custoSimp) ?? s.estimativas.simplesCustoCents,
        simplesMinutos: Math.max(5, Number(minSimp) || s.estimativas.simplesMinutos),
        abcCustoCents: parseBRLToCents(custoAbc) ?? s.estimativas.abcCustoCents,
        abcMinutos: Math.max(5, Number(minAbc) || s.estimativas.abcMinutos),
      },
      urgenciaPercentual: Math.max(0, Number(urgPct) || 0),
      sinalPercentual: Math.min(100, Math.max(0, Number(sinalPct) || 0)),
      metaSalarioCents: parseBRLToCents(metaSalario) ?? s.metaSalarioCents,
      notificacoesAtivas: s.notificacoesAtivas,
    };
    onSaveSettings(next, 'Ajustes salvos com sucesso!');
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      onNotifyToast('Este navegador não oferece suporte a notificações.', 'error');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      onSaveSettings({ ...s, notificacoesAtivas: true }, 'Notificações ativadas!');
      const rem = computeReminders(orders, state.supplies);
      const count = rem.overdue.length + rem.today.length + rem.unpriced.length;
      new Notification('Rosa Flor de Papel', {
        body:
          count > 0
            ? `Você tem ${count} pendência(s) hoje (${rem.overdue.length} atrasada(s), ${rem.today.length} para hoje, ${rem.unpriced.length} sem valor).`
            : 'Lembretes ativados! Tudo em dia por enquanto.',
        icon: '/pwa-192x192.png',
      });
    } else {
      onNotifyToast('Permissão de notificação negada no aparelho.', 'error');
    }
  };

  const handleExportBackup = () => {
    const filename = `backup-rosa-flor-de-papel-${getTodayISO()}.json`;
    downloadJSONFile(state, filename);
    onMarkBackupDone();
    onNotifyToast('Backup completo salvo em arquivo JSON!', 'success');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(String(reader.result));
        onImportBackup(json);
      } catch {
        onNotifyToast('Arquivo inválido. Use um backup JSON.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveAll} className="space-y-5">
        {/* Potinhos */}
        <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#2A1720]">Percentuais dos potinhos</h3>
              <p className="text-xs text-[#6B535E]">Deve somar exatamente 100%.</p>
            </div>
            <span
              className={`text-xs font-semibold tabular-nums ${
                pctValid ? 'text-[#1F6E4A]' : 'text-[#9E2433]'
              }`}
            >
              Soma atual: {totalPct}%
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Salário (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={salarioPct}
                onChange={(e) => setSalarioPct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Caixa (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={caixaPct}
                onChange={(e) => setCaixaPct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Investir (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={investirPct}
                onChange={(e) => setInvestirPct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Saldo real + Urgência e Meta */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#2A1720]">Saldo real conferido</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6B535E] mb-1">Conta / Pix (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={conta}
                  onChange={(e) => setConta(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B535E] mb-1">Dinheiro vivo (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={dinheiro}
                  onChange={(e) => setDinheiro(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Data da conferência</label>
              <input
                type="date"
                value={dataConf}
                onChange={(e) => setDataConf(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#2A1720]">Urgência, sinal e meta</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6B535E] mb-1">Urgência &lt; 48h (%)</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={urgPct}
                  onChange={(e) => setUrgPct(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B535E] mb-1">Sinal sugerido (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={sinalPct}
                  onChange={(e) => setSinalPct(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">
                Meta mensal de salário (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={metaSalario}
                onChange={(e) => setMetaSalario(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
          </section>
        </div>

        {/* Tabela de preços 2027 */}
        <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#2A1720]">Tabela de preços base (2027)</h3>
            <p className="text-xs text-[#6B535E]">
              Alterações valem apenas para novos orçamentos; não mudam encomendas antigas.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Simples até 15 cm</label>
              <input
                type="text"
                inputMode="decimal"
                value={simp15}
                onChange={(e) => setSimp15(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Simples 20 cm</label>
              <input
                type="text"
                inputMode="decimal"
                value={simp20}
                onChange={(e) => setSimp20(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Simples 25/30 cm</label>
              <input
                type="text"
                inputMode="decimal"
                value={simp25}
                onChange={(e) => setSimp25(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">ABC até 15 cm</label>
              <input
                type="text"
                inputMode="decimal"
                value={abc15}
                onChange={(e) => setAbc15(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">ABC 20 cm</label>
              <input
                type="text"
                inputMode="decimal"
                value={abc20}
                onChange={(e) => setAbc20(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">ABC 25/30 cm</label>
              <input
                type="text"
                inputMode="decimal"
                value={abc25}
                onChange={(e) => setAbc25(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Impresso simples</label>
              <input
                type="text"
                inputMode="decimal"
                value={impresso}
                onChange={(e) => setImpresso(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Nome / idade (mín.)</label>
              <input
                type="text"
                inputMode="decimal"
                value={nomeIdade}
                onChange={(e) => setNomeIdade(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Custos e tempos */}
        <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#2A1720]">Custos estimados e tempos corridos</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Custo simples (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={custoSimp}
                onChange={(e) => setCustoSimp(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Tempo simples (min)</label>
              <input
                type="number"
                min={5}
                value={minSimp}
                onChange={(e) => setMinSimp(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Custo ABC (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={custoAbc}
                onChange={(e) => setCustoAbc(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B535E] mb-1">Tempo ABC (min)</label>
              <input
                type="number"
                min={5}
                value={minAbc}
                onChange={(e) => setMinAbc(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[46px] px-6 rounded-xl bg-[#7D2948] hover:bg-[#642039] text-white text-sm font-semibold cursor-pointer"
          >
            Salvar ajustes
          </button>
        </div>
      </form>

      {/* Recursos extras: Notificações + Instalar + Backup offline entre aparelhos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#2A1720]">Aplicativo offline e lembretes</h3>
          <p className="text-xs text-[#6B535E] leading-relaxed">
            Instale na tela inicial do celular ou no computador para abrir rápido e usar mesmo sem internet.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="min-h-[42px] px-4 rounded-xl bg-[#7D2948] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Instalar aplicativo
              </button>
            )}
            {!isInstalled && !isInstallable && (
              <div className="w-full text-xs text-[#6B535E] bg-[#FAF7F8] rounded-xl p-3 border border-[#EADCE2] space-y-1.5 leading-relaxed">
                <div>
                  <strong className="text-[#2A1720]">Android (Chrome):</strong> toque nos <strong>3 pontinhos (⋮)</strong> e depois em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.
                </div>
                <div>
                  <strong className="text-[#2A1720]">iPhone / iPad (Safari):</strong> toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="min-h-[42px] px-4 rounded-xl border border-[#EADCE2] bg-white hover:bg-[#FAF7F8] text-xs font-semibold text-[#2A1720] inline-flex items-center gap-2 cursor-pointer"
            >
              <Bell className="h-4 w-4 text-[#7D2948]" />
              {s.notificacoesAtivas ? 'Testar notificação' : 'Ativar notificações'}
            </button>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#2A1720]">
            Backup e troca entre celular e computador
          </h3>
          <p className="text-xs text-[#6B535E] leading-relaxed">
            Como os dados ficam salvos offline neste aparelho, use o arquivo de backup JSON para guardar cópia de segurança ou levar tudo para outro aparelho.
          </p>
          {state.ultimoBackup && (
            <p className="text-[11px] text-[#8E7681]">
              Último backup: {new Date(state.ultimoBackup).toLocaleString('pt-BR')}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#7D2948] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson className="h-4 w-4" />
              Exportar backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#EADCE2] bg-white hover:bg-[#FAF7F8] text-xs font-semibold text-[#2A1720] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Importar backup
            </button>
            <button
              type="button"
              onClick={() => exportMonthlyCSV(state.orders, state.transactions, 'completo')}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#EADCE2] bg-white hover:bg-[#FAF7F8] text-xs font-semibold text-[#2A1720] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Baixar CSV total
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </section>
      </div>

      {/* Gerenciar dados iniciais */}
      <section className="bg-white rounded-2xl border border-[#EADCE2] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#2A1720]">Dados iniciais</h3>
          <p className="text-xs text-[#6B535E]">
            Restaure o histórico de dezembro de 2026 ou limpe tudo para começar do zero.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmAction('restore')}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#EADCE2] text-xs font-semibold text-[#2A1720] hover:bg-[#FAF7F8] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar dez/2026
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#EBC0C7] text-xs font-semibold text-[#9E2433] hover:bg-[#FCEEEF] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar registros
          </button>
        </div>
      </section>

      {/* Confirmação sem window.confirm */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1720]/45 p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-[#EADCE2] p-6 shadow-xl animate-sheet-up">
            <h3 className="font-display text-lg font-semibold text-[#2A1720]">
              {confirmAction === 'restore' ? 'Restaurar dezembro de 2026?' : 'Limpar todos os registros?'}
            </h3>
            <p className="mt-2 text-sm text-[#6B535E] leading-relaxed">
              {confirmAction === 'restore'
                ? 'Isso substitui as encomendas e lançamentos atuais pelas 84 encomendas e 4 gastos de referência.'
                : 'Todas as encomendas e movimentações deste aparelho serão apagadas. Exporte um backup antes se precisar.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[#EADCE2] text-sm font-medium text-[#6B535E] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'restore') onRestoreDecember();
                  else onClearAll();
                  setConfirmAction(null);
                }}
                className={`min-h-[42px] px-4 rounded-xl text-white text-sm font-semibold cursor-pointer ${
                  confirmAction === 'clear' ? 'bg-[#9E2433]' : 'bg-[#7D2948]'
                }`}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
