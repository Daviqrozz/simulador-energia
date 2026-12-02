import { useState } from 'react';
import { ProposalModal } from './components/ProposalModal';
import { ProposalsPage } from './components/ProposalsPage';
import { SimulatorPage } from './components/SimulatorPage';
import type { SimulacaoRegistro } from './types';

type Tab = 'simulador' | 'propostas';

export function App() {
  const [tab, setTab] = useState<Tab>('simulador');
  const [simulacaoParaProposta, setSimulacaoParaProposta] = useState<SimulacaoRegistro | null>(null);

  return (
    <div className="min-h-screen bg-sunne-surface text-sunne-ink">
      <header className="border-b border-sunne-border bg-sunne-dark text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-xl font-bold text-white">Simulador de Economia</h1>
            <p className="text-xs text-slate-300">Energia com desconto na conta de luz</p>
          </div>
          <nav className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('simulador')}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === 'simulador'
                  ? 'bg-sunne-orange text-white'
                  : 'text-slate-200 hover:bg-sunne-forest'
              }`}
            >
              Simulador
            </button>
            <button
              type="button"
              onClick={() => setTab('propostas')}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === 'propostas'
                  ? 'bg-sunne-orange text-white'
                  : 'text-slate-200 hover:bg-sunne-forest'
              }`}
            >
              Propostas
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {tab === 'simulador' ? (
          <SimulatorPage onRequestProposal={(sim) => setSimulacaoParaProposta(sim)} />
        ) : (
          <ProposalsPage onGoToSimulator={() => setTab('simulador')} />
        )}
      </main>

      {simulacaoParaProposta && (
        <ProposalModal
          simulacao={simulacaoParaProposta}
          onClose={() => setSimulacaoParaProposta(null)}
          onCreated={() => {
            setSimulacaoParaProposta(null);
            setTab('propostas');
          }}
        />
      )}
    </div>
  );
}
