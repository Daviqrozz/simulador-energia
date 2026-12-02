import { describe, expect, it } from 'vitest';
import { maskDocument, maskPhone } from './masks';
import {
  isValidCnpj,
  isValidCpf,
  isValidDocument,
  isValidEmail,
  isValidPhone,
  validateProposalFile,
} from './validators';

describe('Máscaras e validadores do frontend', () => {
  it('aplica máscara de telefone celular e fixo', () => {
    expect(maskPhone('85912345678')).toBe('(85) 91234-5678');
    expect(maskPhone('8531234567')).toBe('(85) 3123-4567');
  });

  it('aplica máscara de CPF e CNPJ automaticamente', () => {
    expect(maskDocument('52998224725')).toBe('529.982.247-25');
    expect(maskDocument('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('valida CPF e CNPJ reais', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidDocument('529.982.247-25')).toBe(true);
    expect(isValidDocument('11.222.333/0001-81')).toBe(true);
    expect(isValidDocument('12345678900')).toBe(false);
  });

  it('valida telefone e e-mail', () => {
    expect(isValidPhone('(85) 91234-5678')).toBe(true);
    expect(isValidPhone('(85) 3123-4567')).toBe(true);
    expect(isValidPhone('1234')).toBe(false);
    expect(isValidEmail('cliente@sunne.com.br')).toBe(true);
    expect(isValidEmail('invalido')).toBe(false);
  });

  it('valida arquivo JPG, PNG ou PDF até 10 MB', () => {
    const pdf = new File(['%PDF-1.4'], 'conta.pdf', { type: 'application/pdf' });
    const txt = new File(['abc'], 'conta.txt', { type: 'text/plain' });
    expect(validateProposalFile(null)).not.toBeNull();
    expect(validateProposalFile(pdf)).toBeNull();
    expect(validateProposalFile(txt)).not.toBeNull();
  });
});
