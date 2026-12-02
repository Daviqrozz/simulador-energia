import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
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

interface ProposalRow {
  id: string;
  criada_em: string;
  nome: string;
  telefone: string;
  email: string;
  documento: string;
  simulacao_json: string;
  arquivo_nome_original: string;
  arquivo_nome_armazenado: string;
  arquivo_mime_type: string;
  arquivo_tamanho: number;
}

export class ProposalsStore {
  private readonly db: Database.Database;
  private readonly uploadsDir: string;

  constructor(dbPath: string, uploadsDir: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    fs.mkdirSync(uploadsDir, { recursive: true });

    this.uploadsDir = path.resolve(uploadsDir);
    this.db = new Database(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS proposals (
        id TEXT PRIMARY KEY,
        criada_em TEXT NOT NULL,
        nome TEXT NOT NULL,
        telefone TEXT NOT NULL,
        email TEXT NOT NULL,
        documento TEXT NOT NULL,
        simulacao_json TEXT NOT NULL,
        arquivo_nome_original TEXT NOT NULL,
        arquivo_nome_armazenado TEXT NOT NULL,
        arquivo_mime_type TEXT NOT NULL,
        arquivo_tamanho INTEGER NOT NULL
      );
    `);
  }

  private toRecord(row: ProposalRow): PropostaRegistro {
    return {
      id: row.id,
      criadaEm: row.criada_em,
      nome: row.nome,
      telefone: row.telefone,
      email: row.email,
      documento: row.documento,
      simulacao: JSON.parse(row.simulacao_json) as DadosSimulacao & ResultadoSimulacao,
      arquivo: {
        nomeOriginal: row.arquivo_nome_original,
        mimeType: row.arquivo_mime_type,
        tamanho: row.arquivo_tamanho,
      },
    };
  }

  create(proposta: PropostaRegistro, nomeArmazenado: string, buffer: Buffer): PropostaRegistro {
    const filePath = this.resolveSafeFilePath(nomeArmazenado);
    fs.writeFileSync(filePath, buffer);

    this.db
      .prepare(
        `INSERT INTO proposals (
          id, criada_em, nome, telefone, email, documento,
          simulacao_json, arquivo_nome_original, arquivo_nome_armazenado,
          arquivo_mime_type, arquivo_tamanho
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        proposta.id,
        proposta.criadaEm,
        proposta.nome,
        proposta.telefone,
        proposta.email,
        proposta.documento,
        JSON.stringify(proposta.simulacao),
        proposta.arquivo.nomeOriginal,
        nomeArmazenado,
        proposta.arquivo.mimeType,
        proposta.arquivo.tamanho,
      );

    return proposta;
  }

  list(): PropostaRegistro[] {
    const rows = this.db
      .prepare('SELECT * FROM proposals ORDER BY rowid DESC')
      .all() as ProposalRow[];
    return rows.map((row) => this.toRecord(row));
  }

  findFileInfo(id: string): { filePath: string; nomeOriginal: string; mimeType: string } | null {
    const row = this.db
      .prepare(
        'SELECT arquivo_nome_armazenado, arquivo_nome_original, arquivo_mime_type FROM proposals WHERE id = ?',
      )
      .get(id) as
      | Pick<ProposalRow, 'arquivo_nome_armazenado' | 'arquivo_nome_original' | 'arquivo_mime_type'>
      | undefined;

    if (!row) return null;

    const filePath = this.resolveSafeFilePath(row.arquivo_nome_armazenado);
    if (!fs.existsSync(filePath)) return null;

    return {
      filePath,
      nomeOriginal: row.arquivo_nome_original,
      mimeType: row.arquivo_mime_type,
    };
  }

  private resolveSafeFilePath(nomeArmazenado: string): string {
    const resolved = path.resolve(this.uploadsDir, nomeArmazenado);
    if (!resolved.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('Caminho de arquivo inválido.');
    }
    return resolved;
  }

  close(): void {
    this.db.close();
  }
}
