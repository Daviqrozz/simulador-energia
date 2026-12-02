import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { calcularSimulacao } from '../calculo';
import type { ProposalsStore } from '../storage/proposalsStore';
import { TAMANHO_MAX_ARQUIVO, validarDadosProposta } from '../validators';

export function createProposalsRouter(store: ProposalsStore): Router {
  const router = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: TAMANHO_MAX_ARQUIVO },
  });

  router.post(
    '/',
    (req: Request, res: Response, next: NextFunction) => {
      upload.single('arquivo')(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            error: 'Arquivo excede o limite máximo de 10 MB.',
            details: { arquivo: 'O arquivo deve ter no máximo 10 MB.' },
          });
          return;
        }
        if (err) {
          next(err);
          return;
        }
        next();
      });
    },
    (req, res) => {
      const validacao = validarDadosProposta(req.body as Record<string, unknown>, req.file);
      if (!validacao.ok) {
        res.status(400).json({
          error: 'Dados da proposta inválidos.',
          details: validacao.errors,
        });
        return;
      }

      const file = req.file!;
      const id = randomUUID();
      const ext = path.extname(file.originalname).toLowerCase();
      const nomeArmazenado = `${id}${ext}`;
      const resultadoSimulacao = calcularSimulacao(validacao.data.simulacao);

      const proposta = store.create(
        {
          id,
          criadaEm: new Date().toISOString(),
          nome: validacao.data.nome,
          telefone: validacao.data.telefone,
          email: validacao.data.email,
          documento: validacao.data.documento,
          simulacao: {
            ...validacao.data.simulacao,
            ...resultadoSimulacao,
          },
          arquivo: {
            nomeOriginal: path.basename(file.originalname),
            mimeType: file.mimetype,
            tamanho: file.size,
          },
        },
        nomeArmazenado,
        file.buffer,
      );

      res.status(201).json(proposta);
    },
  );

  router.get('/', (_req, res) => {
    res.json(store.list());
  });

  router.get('/:id/file', (req, res) => {
    const info = store.findFileInfo(req.params.id);
    if (!info) {
      res.status(404).json({ error: 'Arquivo da proposta não encontrado.' });
      return;
    }

    res.type(info.mimeType);
    res.download(info.filePath, info.nomeOriginal);
  });

  return router;
}
