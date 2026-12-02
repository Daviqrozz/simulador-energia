import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, createSimulation, listSimulations } from '../services/api';
import type { SimulacaoRegistro, TipoLigacao } from '../types';
import {
  DISPONIBILIDADE_KWH,
  formatCurrency,
  formatDateTime,
  labelTipoLigacao,
  parseDecimalInput,
} from '../utils/formatters';

interface SimulatorPageProps {
  onRequestProposal: (simulacao: SimulacaoRegistro) => void;
}

export function SimulatorPage({ onRequestProposal }: SimulatorPageProps) {
  const [consumoInput, setConsumoInput] = useState('300');
  const [tarifaInput, setTarifaInput] = useState('0,95');
  const [tipoLigacao, setTipoLigacao] = useState<TipoLigacao>('monofasico');
  const [descontoInput, setDescontoInput] = useState('15');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [resultado, setResultado] = useState<SimulacaoRegistro | null>(null);
  const [historico, setHistorico] = useState<SimulacaoRegistro[]>([]);
  const [loadingHistorico, setLoadingHistorico] = useState(true);

  useEffect(() => {
    let ativo = true;
    listSimulations()
      .then((lista) => {
        if (ativo) setHistorico(lista);
      })
      .catch(() => {
        if (ativo) setHistorico([]);
      })
      .finally(() => {
        if (ativo) setLoadingHistorico(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  function validarFormulario(): {
    consumoKwh: number;
    tarifa: number;
    tipoLigacao: TipoLigacao;
    desconto: number;
  } | null {
    const nextErrors: Record<string, string> = {};
    const consumoKwh = parseDecimalInput(consumoInput);
    const tarifa = parseDecimalInput(tarifaInput);
    const desconto = parseDecimalInput(descontoInput);

    if (!Number.isFinite(consumoKwh) || consumoKwh <= 0) {
      nextErrors.consumoKwh = 'Informe um consumo válido maior que zero.';
    }
    if (!Number.isFinite(tarifa) || tarifa <= 0) {
      nextErrors.tarifa = 'Informe uma tarifa válida maior que zero.';
    }
    if (!Number.isFinite(desconto) || desconto < 5 || desconto > 30) {
      nextErrors.desconto = 'O desconto deve ficar entre 5% e 30%.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return null;

    return { consumoKwh, tarifa, tipoLigacao, desconto };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setGeneralError(null);

    const dados = validarFormulario();
    if (!dados) return;

    setLoading(true);
    try {
      const criada = await createSimulation(dados);
      setResultado(criada);
      setHistorico((prev) => [criada, ...prev]);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details) setErrors(err.details);
        setGeneralError(err.message);
      } else {
        setGeneralError('Não foi possível calcular a simulação. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }

  const disponibilidadeAtual = resultado ? DISPONIBILIDADE_KWH[resultado.tipoLigacao] : 0;

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Dados da sua conta de luz</h2>
            <p className="text-sm text-slate-500">
              Informe os valores da fatura para simular sua economia com a Sunne.
            </p>
          </div>

          {generalError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {generalError}
            </div>
          )}

          <div>
            <label htmlFor="consumoKwh" className="block text-sm font-medium text-slate-700">
              Consumo mensal (kWh)
            </label>
            <input
              id="consumoKwh"
              type="text"
              inputMode="decimal"
              value={consumoInput}
              onChange={(e) => setConsumoInput(e.target.value)}
              placeholder="Ex.: 300"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
            />
            {errors.consumoKwh && <p className="mt-1 text-xs text-red-600">{errors.consumoKwh}</p>}
          </div>

          <div>
            <label htmlFor="tarifa" className="block text-sm font-medium text-slate-700">
              Tarifa (R$ por kWh)
            </label>
            <input
              id="tarifa"
              type="text"
              inputMode="decimal"
              value={tarifaInput}
              onChange={(e) => setTarifaInput(e.target.value)}
              placeholder="Ex.: 0,95"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
            />
            {errors.tarifa && <p className="mt-1 text-xs text-red-600">{errors.tarifa}</p>}
          </div>

          <div>
            <label htmlFor="tipoLigacao" className="block text-sm font-medium text-slate-700">
              Tipo de ligação
            </label>
            <select
              id="tipoLigacao"
              value={tipoLigacao}
              onChange={(e) => setTipoLigacao(e.target.value as TipoLigacao)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
            >
              <option value="monofasico">Monofásico (mínimo 30 kWh)</option>
              <option value="bifasico">Bifásico (mínimo 50 kWh)</option>
              <option value="trifasico">Trifásico (mínimo 100 kWh)</option>
            </select>
            {errors.tipoLigacao && <p className="mt-1 text-xs text-red-600">{errors.tipoLigacao}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="desconto" className="block text-sm font-medium text-slate-700">
                Desconto Sunne (%)
              </label>
              <span className="text-xs font-medium text-slate-500">5% a 30%</span>
            </div>
            <div className="mt-1 flex items-center gap-3">
              <input
                type="range"
                min={5}
                max={30}
                step={1}
                aria-label="Controle deslizante de desconto"
                value={Number.isFinite(parseDecimalInput(descontoInput)) ? parseDecimalInput(descontoInput) : 15}
                onChange={(e) => setDescontoInput(e.target.value)}
                className="flex-1 accent-sunne-orange"
              />
              <input
                id="desconto"
                type="text"
                inputMode="decimal"
                value={descontoInput}
                onChange={(e) => setDescontoInput(e.target.value)}
                className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-center text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
              />
            </div>
            {errors.desconto && <p className="mt-1 text-xs text-red-600">{errors.desconto}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sunne-orange px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sunne-orange-hover disabled:opacity-60"
          >
            {loading ? 'Calculando...' : 'Simular economia'}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          {resultado ? (
            <div className="space-y-5">
              <div>
                <span className="inline-block rounded-full bg-sunne-orange/10 px-3 py-1 text-xs font-semibold text-sunne-forest">
                  Resultado da simulação
                </span>
                <h2 className="mt-2 text-lg font-semibold text-slate-900">
                  {labelTipoLigacao(resultado.tipoLigacao)} • {resultado.consumoKwh} kWh
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Sem desconto</p>
                  <p className="mt-1 text-xl font-bold text-slate-800">
                    {formatCurrency(resultado.valorSemDesconto)}
                  </p>
                </div>
                <div className="rounded-xl bg-sunne-orange/10 p-4">
                  <p className="text-xs text-sunne-forest">Com desconto ({resultado.desconto}%)</p>
                  <p className="mt-1 text-xl font-bold text-sunne-forest">
                    {formatCurrency(resultado.valorComDesconto)}
                  </p>
                </div>
                <div className="rounded-xl border border-sunne-orange/30 bg-white p-4">
                  <p className="text-xs text-slate-500">Economia mensal</p>
                  <p className="mt-1 text-xl font-bold text-sunne-orange">
                    {formatCurrency(resultado.economiaMensal)}
                  </p>
                </div>
                <div className="rounded-xl border border-sunne-orange/30 bg-white p-4">
                  <p className="text-xs text-slate-500">Economia anual (12 meses)</p>
                  <p className="mt-1 text-xl font-bold text-sunne-orange">
                    {formatCurrency(resultado.economiaAnual)}
                  </p>
                </div>
              </div>

              {resultado.consumoKwh <= disponibilidadeAtual && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Seu consumo não ultrapassa o custo de disponibilidade ({disponibilidadeAtual} kWh),
                  por isso não há economia neste cenário.
                </p>
              )}

              <button
                type="button"
                onClick={() => onRequestProposal(resultado)}
                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Gerar proposta
              </button>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-slate-500">
              <p className="text-base font-medium text-slate-700">Nenhuma simulação calculada ainda</p>
              <p className="mt-1 max-w-xs text-sm">
                Preencha os dados da conta de luz ao lado e clique em <strong>Simular economia</strong>.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">Simulações anteriores</h3>

        {loadingHistorico ? (
          <p className="mt-3 text-sm text-slate-500">Carregando simulações...</p>
        ) : historico.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Nenhuma simulação realizada ainda.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="pb-2 pr-4">Data</th>
                  <th className="pb-2 pr-4">Ligação</th>
                  <th className="pb-2 pr-4">Consumo</th>
                  <th className="pb-2 pr-4">Desconto</th>
                  <th className="pb-2 pr-4">Sem desconto</th>
                  <th className="pb-2 pr-4">Com desconto</th>
                  <th className="pb-2">Economia/mês</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historico.map((sim) => (
                  <tr key={sim.id} className="text-slate-700">
                    <td className="py-2.5 pr-4 whitespace-nowrap">{formatDateTime(sim.criadaEm)}</td>
                    <td className="py-2.5 pr-4">{labelTipoLigacao(sim.tipoLigacao)}</td>
                    <td className="py-2.5 pr-4">{sim.consumoKwh} kWh</td>
                    <td className="py-2.5 pr-4">{sim.desconto}%</td>
                    <td className="py-2.5 pr-4">{formatCurrency(sim.valorSemDesconto)}</td>
                    <td className="py-2.5 pr-4">{formatCurrency(sim.valorComDesconto)}</td>
                    <td className="py-2.5 font-semibold text-sunne-forest">
                      {formatCurrency(sim.economiaMensal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
