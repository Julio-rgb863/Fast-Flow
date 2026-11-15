import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import Logo from '../components/Logo';
import Spinner from '../components/Spinner';
import {
  CalendarIcon,
  MapPinIcon,
  TicketIcon,
  QrCodeIcon,
  PrinterIcon,
  CopyIcon,
  ArrowRightIcon,
} from '../components/Icons';
import api from '../services/api';

export interface WalletOrder {
  id: string;
  quantity: number;
  total: number;
  status: string;
  qrCode?: string;
  checkedIn?: boolean;
  checkedInAt?: string;
  createdAt: string;
  batch?: {
    id: string;
    name: string;
    price: number;
  };
  event: {
    id: string;
    name: string;
    date: string;
    endDate?: string;
    location: string;
    price: number;
    bannerUrl?: string;
    category?: string;
  };
}

export default function TicketWallet() {
  const [orders, setOrders] = useState<WalletOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<WalletOrder | null>(null);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'used' | 'cancelled'>('upcoming');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { isAuthenticated, user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    api.get('/orders/my-orders')
      .then(({ data }) => setOrders(data))
      .catch((err) => console.error('Erro ao carregar ingressos', err))
      .finally(() => setLoading(false));
  }, [isAuthenticated, navigate]);

  function getStatusInfo(order: WalletOrder) {
    if (order.status === 'cancelled') {
      return { label: 'Cancelado', bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.25)', color: '#f87171' };
    }
    if (order.checkedIn) {
      return { label: 'Utilizado', bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.25)', color: '#60a5fa' };
    }
    const isPast = new Date(order.event.date) < new Date();
    if (isPast) {
      return { label: 'Encerrado', bg: 'rgba(148, 163, 184, 0.1)', border: 'rgba(148, 163, 184, 0.2)', color: '#94a3b8' };
    }
    return { label: 'Válido • Pronto p/ entrada', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.25)', color: '#34d399' };
  }

  function getDaysToEvent(dateStr: string) {
    const diff = new Date(dateStr).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Evento realizado';
    if (days === 0) return 'É HOJE!';
    if (days === 1) return 'Falta 1 dia';
    return `Faltam ${days} dias`;
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  }

  async function handleCancel(id: string) {
    if (!window.confirm('Tem certeza que deseja cancelar este ingresso?')) return;
    setCancellingId(id);
    try {
      await api.patch(`/orders/${id}/cancel`);
      setOrders(prev => prev.map(o => (o.id === id ? { ...o, status: 'cancelled' } : o)));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao cancelar ingresso');
    } finally {
      setCancellingId(null);
    }
  }

  const now = new Date();
  const upcomingOrders = orders.filter(o => o.status !== 'cancelled' && !o.checkedIn && new Date(o.event.date) >= now);
  const usedOrders = orders.filter(o => o.checkedIn || (new Date(o.event.date) < now && o.status !== 'cancelled'));
  const cancelledOrders = orders.filter(o => o.status === 'cancelled');

  const filteredOrders = filter === 'all'
    ? orders
    : filter === 'upcoming'
    ? upcomingOrders
    : filter === 'used'
    ? usedOrders
    : cancelledOrders;

  return (
    <div style={{ minHeight: '100vh', background: '#07080b', color: '#f8fafc', paddingBottom: '6rem' }}>
      {/* Topbar */}
      <header
        style={{
          background: 'rgba(7, 8, 11, 0.85)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          padding: '0.85rem 1.5rem',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}
      >
        <div style={{ maxWidth: '1160px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
            <Logo size={28} />
            <span style={{ fontSize: '1.05rem', fontWeight: 650, letterSpacing: '-0.02em', color: '#f8fafc' }}>
              FastFlow
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <LanguageSwitcher />
            <button onClick={() => navigate('/organizer')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Painel Organizador
            </button>
            <button onClick={() => navigate('/')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Festivais
            </button>
            <button onClick={logout} className="btn-secondary" style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
              {t.nav.logout}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '1160px', margin: '2.5rem auto', padding: '0 1.5rem' }}>
        {/* Header Title & Stats */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.25)', borderRadius: '999px', padding: '0.3rem 0.75rem', color: '#818cf8', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.75rem' }}>
              <TicketIcon size={14} /> FastFlow Ticket Wallet
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
              Meus Ingressos
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.92rem', margin: '0.4rem 0 0 0' }}>
              Apresente o QR Code na portaria do evento para liberação imediata.
            </p>
          </div>

          {/* Quick Counter Badges */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ background: '#0e1117', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.65rem 1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#34d399' }}>{upcomingOrders.length}</div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Próximos</div>
            </div>
            <div style={{ background: '#0e1117', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.65rem 1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#60a5fa' }}>{usedOrders.length}</div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Histórico</div>
            </div>
            <div style={{ background: '#0e1117', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.65rem 1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc' }}>{orders.length}</div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total</div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '0.75rem', marginBottom: '2rem' }}>
          {[
            { id: 'upcoming', label: `Próximos (${upcomingOrders.length})` },
            { id: 'all', label: `Todos (${orders.length})` },
            { id: 'used', label: `Histórico / Utilizados (${usedOrders.length})` },
            { id: 'cancelled', label: `Cancelados (${cancelledOrders.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              style={{
                background: filter === tab.id ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                border: filter === tab.id ? '1px solid rgba(99, 102, 241, 0.35)' : '1px solid transparent',
                color: filter === tab.id ? '#f8fafc' : '#94a3b8',
                borderRadius: '8px',
                padding: '0.45rem 0.9rem',
                fontSize: '0.84rem',
                fontWeight: filter === tab.id ? 600 : 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Loading state */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '5rem 0' }}>
            <Spinner size="lg" />
            <p style={{ marginTop: '1rem', color: '#94a3b8', fontSize: '0.9rem' }}>Carregando sua carteira de ingressos...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && filteredOrders.length === 0 && (
          <div style={{ background: '#0e1117', border: '1px dashed rgba(255,255,255,0.12)', borderRadius: '16px', padding: '4rem 2rem', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(99, 102, 241, 0.1)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8', marginBottom: '1rem' }}>
              <TicketIcon size={28} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 650, margin: '0 0 0.5rem 0' }}>
              Nenhum ingresso nesta categoria
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
              Você não possui ingressos cadastrados no momento. Que tal conferir os festivais e eventos em destaque?
            </p>
            <button onClick={() => navigate('/')} className="btn-primary" style={{ padding: '0.65rem 1.4rem' }}>
              Explorar Festivais <ArrowRightIcon size={16} />
            </button>
          </div>
        )}

        {/* Tickets Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {filteredOrders.map((order) => {
            const status = getStatusInfo(order);
            const qrValue = order.qrCode || `FF-${order.id}`;
            const eventDate = new Date(order.event.date);

            return (
              <div
                key={order.id}
                style={{
                  background: 'linear-gradient(180deg, #0e1118 0%, #090b10 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  boxShadow: '0 12px 30px -10px rgba(0,0,0,0.5)',
                  transition: 'transform 0.2s ease, border-color 0.2s ease',
                }}
              >
                {/* Header with Event Banner / Category */}
                <div
                  style={{
                    height: '110px',
                    background: order.event.bannerUrl
                      ? `linear-gradient(180deg, rgba(7,8,11,0.2) 0%, rgba(7,8,11,0.9) 100%), url(${order.event.bannerUrl}) center/cover`
                      : 'linear-gradient(135deg, rgba(99, 102, 241, 0.3) 0%, rgba(168, 85, 247, 0.2) 100%)',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ background: status.bg, border: `1px solid ${status.border}`, color: status.color, fontSize: '0.7rem', fontWeight: 650, borderRadius: '999px', padding: '0.2rem 0.55rem' }}>
                      {status.label}
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#cbd5e1', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', padding: '0.2rem 0.5rem', borderRadius: '6px' }}>
                      {getDaysToEvent(order.event.date)}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#818cf8', fontWeight: 600 }}>
                      {order.batch?.name || 'Ingresso Geral'} • {order.quantity} un
                    </span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0.1rem 0 0 0', color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {order.event.name}
                    </h3>
                  </div>
                </div>

                {/* Ticket Details */}
                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#cbd5e1', fontSize: '0.85rem' }}>
                    <CalendarIcon size={16} color="#818cf8" />
                    <span>
                      {eventDate.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} • {eventDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#cbd5e1', fontSize: '0.85rem' }}>
                    <MapPinIcon size={16} color="#818cf8" />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {order.event.location}
                    </span>
                  </div>

                  {/* QR Code Preview Box */}
                  <div
                    onClick={() => setSelectedTicket(order)}
                    style={{
                      marginTop: '0.5rem',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '12px',
                      padding: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    <div style={{ background: '#ffffff', padding: '6px', borderRadius: '8px', display: 'inline-flex' }}>
                      <QRCodeSVG value={qrValue} size={64} level="M" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Código de Entrada</div>
                      <div style={{ fontSize: '0.82rem', fontFamily: 'monospace', color: '#e2e8f0', fontWeight: 600, wordBreak: 'break-all' }}>
                        {qrValue.substring(0, 16)}...
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#818cf8', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <QrCodeIcon size={12} /> Clique para ampliar QR
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div style={{ padding: '0.85rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc' }}>
                    R$ {order.total.toFixed(2)}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {order.status !== 'cancelled' && !order.checkedIn && (
                      <button
                        onClick={() => handleCancel(order.id)}
                        disabled={cancellingId === order.id}
                        style={{ background: 'transparent', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#ef4444', borderRadius: '6px', padding: '0.35rem 0.65rem', fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        {cancellingId === order.id ? 'Cancelando...' : 'Cancelar'}
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedTicket(order)}
                      className="btn-primary"
                      style={{ padding: '0.35rem 0.8rem', fontSize: '0.78rem' }}
                    >
                      Acessar QR
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Fullscreen Ticket / QR Code Modal */}
      {selectedTicket && (
        <div
          onClick={() => setSelectedTicket(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1.5rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '20px',
              maxWidth: '440px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(0,0,0,0.9)',
              position: 'relative',
            }}
          >
            {/* Modal Header */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Logo size={22} />
                <span style={{ fontSize: '0.9rem', fontWeight: 650, color: '#f8fafc' }}>Ingresso Oficial FastFlow</span>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.25rem', cursor: 'pointer', padding: '0.2rem' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.75rem', textAlign: 'center' }}>
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#818cf8', fontWeight: 600 }}>
                {selectedTicket.batch?.name || 'Ingresso Geral'}
              </span>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 700, margin: '0.25rem 0 1rem 0', color: '#f8fafc' }}>
                {selectedTicket.event.name}
              </h2>

              {/* QR Code Container */}
              <div
                style={{
                  background: '#ffffff',
                  padding: '1.25rem',
                  borderRadius: '16px',
                  display: 'inline-block',
                  margin: '0.5rem auto 1.25rem auto',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
                }}
              >
                <QRCodeSVG
                  value={selectedTicket.qrCode || `FF-${selectedTicket.id}`}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                Código do Ingresso:
              </div>
              <div
                onClick={() => copyCode(selectedTicket.qrCode || selectedTicket.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '8px',
                  fontFamily: 'monospace',
                  fontSize: '0.88rem',
                  color: '#e2e8f0',
                  cursor: 'pointer',
                  marginBottom: '1.5rem',
                }}
              >
                {selectedTicket.qrCode || selectedTicket.id}
                <CopyIcon size={14} color="#818cf8" />
                {copiedCode && <span style={{ color: '#34d399', fontSize: '0.75rem' }}>Copiado!</span>}
              </div>

              {/* Info grid */}
              <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '1rem', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Titular:</span>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>{user?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Quantidade:</span>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>{selectedTicket.quantity} ingresso(s)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Data do Evento:</span>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>{new Date(selectedTicket.event.date).toLocaleDateString('pt-BR')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Local:</span>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>{selectedTicket.event.location}</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.3)', display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => window.print()}
                className="btn-secondary"
                style={{ flex: 1, padding: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
              >
                <PrinterIcon size={16} /> Imprimir / PDF
              </button>
              <button
                onClick={() => setSelectedTicket(null)}
                className="btn-primary"
                style={{ flex: 1, padding: '0.65rem', fontSize: '0.85rem' }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

