import { useEffect, useState } from 'react';
import { getProposalFileUrl, listProposals } from '../services/api';
import type { PropostaRegistro } from '../types';
import { formatCurrency, formatDateTime, labelTipoLigacao } from '../utils/formatters';

interface ProposalsPageProps {
  onGoToSimulator: () => void;
}

export function ProposalsPage({ onGoToSimulator }: ProposalsPageProps) {
  const [propostas, setPropostas] = useState<PropostaRegistro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listProposals()
      .then((lista) => {
        if (ativo) setPropostas(lista);
      })
      .catch(() => {
        if (ativo) setError('Não foi possível carregar as propostas.');
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Carregando propostas...
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (propostas.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Ainda não há nenhuma proposta</h2>
        <p className="mt-1 text-sm text-slate-500">
          Faça uma simulação de economia e clique em <strong>Gerar proposta</strong> para começar.
        </p>
        <button
          type="button"
          onClick={onGoToSimulator}
          className="mt-5 rounded-xl bg-sunne-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-sunne-orange-hover"
        >
          Ir para o simulador
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Propostas enviadas ({propostas.length})</h2>
        <button
          type="button"
          onClick={onGoToSimulator}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Nova simulação
        </button>
      </div>

      <div className="grid gap-4">
        {propostas.map((p) => (
          <article
            key={p.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">{p.nome}</h3>
                <p className="text-xs text-slate-500">Criada em {formatDateTime(p.criadaEm)}</p>
              </div>
              <a
                href={getProposalFileUrl(p.id)}
                download={p.arquivo.nomeOriginal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Baixar: {p.arquivo.nomeOriginal}
              </a>
            </div>

            <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-3">
              <div>
                <span className="block text-xs text-slate-400">Telefone</span>
                <span>{p.telefone}</span>
              </div>
              <div>
                <span className="block text-xs text-slate-400">E-mail</span>
                <span>{p.email}</span>
              </div>
              <div>
                <span className="block text-xs text-slate-400">Documento</span>
                <span>{p.documento}</span>
              </div>
            </div>

            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-4">
              <div>
                <span className="block text-xs text-slate-500">Simulação</span>
                <span className="font-medium text-slate-800">
                  {labelTipoLigacao(p.simulacao.tipoLigacao)} • {p.simulacao.consumoKwh} kWh
                </span>
              </div>
              <div>
                <span className="block text-xs text-slate-500">Desconto</span>
                <span className="font-medium text-slate-800">{p.simulacao.desconto}%</span>
              </div>
              <div>
                <span className="block text-xs text-slate-500">Sem / Com desconto</span>
                <span className="font-medium text-slate-800">
                  {formatCurrency(p.simulacao.valorSemDesconto)} →{' '}
                  {formatCurrency(p.simulacao.valorComDesconto)}
                </span>
              </div>
              <div>
                <span className="block text-xs text-slate-500">Economia (mês / ano)</span>
                <span className="font-semibold text-sunne-forest">
                  {formatCurrency(p.simulacao.economiaMensal)} /{' '}
                  {formatCurrency(p.simulacao.economiaAnual)}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
