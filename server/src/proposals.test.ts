import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from './app';

const tempDirs: string[] = [];
const openStores: Array<{ close: () => void }> = [];

function createTestApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sunne-proposals-'));
  tempDirs.push(dir);
  const dbPath = path.join(dir, 'proposals.db');
  const uploadsDir = path.join(dir, 'uploads');
  const app = createApp({ dbPath, uploadsDir });
  openStores.push(app.locals.proposalsStore as { close: () => void });
  return { app, dbPath, uploadsDir };
}

afterEach(() => {
  while (openStores.length > 0) {
    openStores.pop()!.close();
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const simulacaoValida = JSON.stringify({
  consumoKwh: 300,
  tarifa: 1,
  tipoLigacao: 'monofasico',
  desconto: 15,
});

const pdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('API de propostas', () => {
  it('POST /proposals cria proposta válida com PDF e GET /proposals/:id/file baixa com nome original', async () => {
    const { app } = createTestApp();

    const res = await request(app)
      .post('/proposals')
      .field('nome', 'Maria Silva')
      .field('telefone', '85912345678')
      .field('email', 'maria@exemplo.com')
      .field('documento', '52998224725')
      .field('simulacao', simulacaoValida)
      .attach('arquivo', pdfBuffer, { filename: 'conta-luz.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      nome: 'Maria Silva',
      telefone: '(85) 91234-5678',
      email: 'maria@exemplo.com',
      documento: '529.982.247-25',
      simulacao: {
        consumoKwh: 300,
        valorSemDesconto: 300,
        valorComDesconto: 259.5,
        economiaMensal: 40.5,
        economiaAnual: 486,
      },
      arquivo: {
        nomeOriginal: 'conta-luz.pdf',
        mimeType: 'application/pdf',
      },
    });

    const download = await request(app).get(`/proposals/${res.body.id}/file`);
    expect(download.status).toBe(200);
    expect(download.headers['content-disposition']).toContain('conta-luz.pdf');
    expect(Buffer.compare(download.body, pdfBuffer)).toBe(0);
  });

  it('GET /proposals lista da mais recente para a mais antiga e persiste em SQLite', async () => {
    const { app, dbPath, uploadsDir } = createTestApp();

    const first = await request(app)
      .post('/proposals')
      .field('nome', 'Primeira')
      .field('telefone', '(85) 3123-4567')
      .field('email', 'um@exemplo.com')
      .field('documento', '52998224725')
      .field('simulacao', simulacaoValida)
      .attach('arquivo', pngBuffer, { filename: 'fatura1.png', contentType: 'image/png' });

    const second = await request(app)
      .post('/proposals')
      .field('nome', 'Segunda')
      .field('telefone', '(85) 91234-5678')
      .field('email', 'dois@exemplo.com')
      .field('documento', '11222333000181')
      .field('simulacao', simulacaoValida)
      .attach('arquivo', pdfBuffer, { filename: 'fatura2.pdf', contentType: 'application/pdf' });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    // Nova instância do app apontando para o mesmo SQLite comprova persistência
    const freshApp = createApp({ dbPath, uploadsDir });
    openStores.push(freshApp.locals.proposalsStore as { close: () => void });
    const list = await request(freshApp).get('/proposals');

    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expect(list.body[0].id).toBe(second.body.id);
    expect(list.body[1].id).toBe(first.body.id);
  });

  it('POST /proposals retorna 400 quando faltam campos ou documento/telefone/email são inválidos', async () => {
    const { app } = createTestApp();

    const res = await request(app)
      .post('/proposals')
      .field('nome', '')
      .field('telefone', '123')
      .field('email', 'invalido')
      .field('documento', '11111111111')
      .field('simulacao', simulacaoValida);

    expect(res.status).toBe(400);
    expect(res.body.details).toMatchObject({
      nome: expect.any(String),
      telefone: expect.any(String),
      email: expect.any(String),
      documento: expect.any(String),
      arquivo: expect.any(String),
    });
  });

  it('POST /proposals recusa arquivo com tipo não aceito ou maior que 10 MB', async () => {
    const { app } = createTestApp();

    const txtRes = await request(app)
      .post('/proposals')
      .field('nome', 'João')
      .field('telefone', '85912345678')
      .field('email', 'joao@exemplo.com')
      .field('documento', '52998224725')
      .field('simulacao', simulacaoValida)
      .attach('arquivo', Buffer.from('texto simples'), {
        filename: 'conta.txt',
        contentType: 'text/plain',
      });
    expect(txtRes.status).toBe(400);
    expect(txtRes.body.details.arquivo).toBeDefined();

    const bigBuffer = Buffer.alloc(10 * 1024 * 1024 + 1, 0);
    const bigRes = await request(app)
      .post('/proposals')
      .field('nome', 'João')
      .field('telefone', '85912345678')
      .field('email', 'joao@exemplo.com')
      .field('documento', '52998224725')
      .field('simulacao', simulacaoValida)
      .attach('arquivo', bigBuffer, {
        filename: 'grande.pdf',
        contentType: 'application/pdf',
      });
    expect(bigRes.status).toBe(400);
    expect(bigRes.body.details.arquivo).toBeDefined();
  });

  it('GET /proposals/:id/file retorna 404 para proposta inexistente', async () => {
    const { app } = createTestApp();
    const res = await request(app).get('/proposals/nao-existe/file');
    expect(res.status).toBe(404);
  });
});
