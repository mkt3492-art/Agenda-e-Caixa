import React, { useState } from 'react';
import { CalendarPlus, Copy, Minus, Plus, Trash2 } from 'lucide-react';
import { AppSettings, CakeSize, OrderPrefill, QuoteItem, TopperType } from '../types';
import { computeQuoteSummary, getUnitPriceFromTable } from '../lib/calculations';
import {
  buildQuoteMessage,
  createId,
  formatBRL,
  formatBRLInput,
  formatCakeSize,
  formatDuration,
  formatTopperType,
  parseBRLToCents,
} from '../lib/format';

interface PriceCalculatorViewProps {
  settings: AppSettings;
  onScheduleOrder: (prefill: OrderPrefill) => void;
  onCopyText: (text: string, label: string) => void;
}

export const PriceCalculatorView: React.FC<PriceCalculatorViewProps> = ({
  settings,
  onScheduleOrder,
  onCopyText,
}) => {
  const [items, setItems] = useState<QuoteItem[]>([
    {
      id: 'q_1',
      tipo: 'simples',
      bolo: '15',
      quantidade: 1,
    },
  ]);
  const [urgente, setUrgente] = useState(false);
  const [descontoInput, setDescontoInput] = useState('');

  const descontoCents = parseBRLToCents(descontoInput) ?? 0;
  const quote = computeQuoteSummary(items, urgente, descontoCents, settings);

  const updateItem = (id: string, patch: Partial<QuoteItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: createId('q'), tipo: 'simples', bolo: '15', quantidade: 1 },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const buildResumo = () =>
    items
      .map((it) => {
        const sizeLabel = it.tipo === 'simples' || it.tipo === 'abc' ? ` (${formatCakeSize(it.bolo)})` : '';
        return `${it.quantidade}x ${formatTopperType(it.tipo)}${sizeLabel}`;
      })
      .join('\n');

  const handleSchedule = () => {
    const first = items[0];
    onScheduleOrder({
      produto: items
        .map((it) => `${it.quantidade > 1 ? `${it.quantidade}x ` : ''}${formatTopperType(it.tipo)}`)
        .join(' + '),
      bolo: first.tipo === 'simples' || first.tipo === 'abc' ? first.bolo : 'unico',
      valorCents: quote.valorFinalCents,
      urgente,
      observacoes: `Orçamento pela tabela 2027 · Sinal sugerido: ${formatBRL(quote.sinalCents)}`,
    });
  };

  const handleCopyQuote = () => {
    const msg = buildQuoteMessage({
      itensResumo: buildResumo(),
      valorFinalCents: quote.valorFinalCents,
      sinalCents: quote.sinalCents,
      sinalPercentual: settings.sinalPercentual,
      urgente,
      urgenciaPercentual: settings.urgenciaPercentual,
    });
    onCopyText(msg, 'Orçamento copiado para enviar no WhatsApp!');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Construtor de itens */}
        <section className="lg:col-span-7 space-y-4">
          {items.map((item, idx) => {
            const hasSize = item.tipo === 'simples' || item.tipo === 'abc';
            const unitCents = getUnitPriceFromTable(
              item.tipo,
              item.bolo,
              settings,
              item.valorUnitarioCustomCents
            );

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#EADCE2] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#6B535E]">
                    {items.length > 1 ? `Item ${idx + 1}` : 'Tipo de topo'}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Remover item"
                      className="min-h-[34px] px-2.5 rounded-lg text-xs text-[#9E2433] hover:bg-[#FCEEEF] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </button>
                  )}
                </div>

                {/* Tipo */}
                <div className="grid grid-cols-2 gap-2">
                  {(['simples', 'abc', 'impresso', 'nome_idade'] as TopperType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        updateItem(item.id, {
                          tipo: t,
                          bolo: t === 'impresso' || t === 'nome_idade' ? 'unico' : item.bolo === 'unico' ? '15' : item.bolo,
                          valorUnitarioCustomCents:
                            t === 'nome_idade' ? settings.precosBase.nomeIdadeMin : undefined,
                        })
                      }
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                        item.tipo === t
                          ? 'bg-[#F6ECF0] border-[#7D2948] text-[#7D2948]'
                          : 'bg-white border-[#EADCE2] text-[#2A1720] hover:bg-[#FAF7F8]'
                      }`}
                    >
                      <div className="text-sm font-semibold leading-tight">{formatTopperType(t)}</div>
                      <div className="text-[11px] opacity-80 mt-0.5 tabular-nums">
                        {t === 'simples'
                          ? `a partir de ${formatBRL(settings.precosBase.simples['15'])}`
                          : t === 'abc'
                            ? `a partir de ${formatBRL(settings.precosBase.abc['15'])}`
                            : t === 'impresso'
                              ? formatBRL(settings.precosBase.impresso)
                              : `a partir de ${formatBRL(settings.precosBase.nomeIdadeMin)}`}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Tamanho do bolo (quando aplicável) */}
                {hasSize && (
                  <div>
                    <label className="block text-xs font-medium text-[#6B535E] mb-1.5">
                      Tamanho do bolo
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['15', '20', '25_30'] as CakeSize[]).map((sz) => {
                        const priceForSz = getUnitPriceFromTable(item.tipo, sz, settings);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateItem(item.id, { bolo: sz })}
                            className={`min-h-[48px] px-2.5 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                              item.bolo === sz
                                ? 'bg-[#7D2948] border-[#7D2948] text-white'
                                : 'bg-white border-[#EADCE2] text-[#2A1720] hover:bg-[#FAF7F8]'
                            }`}
                          >
                            <div className="text-xs font-medium">
                              {sz === '15' ? 'Até 15 cm' : sz === '20' ? '20 cm' : '25/30 cm'}
                            </div>
                            <div className="text-sm font-semibold tabular-nums mt-0.5">
                              {formatBRL(priceForSz)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Valor customizado para nome/idade */}
                {item.tipo === 'nome_idade' && (
                  <div>
                    <label className="block text-xs font-medium text-[#6B535E] mb-1.5">
                      Valor unitário deste nome / idade (R$)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      defaultValue={formatBRLInput(item.valorUnitarioCustomCents ?? settings.precosBase.nomeIdadeMin)}
                      onBlur={(e) => {
                        const val = parseBRLToCents(e.target.value);
                        if (val !== null && val > 0) {
                          updateItem(item.id, { valorUnitarioCustomCents: val });
                        }
                      }}
                      className="w-full sm:w-48 min-h-[44px] px-3.5 rounded-xl border border-[#EADCE2] text-sm tabular-nums focus:outline-none focus:border-[#7D2948]"
                    />
                  </div>
                )}

                {/* Quantidade + subtotal */}
                <div className="flex items-center justify-between pt-2 border-t border-[#F0E5EA]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Diminuir quantidade"
                      onClick={() => updateItem(item.id, { quantidade: Math.max(1, item.quantidade - 1) })}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#EADCE2] text-[#2A1720] hover:bg-[#FAF7F8] cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">
                      {item.quantidade}
                    </span>
                    <button
                      type="button"
                      aria-label="Aumentar quantidade"
                      onClick={() => updateItem(item.id, { quantidade: item.quantidade + 1 })}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#EADCE2] text-[#2A1720] hover:bg-[#FAF7F8] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] text-[#8E7681]">Subtotal</div>
                    <div className="text-sm font-semibold text-[#2A1720] tabular-nums">
                      {formatBRL(unitCents * item.quantidade)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addItem}
            className="w-full min-h-[46px] rounded-2xl border border-dashed border-[#D3B6C2] text-sm font-medium text-[#7D2948] hover:bg-[#F6ECF0]/60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Adicionar outro topo no mesmo orçamento
          </button>

          {/* Urgência e desconto */}
          <div className="bg-white rounded-2xl border border-[#EADCE2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={urgente}
                onChange={(e) => setUrgente(e.target.checked)}
                className="accent-[#7D2948] h-5 w-5 mt-0.5 shrink-0"
              />
              <div>
                <div className="text-sm font-semibold text-[#2A1720]">
                  Urgência (entrega em menos de 48h)
                </div>
                <div className="text-xs text-[#6B535E]">
                  Acréscimo de +{settings.urgenciaPercentual}% sobre o preço base
                </div>
              </div>
            </label>

            <div className="sm:w-40 shrink-0">
              <label className="block text-[11px] font-medium text-[#6B535E] mb-1">
                Desconto opcional (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={descontoInput}
                onChange={(e) => setDescontoInput(e.target.value)}
                placeholder="0,00"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EADCE2] text-sm tabular-nums focus:outline-none focus:border-[#7D2948]"
              />
            </div>
          </div>
        </section>

        {/* Resumo ao vivo (sticky no desktop) */}
        <section className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-2xl border border-[#EADCE2] p-5 lg:p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-[#6B535E]">Preço sugerido final</div>
            <div className="mt-1 font-display text-4xl font-semibold text-[#7D2948] tabular-nums">
              {formatBRL(quote.valorFinalCents)}
            </div>
            <div className="mt-1.5 text-xs text-[#6B535E] tabular-nums">
              Base {formatBRL(quote.baseCents)}
              {urgente && ` + urgência ${formatBRL(quote.urgenciaCents)}`}
              {descontoCents > 0 && ` − desconto ${formatBRL(descontoCents)}`}
            </div>
          </div>

          <div className="rounded-xl bg-[#F6ECF0] p-4 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-[#7D2948]">
                Sinal para pedir ({settings.sinalPercentual}%)
              </div>
              <div className="text-[11px] text-[#6B535E] mt-0.5 tabular-nums">
                Restante na entrega: {formatBRL(Math.max(0, quote.valorFinalCents - quote.sinalCents))}
              </div>
            </div>
            <div className="text-xl font-bold text-[#7D2948] tabular-nums">
              {formatBRL(quote.sinalCents)}
            </div>
          </div>

          <div className="space-y-2.5 text-sm pt-1 border-t border-[#EADCE2]">
            <div className="flex justify-between">
              <span className="text-[#6B535E]">Custo estimado de material</span>
              <span className="font-medium text-[#2A1720] tabular-nums">
                {formatBRL(quote.custoMaterialCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B535E]">Sobra pelo tempo de trabalho</span>
              <span className="font-semibold text-[#1F6E4A] tabular-nums">
                {formatBRL(quote.sobraTempoCents)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#8E7681]">
                Tempo corrido estimado: {formatDuration(quote.tempoMinutos)}
              </span>
              <span className="text-[#8E7681] tabular-nums">
                {formatBRL(quote.valorHoraCents)}/hora
              </span>
            </div>
          </div>

          {/* Potinhos deste pedido + impacto na meta */}
          <div className="pt-3 border-t border-[#EADCE2] space-y-2">
            <div className="text-xs font-medium text-[#6B535E]">Divisão da sobra nos potinhos</div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-[#FAF7F8] p-2.5">
                <div className="text-[#8E7681]">Salário</div>
                <div className="font-semibold text-[#7D2948] tabular-nums mt-0.5">
                  {formatBRL(quote.potinhosPedido.salarioCents)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF7F8] p-2.5">
                <div className="text-[#8E7681]">Caixa</div>
                <div className="font-semibold text-[#2A1720] tabular-nums mt-0.5">
                  {formatBRL(quote.potinhosPedido.caixaCents)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF7F8] p-2.5">
                <div className="text-[#8E7681]">Investir</div>
                <div className="font-semibold text-[#2A1720] tabular-nums mt-0.5">
                  {formatBRL(quote.potinhosPedido.investirCents)}
                </div>
              </div>
            </div>
            {quote.pedidosParaMeta !== null && (
              <p className="text-xs text-[#6B535E]">
                Para bater a meta de <strong>{formatBRL(settings.metaSalarioCents)}</strong> de salário, seriam cerca de{' '}
                <strong className="text-[#2A1720]">{quote.pedidosParaMeta}</strong> pedidos iguais a este no mês.
              </p>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleSchedule}
              className="w-full min-h-[48px] rounded-xl bg-[#7D2948] hover:bg-[#642039] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <CalendarPlus className="h-4 w-4" />
              Agendar encomenda com esse valor
            </button>
            <button
              type="button"
              onClick={handleCopyQuote}
              className="w-full min-h-[44px] rounded-xl border border-[#EADCE2] bg-white hover:bg-[#FAF7F8] text-[#2A1720] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Copy className="h-4 w-4" />
              Copiar orçamento para WhatsApp
            </button>
          </div>
        </section>
      </div>

      {/* Tabela de referência 2027 */}
      <section className="bg-white rounded-2xl border border-[#EADCE2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EADCE2]">
          <h3 className="text-sm font-semibold text-[#2A1720]">Tabela de referência 2027</h3>
          <p className="text-xs text-[#6B535E] mt-0.5">
            Todos os valores podem ser editados nos Ajustes sem alterar encomendas já registradas.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#FAF7F8] text-left text-xs font-semibold text-[#6B535E] border-b border-[#EADCE2]">
                <th className="px-5 py-3">Produto</th>
                <th className="px-4 py-3 text-right">Bolo até 15</th>
                <th className="px-4 py-3 text-right">Bolo 20</th>
                <th className="px-4 py-3 text-right">Bolo 25/30</th>
                <th className="px-4 py-3 text-right">Custo est.</th>
                <th className="px-5 py-3 text-right">Tempo corrido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E5EA]">
              <tr>
                <td className="px-5 py-3 font-medium text-[#2A1720]">Topo simples</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(settings.precosBase.simples['15'])}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(settings.precosBase.simples['20'])}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(settings.precosBase.simples['25_30'])}</td>
                <td className="px-4 py-3 text-right tabular-nums text-[#6B535E]">
                  {formatBRL(settings.estimativas.simplesCustoCents)}
                </td>
                <td className="px-5 py-3 text-right text-[#6B535E]">
                  {formatDuration(settings.estimativas.simplesMinutos)}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-[#2A1720]">Topo ABC</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(settings.precosBase.abc['15'])}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(settings.precosBase.abc['20'])}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(settings.precosBase.abc['25_30'])}</td>
                <td className="px-4 py-3 text-right tabular-nums text-[#6B535E]">
                  {formatBRL(settings.estimativas.abcCustoCents)}
                </td>
                <td className="px-5 py-3 text-right text-[#6B535E]">
                  {formatDuration(settings.estimativas.abcMinutos)}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-[#2A1720]">Topo impresso simples</td>
                <td className="px-4 py-3 text-right tabular-nums" colSpan={3}>
                  {formatBRL(settings.precosBase.impresso)} (tamanho único)
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#6B535E]">
                  {formatBRL(settings.estimativas.impressoCustoCents)}
                </td>
                <td className="px-5 py-3 text-right text-[#6B535E]">
                  {formatDuration(settings.estimativas.impressoMinutos)}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-[#2A1720]">Nome / idade</td>
                <td className="px-4 py-3 text-right tabular-nums" colSpan={3}>
                  a partir de {formatBRL(settings.precosBase.nomeIdadeMin)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#6B535E]">
                  {formatBRL(settings.estimativas.nomeIdadeCustoCents)}
                </td>
                <td className="px-5 py-3 text-right text-[#6B535E]">
                  {formatDuration(settings.estimativas.nomeIdadeMinutos)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
