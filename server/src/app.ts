import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { createProposalsRouter } from './routes/proposals';
import { createSimulationsRouter } from './routes/simulations';
import { ProposalsStore } from './storage/proposalsStore';

export interface AppOptions {
  dataDir?: string;
  uploadsDir?: string;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const dataDir = options.dataDir ?? path.resolve(process.cwd(), 'data');
  const uploadsDir = options.uploadsDir ?? path.resolve(process.cwd(), 'uploads');
  const proposalsStore = new ProposalsStore(dataDir, uploadsDir);

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/simulations', createSimulationsRouter());
  app.use('/proposals', createProposalsRouter(proposalsStore));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'JSON inválido no corpo da requisição.' });
      return;
    }

    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

  return app;
}
