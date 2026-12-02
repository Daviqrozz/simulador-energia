import { useState, type FormEvent } from 'react';
import { ApiError, createProposal } from '../services/api';
import type { PropostaRegistro, SimulacaoRegistro } from '../types';
import { formatCurrency, labelTipoLigacao } from '../utils/formatters';
import { maskDocument, maskPhone } from '../utils/masks';
import { isValidDocument, isValidEmail, isValidPhone, validateProposalFile } from '../utils/validators';

interface ProposalModalProps {
  simulacao: SimulacaoRegistro;
  onClose: () => void;
  onCreated: (proposta: PropostaRegistro) => void;
}

export function ProposalModal({ simulacao, onClose, onCreated }: ProposalModalProps) {
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [documento, setDocumento] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validar(): boolean {
    const next: Record<string, string> = {};

    if (nome.trim().length < 2) {
      next.nome = 'Informe seu nome completo.';
    }
    if (!isValidPhone(telefone)) {
      next.telefone = 'Telefone inválido. Use (DD) 91234-5678 ou (DD) 3123-4567.';
    }
    if (!isValidEmail(email)) {
      next.email = 'Informe um e-mail válido.';
    }
    if (!isValidDocument(documento)) {
      next.documento = 'CPF ou CNPJ inválido.';
    }
    const erroArquivo = validateProposalFile(arquivo);
    if (erroArquivo) {
      next.arquivo = erroArquivo;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setGeneralError(null);
    if (!validar() || !arquivo) return;

    const formData = new FormData();
    formData.append('nome', nome.trim());
    formData.append('telefone', telefone);
    formData.append('email', email.trim());
    formData.append('documento', documento);
    formData.append(
      'simulacao',
      JSON.stringify({
        consumoKwh: simulacao.consumoKwh,
        tarifa: simulacao.tarifa,
        tipoLigacao: simulacao.tipoLigacao,
        desconto: simulacao.desconto,
      }),
    );
    formData.append('arquivo', arquivo);

    setSubmitting(true);
    try {
      const criada = await createProposal(formData);
      onCreated(criada);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details) setErrors(err.details);
        setGeneralError(err.message);
      } else {
        setGeneralError('Erro ao enviar proposta. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-proposta-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="modal-proposta-titulo" className="text-lg font-bold text-slate-900">
              Solicitar proposta
            </h2>
            <p className="text-xs text-slate-500">
              {labelTipoLigacao(simulacao.tipoLigacao)} • {simulacao.consumoKwh} kWh • Economia de{' '}
              {formatCurrency(simulacao.economiaMensal)}/mês
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {generalError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {generalError}
            </div>
          )}

          <div>
            <label htmlFor="prop-nome" className="block text-sm font-medium text-slate-700">
              Nome completo
            </label>
            <input
              id="prop-nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Maria Silva"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
            />
            {errors.nome && <p className="mt-1 text-xs text-red-600">{errors.nome}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prop-telefone" className="block text-sm font-medium text-slate-700">
                Telefone (com DDD)
              </label>
              <input
                id="prop-telefone"
                type="text"
                inputMode="tel"
                value={telefone}
                onChange={(e) => setTelefone(maskPhone(e.target.value))}
                placeholder="(85) 91234-5678"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
              />
              {errors.telefone && <p className="mt-1 text-xs text-red-600">{errors.telefone}</p>}
            </div>

            <div>
              <label htmlFor="prop-documento" className="block text-sm font-medium text-slate-700">
                CPF ou CNPJ
              </label>
              <input
                id="prop-documento"
                type="text"
                inputMode="numeric"
                value={documento}
                onChange={(e) => setDocumento(maskDocument(e.target.value))}
                placeholder="000.000.000-00"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
              />
              {errors.documento && <p className="mt-1 text-xs text-red-600">{errors.documento}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="prop-email" className="block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              id="prop-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maria@exemplo.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sunne-orange focus:outline-none focus:ring-2 focus:ring-sunne-orange/20"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="prop-arquivo" className="block text-sm font-medium text-slate-700">
              Conta de luz (JPG, PNG ou PDF até 10 MB)
            </label>
            <input
              id="prop-arquivo"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-sunne-orange/10 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-sunne-forest hover:file:bg-sunne-orange/20"
            />
            {errors.arquivo && <p className="mt-1 text-xs text-red-600">{errors.arquivo}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-sunne-orange px-4 py-2 text-sm font-semibold text-white hover:bg-sunne-orange-hover disabled:opacity-60"
            >
              {submitting ? 'Enviando...' : 'Enviar proposta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
