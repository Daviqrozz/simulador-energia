import type { TipoLigacao } from '../types';

export const DISPONIBILIDADE_KWH: Record<TipoLigacao, number> = {
  monofasico: 30,
  bifasico: 50,
  trifasico: 100,
};

export function labelTipoLigacao(tipo: TipoLigacao): string {
  const labels: Record<TipoLigacao, string> = {
    monofasico: 'Monofásico (30 kWh)',
    bifasico: 'Bifásico (50 kWh)',
    trifasico: 'Trifásico (100 kWh)',
  };
  return labels[tipo];
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function parseDecimalInput(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return NaN;
  const normalized = trimmed.replace(',', '.');
  return Number(normalized);
}
