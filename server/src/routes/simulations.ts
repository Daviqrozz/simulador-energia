import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { calcularSimulacao, type DadosSimulacao, type ResultadoSimulacao } from '../calculo';
import { validarDadosSimulacao } from '../validators';

export interface SimulacaoRegistro extends DadosSimulacao, ResultadoSimulacao {
  id: string;
  criadaEm: string;
}

export function createSimulationsRouter(): Router {
  const router = Router();
  const simulacoes: SimulacaoRegistro[] = [];

  router.post('/', (req, res) => {
    const validacao = validarDadosSimulacao(req.body);
    if (!validacao.ok) {
      res.status(400).json({
        error: 'Dados da simulação inválidos.',
        details: validacao.errors,
      });
      return;
    }

    const resultado = calcularSimulacao(validacao.data);
    const registro: SimulacaoRegistro = {
      id: randomUUID(),
      criadaEm: new Date().toISOString(),
      ...validacao.data,
      ...resultado,
    };

    simulacoes.unshift(registro);
    res.status(201).json(registro);
  });

  router.get('/', (_req, res) => {
    res.json(simulacoes);
  });

  return router;
}
