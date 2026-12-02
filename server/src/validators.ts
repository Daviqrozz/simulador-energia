import path from 'node:path';
import type { Express } from 'express';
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

export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

export function validarCpf(valor: string): boolean {
  const digits = apenasDigitos(valor);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  const calcDigito = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * (pesoInicial - i);
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const d1 = calcDigito(digits.slice(0, 9), 10);
  const d2 = calcDigito(digits.slice(0, 10), 11);
  return d1 === Number(digits[9]) && d2 === Number(digits[10]);
}

export function validarCnpj(valor: string): boolean {
  const digits = apenasDigitos(valor);
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) {
    return false;
  }

  const calcDigito = (base: string, pesos: number[]) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * pesos[i];
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const d1 = calcDigito(digits.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calcDigito(digits.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(digits[12]) && d2 === Number(digits[13]);
}

export function validarDocumento(valor: string): boolean {
  const digits = apenasDigitos(valor);
  if (digits.length === 11) return validarCpf(digits);
  if (digits.length === 14) return validarCnpj(digits);
  return false;
}

export function formatarDocumento(valor: string): string {
  const d = apenasDigitos(valor);
  if (d.length === 11) {
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }
  if (d.length === 14) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
  return valor;
}

export function validarTelefone(valor: string): boolean {
  const digits = apenasDigitos(valor);
  if (digits.length !== 10 && digits.length !== 11) return false;
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  if (digits.length === 11 && digits[2] !== '9') return false;
  return true;
}

export function formatarTelefone(valor: string): string {
  const d = apenasDigitos(valor);
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  if (d.length === 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return valor;
}

export function validarEmail(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim());
}

export const TAMANHO_MAX_ARQUIVO = 10 * 1024 * 1024;
const EXTENSOES_PERMITIDAS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);
const MIMES_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'application/pdf']);

function magicBytesValidos(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

export function validarArquivo(file?: Express.Multer.File): string | null {
  if (!file) {
    return 'Envie um arquivo (JPG, PNG ou PDF de até 10 MB).';
  }
  if (file.size <= 0 || file.size > TAMANHO_MAX_ARQUIVO) {
    return 'O arquivo deve ter entre 1 byte e 10 MB.';
  }
  const ext = path.extname(file.originalname).toLowerCase();
  if (!MIMES_PERMITIDOS.has(file.mimetype) || !EXTENSOES_PERMITIDAS.has(ext)) {
    return 'Formato inválido. Aceitamos apenas JPG, PNG ou PDF.';
  }
  if (!magicBytesValidos(file.buffer, file.mimetype)) {
    return 'O conteúdo do arquivo não corresponde ao formato informado.';
  }
  return null;
}

export interface DadosPropostaValidados {
  nome: string;
  telefone: string;
  email: string;
  documento: string;
  simulacao: DadosSimulacao;
}

export function validarDadosProposta(
  body: Record<string, unknown>,
  file?: Express.Multer.File,
): ValidationResult<DadosPropostaValidados> {
  const errors: Record<string, string> = {};

  const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
  if (nome.length < 2) {
    errors.nome = 'Informe o nome completo.';
  }

  const telefoneRaw = typeof body.telefone === 'string' ? body.telefone : '';
  if (!validarTelefone(telefoneRaw)) {
    errors.telefone = 'Telefone inválido. Use (DD) 91234-5678 ou (DD) 3123-4567.';
  }

  const emailRaw = typeof body.email === 'string' ? body.email.trim() : '';
  if (!validarEmail(emailRaw)) {
    errors.email = 'E-mail inválido.';
  }

  const documentoRaw = typeof body.documento === 'string' ? body.documento : '';
  if (!validarDocumento(documentoRaw)) {
    errors.documento = 'CPF ou CNPJ inválido.';
  }

  const erroArquivo = validarArquivo(file);
  if (erroArquivo) {
    errors.arquivo = erroArquivo;
  }

  let simulacaoParsed: unknown = body.simulacao;
  if (typeof body.simulacao === 'string') {
    try {
      simulacaoParsed = JSON.parse(body.simulacao);
    } catch {
      simulacaoParsed = null;
    }
  }

  const simValidacao = validarDadosSimulacao(simulacaoParsed);
  if (!simValidacao.ok) {
    errors.simulacao = 'Dados da simulação vinculados são inválidos.';
  }

  if (Object.keys(errors).length > 0 || !simValidacao.ok) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      nome,
      telefone: formatarTelefone(telefoneRaw),
      email: emailRaw,
      documento: formatarDocumento(documentoRaw),
      simulacao: simValidacao.data,
    },
  };
}
