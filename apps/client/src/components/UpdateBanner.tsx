import { useState } from 'react';
import { SparklesIcon, CloseIcon } from './Icons';

export default function UpdateBanner() {
  const [isVisible, setIsVisible] = useState(() => {
    return localStorage.getItem('fastflow_update_dismissed') !== 'v3.0';
  });

  if (!isVisible) return null;

  const handleDismiss = () => {
    localStorage.setItem('fastflow_update_dismissed', 'v3.0');
    setIsVisible(false);
  };

  return (
    <div
      className="animate-fadeIn"
      style={{
        background: 'linear-gradient(90deg, rgba(99, 102, 241, 0.2) 0%, rgba(168, 85, 247, 0.18) 50%, rgba(16, 185, 129, 0.15) 100%)',
        borderBottom: '1px solid rgba(129, 140, 248, 0.3)',
        padding: '0.45rem 1.25rem',
        position: 'relative',
        zIndex: 110,
      }}
    >
      <div
        style={{
          maxWidth: '1240px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          fontSize: '0.78rem',
          color: '#e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              background: '#6366f1',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 700,
              padding: '0.15rem 0.5rem',
              borderRadius: '999px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            <SparklesIcon size={12} color="#ffffff" />
            FastFlow v3.0 SaaS
          </span>
          <span style={{ color: '#cbd5e1' }}>
            🔥 <strong>Grande Atualização:</strong> Carteira "Meus Ingressos" com QR Code oficial, Painel do Organizador com IA, Scanner de Portaria em tempo real e Lotes Dinâmicos com Mercado Pago Pix!
          </span>
        </div>

        <button
          onClick={handleDismiss}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '0.2rem',
            display: 'flex',
            alignItems: 'center',
            transition: 'color 0.15s',
          }}
          title="Fechar aviso"
        >
          <CloseIcon size={15} />
        </button>
      </div>
    </div>
  );
}
