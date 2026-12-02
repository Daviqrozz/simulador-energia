import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Fluxo completo de propostas no App', () => {
  it('exibe estado vazio quando não há propostas', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }));

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Propostas' }));

    await waitFor(() => {
      expect(screen.getByText(/Ainda não há nenhuma proposta/i)).toBeInTheDocument();
    });
  });

  it('abre modal Gerar proposta, valida erros, envia proposta e lista com link de download', async () => {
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

    const propostaCriada = {
      id: 'prop-1',
      criadaEm: '2026-12-02T12:05:00.000Z',
      nome: 'Maria Silva',
      telefone: '(85) 91234-5678',
      email: 'maria@exemplo.com',
      documento: '529.982.247-25',
      simulacao: simCriada,
      arquivo: {
        nomeOriginal: 'conta-luz.pdf',
        mimeType: 'application/pdf',
        tamanho: 1024,
      },
    };

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(simCriada), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(propostaCriada), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([propostaCriada]), { status: 200 }));

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Simular economia/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Gerar proposta/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Gerar proposta/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Tenta enviar vazio para validar erros por campo
    await user.click(screen.getByRole('button', { name: /Enviar proposta/i }));
    expect(screen.getByText(/Informe seu nome completo/i)).toBeInTheDocument();
    expect(screen.getByText(/CPF ou CNPJ inválido/i)).toBeInTheDocument();

    // Preenche corretamente
    await user.type(screen.getByLabelText(/Nome completo/i), 'Maria Silva');
    await user.type(screen.getByLabelText(/Telefone/i), '85912345678');
    await user.type(screen.getByLabelText(/CPF ou CNPJ/i), '52998224725');
    await user.type(screen.getByLabelText(/E-mail/i), 'maria@exemplo.com');

    const file = new File(['%PDF-1.4'], 'conta-luz.pdf', { type: 'application/pdf' });
    await user.upload(screen.getByLabelText(/Conta de luz/i), file);

    await user.click(screen.getByRole('button', { name: /Enviar proposta/i }));

    await waitFor(() => {
      expect(screen.getByText(/Propostas enviadas \(1\)/i)).toBeInTheDocument();
    });

    const downloadLink = screen.getByRole('link', { name: /conta-luz\.pdf/i });
    expect(downloadLink).toHaveAttribute('href', '/api/proposals/prop-1/file');
    expect(downloadLink).toHaveAttribute('download', 'conta-luz.pdf');
  });
});
