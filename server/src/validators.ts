import {
  DESCONTO_MAXIMO,
  DESCONTO_MINIMO,
  DISPONIBILIDADE_KWH,
  type DadosSimulacao,
  type TipoLigacao,
} from './calculo';

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: Record<string, string> };

const TIPOS_LIGACAO = Object.keys(DISPONIBILIDADE_KWH) as TipoLigacao[];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validarDadosSimulacao(body: unknown): ValidationResult<DadosSimulacao> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, errors: { body: 'Corpo da requisição deve ser um objeto JSON.' } };
  }

  const raw = body as Record<string, unknown>;
  const errors: Record<string, string> = {};

  if (!isFiniteNumber(raw.consumoKwh) || raw.consumoKwh <= 0) {
    errors.consumoKwh = 'Consumo (kWh) deve ser um número maior que zero.';
  }

  if (!isFiniteNumber(raw.tarifa) || raw.tarifa <= 0) {
    errors.tarifa = 'Tarifa (R$/kWh) deve ser um número maior que zero.';
  }

  if (typeof raw.tipoLigacao !== 'string' || !TIPOS_LIGACAO.includes(raw.tipoLigacao as TipoLigacao)) {
    errors.tipoLigacao = 'Tipo de ligação deve ser monofasico, bifasico ou trifasico.';
  }

  if (
    !isFiniteNumber(raw.desconto) ||
    raw.desconto < DESCONTO_MINIMO ||
    raw.desconto > DESCONTO_MAXIMO
  ) {
    errors.desconto = `Desconto (%) deve ser um número entre ${DESCONTO_MINIMO} e ${DESCONTO_MAXIMO}.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      consumoKwh: raw.consumoKwh as number,
      tarifa: raw.tarifa as number,
      tipoLigacao: raw.tipoLigacao as TipoLigacao,
      desconto: raw.desconto as number,
    },
  };
}
