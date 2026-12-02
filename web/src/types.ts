export type TipoLigacao = 'monofasico' | 'bifasico' | 'trifasico';

export interface DadosSimulacao {
  consumoKwh: number;
  tarifa: number;
  tipoLigacao: TipoLigacao;
  desconto: number;
}

export interface ResultadoSimulacao {
  valorSemDesconto: number;
  valorComDesconto: number;
  economiaMensal: number;
  economiaAnual: number;
}

export interface SimulacaoRegistro extends DadosSimulacao, ResultadoSimulacao {
  id: string;
  criadaEm: string;
}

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

export interface ApiErrorResponse {
  error: string;
  details?: Record<string, string>;
}
