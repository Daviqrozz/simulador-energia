import { describe, expect, it } from 'vitest';
import {
  formatarDocumento,
  formatarTelefone,
  validarCnpj,
  validarCpf,
  validarDocumento,
  validarEmail,
  validarTelefone,
} from './validators';

describe('Validadores de proposta', () => {
  it('valida CPF válido e recusa inválidos ou repetidos', () => {
    expect(validarCpf('52998224725')).toBe(true);
    expect(validarCpf('529.982.247-25')).toBe(true);
    expect(validarCpf('11111111111')).toBe(false);
    expect(validarCpf('52998224720')).toBe(false);
    expect(validarCpf('123')).toBe(false);
  });

  it('valida CNPJ válido e recusa inválidos ou repetidos', () => {
    expect(validarCnpj('11222333000181')).toBe(true);
    expect(validarCnpj('11.222.333/0001-81')).toBe(true);
    expect(validarCnpj('00000000000000')).toBe(false);
    expect(validarCnpj('11222333000180')).toBe(false);
  });

  it('valida e formata CPF e CNPJ via validarDocumento/formatarDocumento', () => {
    expect(validarDocumento('52998224725')).toBe(true);
    expect(validarDocumento('11222333000181')).toBe(true);
    expect(validarDocumento('1234567890')).toBe(false);
    expect(formatarDocumento('52998224725')).toBe('529.982.247-25');
    expect(formatarDocumento('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('valida e formata telefone fixo e celular com DDD', () => {
    expect(validarTelefone('(85) 91234-5678')).toBe(true);
    expect(validarTelefone('8531234567')).toBe(true);
    expect(validarTelefone('85812345678')).toBe(false); // 11 dígitos sem 9
    expect(validarTelefone('00912345678')).toBe(false); // DDD inválido
    expect(formatarTelefone('85912345678')).toBe('(85) 91234-5678');
    expect(formatarTelefone('8531234567')).toBe('(85) 3123-4567');
  });

  it('valida e-mail', () => {
    expect(validarEmail('cliente@sunne.com.br')).toBe(true);
    expect(validarEmail('invalido@')).toBe(false);
    expect(validarEmail('sem-arroba.com')).toBe(false);
  });
});
