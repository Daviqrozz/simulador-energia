import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';

describe('API de simulações', () => {
  it('GET /health responde { ok: true }', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('POST /simulations cria uma simulação válida (Exemplo 1)', async () => {
    const app = createApp();
    const res = await request(app).post('/simulations').send({
      consumoKwh: 300,
      tarifa: 1,
      tipoLigacao: 'monofasico',
      desconto: 15,
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      consumoKwh: 300,
      tarifa: 1,
      tipoLigacao: 'monofasico',
      desconto: 15,
      valorSemDesconto: 300,
      valorComDesconto: 259.5,
      economiaMensal: 40.5,
      economiaAnual: 486,
    });
    expect(typeof res.body.id).toBe('string');
    expect(typeof res.body.criadaEm).toBe('string');
  });

  it('POST /simulations calcula consumo abaixo da disponibilidade sem economia (Exemplo 2)', async () => {
    const app = createApp();
    const res = await request(app).post('/simulations').send({
      consumoKwh: 80,
      tarifa: 1,
      tipoLigacao: 'trifasico',
      desconto: 20,
    });

    expect(res.status).toBe(201);
    expect(res.body.valorSemDesconto).toBe(100);
    expect(res.body.valorComDesconto).toBe(100);
    expect(res.body.economiaMensal).toBe(0);
    expect(res.body.economiaAnual).toBe(0);
  });

  it('GET /simulations lista da mais recente para a mais antiga', async () => {
    const app = createApp();

    const empty = await request(app).get('/simulations');
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);

    const first = await request(app).post('/simulations').send({
      consumoKwh: 200,
      tarifa: 0.9,
      tipoLigacao: 'monofasico',
      desconto: 10,
    });
    const second = await request(app).post('/simulations').send({
      consumoKwh: 400,
      tarifa: 0.95,
      tipoLigacao: 'bifasico',
      desconto: 20,
    });

    const list = await request(app).get('/simulations');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expect(list.body[0].id).toBe(second.body.id);
    expect(list.body[1].id).toBe(first.body.id);
  });

  it('POST /simulations retorna 400 para entradas inválidas', async () => {
    const app = createApp();

    const casos = [
      {},
      { consumoKwh: 0, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 },
      { consumoKwh: 300, tarifa: -0.5, tipoLigacao: 'monofasico', desconto: 15 },
      { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 4 },
      { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 31 },
      { consumoKwh: 300, tarifa: 1, tipoLigacao: 'quadrifasico', desconto: 15 },
    ];

    for (const payload of casos) {
      const res = await request(app).post('/simulations').send(payload);
      expect(res.status).toBe(400);
      expect(res.body.details).toBeDefined();
    }
  });

  it('regressão do incidente: recusa strings e vírgula pt-BR com 400 (nunca 500)', async () => {
    const app = createApp();

    const res = await request(app).post('/simulations').send({
      consumoKwh: '450',
      tarifa: '0,87',
      tipoLigacao: 'monofasico',
      desconto: 20,
    });

    expect(res.status).toBe(400);
    expect(res.body.details.consumoKwh).toBeDefined();
    expect(res.body.details.tarifa).toBeDefined();
  });
});
