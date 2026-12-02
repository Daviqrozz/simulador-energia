import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SimulatorPage } from './SimulatorPage';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SimulatorPage', () => {
  it('exibe erros de validação quando campos são inválidos', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200 }),
    );

    const user = userEvent.setup();
    render(<SimulatorPage onRequestProposal={vi.fn()} />);

    const consumo = screen.getByLabelText(/Consumo mensal/i);
    await user.clear(consumo);
    await user.type(consumo, '0');

    const desconto = screen.getByLabelText(/Desconto Sunne/i);
    await user.clear(desconto);
    await user.type(desconto, '40');

    await user.click(screen.getByRole('button', { name: /Simular economia/i }));

    expect(screen.getByText(/consumo válido maior que zero/i)).toBeInTheDocument();
    expect(screen.getByText(/entre 5% e 30%/i)).toBeInTheDocument();
  });

  it('converte tarifa com vírgula para number, exibe resultado e atualiza histórico', async () => {
    const simCriada = {
      id: 'sim-1',
      criadaEm: '2026-12-02T12:00:00.000Z',
      consumoKwh: 300,
      tarifa: 1,
      tipoLigacao: 'monofasico',
      desconto: 15,
      valorSemDesconto: 300,
      valorComDesconto: 259.5,
      economiaMensal: 40.5,
      economiaAnual: 486,
    };

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(simCriada), { status: 201 }));

    const user = userEvent.setup();
    render(<SimulatorPage onRequestProposal={vi.fn()} />);

    const tarifa = screen.getByLabelText(/Tarifa/i);
    await user.clear(tarifa);
    await user.type(tarifa, '1,00');

    await user.click(screen.getByRole('button', { name: /Simular economia/i }));

    await waitFor(() => {
      expect(screen.getByText(/Resultado da simulação/i)).toBeInTheDocument();
    });

    const postCall = fetchMock.mock.calls[1];
    const bodySent = JSON.parse((postCall[1] as RequestInit).body as string);
    expect(bodySent.tarifa).toBe(1);
    expect(typeof bodySent.tarifa).toBe('number');

    expect(screen.getByRole('button', { name: /Gerar proposta/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /300 kWh/i })).toBeInTheDocument();
  });
});
