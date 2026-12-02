import { describe, expect, it } from 'vitest';
import { calcularSimulacao, type DadosSimulacao } from './calculo';

const base: DadosSimulacao = { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 };

describe('calcularSimulacao', () => {
  it('calcula o valor sem desconto pelo consumo', () => {
    expect(calcularSimulacao(base).valorSemDesconto).toBe(300);
  });

  it('exemplo 1 do README: desconto só sobre o que passa da disponibilidade', () => {
    expect(calcularSimulacao(base)).toEqual({
      valorSemDesconto: 300,
      valorComDesconto: 259.5,
      economiaMensal: 40.5,
      economiaAnual: 486,
    });
  });

  it('exemplo 2 do README: consumo menor que a disponibilidade não gera economia', () => {
    expect(calcularSimulacao({ consumoKwh: 80, tarifa: 1, tipoLigacao: 'trifasico', desconto: 20 })).toEqual({
      valorSemDesconto: 100,
      valorComDesconto: 100,
      economiaMensal: 0,
      economiaAnual: 0,
    });
  });

  it('bifásico acima da disponibilidade (50 kWh)', () => {
    const r = calcularSimulacao({ consumoKwh: 150, tarifa: 1, tipoLigacao: 'bifasico', desconto: 10 });
    expect(r.valorSemDesconto).toBe(150);
    expect(r.valorComDesconto).toBe(140);
    expect(r.economiaMensal).toBe(10);
    expect(r.economiaAnual).toBe(120);
  });

  it('bifásico abaixo da disponibilidade paga 50 kWh', () => {
    const r = calcularSimulacao({ consumoKwh: 20, tarifa: 2, tipoLigacao: 'bifasico', desconto: 30 });
    expect(r.valorSemDesconto).toBe(100);
    expect(r.valorComDesconto).toBe(100);
    expect(r.economiaMensal).toBe(0);
  });

  it('consumo exatamente igual à disponibilidade não tem economia', () => {
    const r = calcularSimulacao({ consumoKwh: 30, tarifa: 1, tipoLigacao: 'monofasico', desconto: 20 });
    expect(r.valorSemDesconto).toBe(30);
    expect(r.valorComDesconto).toBe(30);
    expect(r.economiaMensal).toBe(0);
  });

  it('aceita os limites de desconto 5% e 30%', () => {
    expect(calcularSimulacao({ ...base, desconto: 5 }).economiaMensal).toBe(13.5);
    expect(calcularSimulacao({ ...base, desconto: 30 }).economiaMensal).toBe(81);
  });

  it('recusa desconto fora de 5% a 30%', () => {
    expect(() => calcularSimulacao({ ...base, desconto: 4.99 })).toThrow();
    expect(() => calcularSimulacao({ ...base, desconto: 30.01 })).toThrow();
  });

  it('arredonda para centavos com tarifa decimal', () => {
    const r = calcularSimulacao({ consumoKwh: 333, tarifa: 0.95, tipoLigacao: 'monofasico', desconto: 12 });
    expect(r.valorSemDesconto).toBe(316.35);
    expect(r.valorComDesconto).toBe(281.81);
    expect(r.economiaMensal).toBe(34.54);
    expect(r.economiaAnual).toBe(414.48);
  });

  it('recusa consumo e tarifa inválidos', () => {
    expect(() => calcularSimulacao({ ...base, consumoKwh: 0 })).toThrow();
    expect(() => calcularSimulacao({ ...base, consumoKwh: -5 })).toThrow();
    expect(() => calcularSimulacao({ ...base, consumoKwh: NaN })).toThrow();
    expect(() => calcularSimulacao({ ...base, tarifa: 0 })).toThrow();
    expect(() => calcularSimulacao({ ...base, tarifa: NaN })).toThrow();
  });

  it('recusa tipo de ligação inválido', () => {
    expect(() => calcularSimulacao({ ...base, tipoLigacao: 'x' as never })).toThrow();
  });
});
