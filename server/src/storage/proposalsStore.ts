import fs from 'node:fs';
import path from 'node:path';
import type { DadosSimulacao, ResultadoSimulacao } from '../calculo';

export interface ArquivoProposta {
  nomeOriginal: string;
  mimeType: string;
  tamanho: number;
}

export interface PropostaRegistro {
  id: string;
  criadaEm: string;
  nome: string;
  telefone: string;
  email: string;
  documento: string;
  simulacao: DadosSimulacao & ResultadoSimulacao;
  arquivo: ArquivoProposta;
}

interface PropostaArmazenada extends PropostaRegistro {
  arquivoNomeArmazenado: string;
}

export class ProposalsStore {
  private readonly jsonPath: string;
  private readonly uploadsDir: string;

  constructor(dataDir: string, uploadsDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(uploadsDir, { recursive: true });

    this.jsonPath = path.resolve(dataDir, 'proposals.json');
    this.uploadsDir = path.resolve(uploadsDir);

    if (!fs.existsSync(this.jsonPath)) {
      fs.writeFileSync(this.jsonPath, '[]', 'utf-8');
    }
  }

  private readAll(): PropostaArmazenada[] {
    if (!fs.existsSync(this.jsonPath)) return [];
    const content = fs.readFileSync(this.jsonPath, 'utf-8').trim();
    if (!content) return [];
    return JSON.parse(content) as PropostaArmazenada[];
  }

  private writeAll(items: PropostaArmazenada[]): void {
    fs.writeFileSync(this.jsonPath, JSON.stringify(items, null, 2), 'utf-8');
  }

  private toPublicRecord(item: PropostaArmazenada): PropostaRegistro {
    const { arquivoNomeArmazenado: _ignored, ...registro } = item;
    return registro;
  }

  create(proposta: PropostaRegistro, nomeArmazenado: string, buffer: Buffer): PropostaRegistro {
    const filePath = this.resolveSafeFilePath(nomeArmazenado);
    fs.writeFileSync(filePath, buffer);

    const items = this.readAll();
    items.unshift({
      ...proposta,
      arquivoNomeArmazenado: nomeArmazenado,
    });
    this.writeAll(items);

    return proposta;
  }

  list(): PropostaRegistro[] {
    return this.readAll().map((item) => this.toPublicRecord(item));
  }

  findFileInfo(id: string): { filePath: string; nomeOriginal: string; mimeType: string } | null {
    const found = this.readAll().find((item) => item.id === id);
    if (!found) return null;

    const filePath = this.resolveSafeFilePath(found.arquivoNomeArmazenado);
    if (!fs.existsSync(filePath)) return null;

    return {
      filePath,
      nomeOriginal: found.arquivo.nomeOriginal,
      mimeType: found.arquivo.mimeType,
    };
  }

  private resolveSafeFilePath(nomeArmazenado: string): string {
    const resolved = path.resolve(this.uploadsDir, nomeArmazenado);
    if (!resolved.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('Caminho de arquivo inválido.');
    }
    return resolved;
  }
}
