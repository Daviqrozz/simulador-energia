import type { ApiErrorResponse, DadosSimulacao, PropostaRegistro, SimulacaoRegistro } from '../types';

export class ApiError extends Error {
  details?: Record<string, string>;

  constructor(message: string, details?: Record<string, string>) {
    super(message);
    this.details = details;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let body: ApiErrorResponse | null = null;
    try {
      body = (await res.json()) as ApiErrorResponse;
    } catch {
      body = null;
    }
    throw new ApiError(body?.error ?? 'Erro ao comunicar com a API.', body?.details);
  }
  return (await res.json()) as T;
}

export async function createSimulation(dados: DadosSimulacao): Promise<SimulacaoRegistro> {
  const res = await fetch('/api/simulations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  return handleResponse<SimulacaoRegistro>(res);
}

export async function listSimulations(): Promise<SimulacaoRegistro[]> {
  const res = await fetch('/api/simulations');
  return handleResponse<SimulacaoRegistro[]>(res);
}

export async function createProposal(formData: FormData): Promise<PropostaRegistro> {
  const res = await fetch('/api/proposals', {
    method: 'POST',
    body: formData,
  });
  return handleResponse<PropostaRegistro>(res);
}

export async function listProposals(): Promise<PropostaRegistro[]> {
  const res = await fetch('/api/proposals');
  return handleResponse<PropostaRegistro[]>(res);
}

export function getProposalFileUrl(id: string): string {
  return `/api/proposals/${id}/file`;
}
