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

export const DISPONIBILIDADE_KWH: Record<TipoLigacao, number> = {
  monofasico: 30,
  bifasico: 50,
  trifasico: 100,
};

export const DESCONTO_MINIMO = 5;
export const DESCONTO_MAXIMO = 30;

export function arredondarMoeda(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function numeroValido(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

export function calcularSimulacao(dados: DadosSimulacao): ResultadoSimulacao {
  if (!(dados.tipoLigacao in DISPONIBILIDADE_KWH)) {
    throw new Error(`Tipo de ligação inválido: ${String(dados.tipoLigacao)}`);
  }
  if (!numeroValido(dados.consumoKwh) || dados.consumoKwh <= 0) {
    throw new Error('Consumo deve ser um número maior que zero');
  }
  if (!numeroValido(dados.tarifa) || dados.tarifa <= 0) {
    throw new Error('Tarifa deve ser um número maior que zero');
  }
  if (!numeroValido(dados.desconto) || dados.desconto < DESCONTO_MINIMO || dados.desconto > DESCONTO_MAXIMO) {
    throw new Error(`Desconto deve estar entre ${DESCONTO_MINIMO}% e ${DESCONTO_MAXIMO}%`);
  }

  const disponibilidade = DISPONIBILIDADE_KWH[dados.tipoLigacao];
  const consumoFaturado = Math.max(dados.consumoKwh, disponibilidade);
  const consumoDescontavel = Math.max(0, dados.consumoKwh - disponibilidade);

  const valorSemDesconto = arredondarMoeda(consumoFaturado * dados.tarifa);
  const valorComDesconto = arredondarMoeda(
    disponibilidade * dados.tarifa + consumoDescontavel * dados.tarifa * (1 - dados.desconto / 100),
  );
  // Consumo abaixo ou igual à disponibilidade: paga a disponibilidade cheia, sem economia.
  const valorComDescontoFinal = consumoDescontavel === 0 ? valorSemDesconto : valorComDesconto;
  const economiaMensal = arredondarMoeda(valorSemDesconto - valorComDescontoFinal);

  return {
    valorSemDesconto,
    valorComDesconto: valorComDescontoFinal,
    economiaMensal,
    economiaAnual: arredondarMoeda(economiaMensal * 12),
  };
}
