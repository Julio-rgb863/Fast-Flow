import React, { useState } from 'react';
import { GoogleIcon, XIcon, FacebookIcon, SpinnerIcon, CloseIcon } from './Icons';

interface SocialAuthModalProps {
  isOpen: boolean;
  provider: 'Google' | 'X' | 'Facebook' | null;
  onClose: () => void;
  onSuccess: (data: { token: string; user: any }) => void;
}

export default function SocialAuthModal({ isOpen, provider, onClose, onSuccess }: SocialAuthModalProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !provider) return null;

  const providerConfig = {
    Google: {
      name: 'Google',
      color: '#ffffff',
      icon: <GoogleIcon size={20} />,
      btnBg: '#ffffff',
      btnText: '#1f2937',
      desc: 'Conectando com Conta Google...',
    },
    X: {
      name: 'X (Twitter)',
      color: '#ffffff',
      icon: <XIcon size={18} color="#000000" />,
      btnBg: '#ffffff',
      btnText: '#000000',
      desc: 'Conectando com o X...',
    },
    Facebook: {
      name: 'Facebook',
      color: '#ffffff',
      icon: <FacebookIcon size={20} color="#ffffff" />,
      btnBg: '#1877F2',
      btnText: '#ffffff',
      desc: 'Conectando com Facebook...',
    },
  }[provider];

  const handleSimulatedSocialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Import api dynamically or use direct fetch to avoid circular dependency
      const apiModule = await import('../services/api');
      const api = apiModule.default;

      const finalName = name.trim() || (provider === 'Google' ? 'Usuário Google' : provider === 'X' ? 'Usuário X' : 'Usuário Facebook');
      const finalEmail = email.trim();

      const { data } = await api.post('/users/social-login', {
        provider,
        email: finalEmail,
        name: finalName,
      });

      onSuccess(data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Falha ao autenticar com provedor social.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string, demoName: string) => {
    setEmail(demoEmail);
    setName(demoName);
    setLoading(true);
    setError('');

    try {
      const apiModule = await import('../services/api');
      const api = apiModule.default;

      const { data } = await api.post('/users/social-login', {
        provider,
        email: demoEmail,
        name: demoName,
      });

      onSuccess(data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Falha ao autenticar com provedor social.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="glass-panel animate-scaleUp"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '2rem',
          position: 'relative',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '0.25rem',
          }}
          aria-label="Fechar"
        >
          <CloseIcon size={18} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.75rem',
            }}
          >
            {providerConfig.icon}
          </div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: '#f8fafc', margin: '0 0 0.35rem 0' }}>
            Continuar com {providerConfig.name}
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: 0 }}>
            Login rápido, seguro e sem necessidade de memorizar senhas adicionais.
          </p>
        </div>

        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '8px',
              padding: '0.65rem 0.85rem',
              marginBottom: '1rem',
              color: '#f87171',
              fontSize: '0.82rem',
              lineHeight: 1.4,
            }}
          >
            {error}
          </div>
        )}

        {/* Quick 1-Tap Account Selector */}
        <div style={{ marginBottom: '1.25rem' }}>
          <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
            Acesso Rápido com 1 Toque
          </span>
          <button
            type="button"
            onClick={() => handleQuickDemo(`usuario.${provider.toLowerCase()}@fastflow.com.br`, `Conta ${providerConfig.name}`)}
            disabled={loading}
            className="saas-card-interactive"
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              borderRadius: '10px',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              background: 'rgba(99, 102, 241, 0.06)',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#6366f1',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
                fontSize: '0.85rem',
              }}
            >
              {provider[0]}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f8fafc' }}>
                Entrar com Minha Conta {providerConfig.name}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                usuario.{provider.toLowerCase()}@fastflow.com.br
              </div>
            </div>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1rem 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />
          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>ou informe outro email</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />
        </div>

        <form onSubmit={handleSimulatedSocialLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 500, color: '#94a3b8', marginBottom: '0.35rem' }}>
              Seu Nome Completo
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Carlos Silva"
              className="saas-input"
              style={{ width: '100%', padding: '0.6rem 0.8rem', fontSize: '0.85rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 500, color: '#94a3b8', marginBottom: '0.35rem' }}>
              Email vinculado ao {providerConfig.name}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`seu.email@${provider.toLowerCase()}.com`}
              required
              className="saas-input"
              style={{ width: '100%', padding: '0.6rem 0.8rem', fontSize: '0.85rem' }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{
              width: '100%',
              padding: '0.7rem',
              marginTop: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              fontWeight: 600,
            }}
          >
            {loading ? (
              <>
                <SpinnerIcon size={16} /> Autenticando...
              </>
            ) : (
              `Confirmar e Entrar com ${providerConfig.name}`
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
