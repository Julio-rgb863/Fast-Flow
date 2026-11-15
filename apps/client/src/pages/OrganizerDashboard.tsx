import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import Spinner from '../components/Spinner';
import {
  BarChartIcon,
  TrendingUpIcon,
  TicketIcon,
  UsersIcon,
  SparklesIcon,
  QrCodeIcon,
  } from '../components/Icons';
import api from '../services/api';

interface DashboardData {
  event: { id: string; name: string; date: string; status: string };
  revenue: number;
  totalSold: number;
  totalCapacity: number;
  occupancyRate: number;
  paidOrders: number;
  pendingOrders: number;
  checkedIn: number;
  conversionRate: number;
  batches: Array<{
    id: string;
    name: string;
    price: number;
    totalQty: number;
    soldQty: number;
    isActive: boolean;
    sortOrder: number;
  }>;
}

interface SalesDay {
  date: string;
  revenue: number;
  tickets: number;
  orders: number;
}

interface AIInsight {
  type: 'warning' | 'success' | 'info';
  title: string;
  message: string;
  priority: string;
}

interface EventSummary {
  id: string;
  name: string;
  date: string;
}

export default function OrganizerDashboard() {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [salesData, setSalesData] = useState<SalesDay[]>([]);
  const [aiInsights, setAiInsights] = useState<{ summary: any; insights: AIInsight[] } | null>(null);
  const [loading, setLoading] = useState(true);

  // New batch form modal
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchName, setBatchName] = useState('Lote 1 - Promocional');
  const [batchPrice, setBatchPrice] = useState(120);
  const [batchQty, setBatchQty] = useState(250);
  const [savingBatch, setSavingBatch] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    api.get('/events').then(({ data }) => {
      setEvents(data);
      if (data.length > 0) {
        setSelectedEventId(data[0].id);
      } else {
        setLoading(false);
      }
    });
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!selectedEventId) return;
    loadDashboard(selectedEventId);
  }, [selectedEventId]);

  async function loadDashboard(eventId: string) {
    setLoading(true);
    try {
      const [dashRes, salesRes, aiRes] = await Promise.all([
        api.get(`/organizer/${eventId}/dashboard`),
        api.get(`/organizer/${eventId}/sales-chart`),
        api.get(`/organizer/${eventId}/ai-insights`),
      ]);
      setDashboard(dashRes.data);
      setSalesData(salesRes.data);
      setAiInsights(aiRes.data);
    } catch (err) {
      console.error('Erro ao carregar dashboard', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEventId) return;
    setSavingBatch(true);
    try {
      await api.post('/batches', {
        eventId: selectedEventId,
        name: batchName,
        price: Number(batchPrice),
        totalQty: Number(batchQty),
        sortOrder: (dashboard?.batches.length || 0) + 1,
      });
      setShowBatchModal(false);
      loadDashboard(selectedEventId);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao criar lote');
    } finally {
      setSavingBatch(false);
    }
  }

  const maxRevenueInChart = Math.max(...salesData.map(d => d.revenue), 100);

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
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
            <Logo size={28} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.05rem', fontWeight: 650, letterSpacing: '-0.02em', color: '#f8fafc' }}>
                FastFlow
              </span>
              <span style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', color: '#818cf8', fontSize: '0.68rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '4px', textTransform: 'uppercase' }}>
                Organizador
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {selectedEventId && (
              <button
                onClick={() => navigate(`/checkin/${selectedEventId}`)}
                className="btn-primary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <QrCodeIcon size={14} /> Abrir Scanner Portaria
              </button>
            )}
            <button onClick={() => navigate('/tickets')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Meus Ingressos
            </button>
            <button onClick={logout} className="btn-secondary" style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem', color: '#ef4444' }}>
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: '1240px', margin: '2rem auto', padding: '0 1.5rem' }}>
        {/* Title and Event Switcher */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#818cf8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Painel de Gestão SaaS
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: '0.2rem 0 0 0', letterSpacing: '-0.03em' }}>
              Dashboard do Evento
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.5rem 1rem' }}>
            <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>Selecionar Evento:</span>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              style={{
                background: '#151922',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#f8fafc',
                borderRadius: '8px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.88rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
          </div>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '6rem 0' }}>
            <Spinner size="lg" />
            <p style={{ marginTop: '1rem', color: '#94a3b8' }}>Calculando métricas e insights em tempo real...</p>
          </div>
        )}

        {!loading && dashboard && (
          <>
            {/* KPI Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
              {/* Revenue */}
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <span>Receita Total</span>
                  <TrendingUpIcon size={16} color="#34d399" />
                </div>
                <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#f8fafc', margin: '0.5rem 0 0.2rem 0' }}>
                  R$ {dashboard.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#34d399' }}>
                  {dashboard.paidOrders} pedidos aprovados
                </div>
              </div>

              {/* Tickets Sold */}
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <span>Ingressos Vendidos</span>
                  <TicketIcon size={16} color="#818cf8" />
                </div>
                <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#f8fafc', margin: '0.5rem 0 0.2rem 0' }}>
                  {dashboard.totalSold} <span style={{ fontSize: '1.1rem', color: '#64748b' }}>/ {dashboard.totalCapacity}</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#818cf8' }}>
                  {dashboard.occupancyRate}% da capacidade total
                </div>
              </div>

              {/* Conversion Rate */}
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <span>Conversão Checkout</span>
                  <BarChartIcon size={16} color="#f59e0b" />
                </div>
                <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#f8fafc', margin: '0.5rem 0 0.2rem 0' }}>
                  {dashboard.conversionRate}%
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  {dashboard.pendingOrders} pedidos pendentes
                </div>
              </div>

              {/* Check-ins / Portaria */}
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <span>Check-ins Portaria</span>
                  <UsersIcon size={16} color="#38bdf8" />
                </div>
                <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#38bdf8', margin: '0.5rem 0 0.2rem 0' }}>
                  {dashboard.checkedIn}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  {dashboard.totalSold > 0 ? Math.round((dashboard.checkedIn / dashboard.totalSold) * 100) : 0}% de presença
                </div>
              </div>
            </div>

            {/* Sales Chart Section */}
            <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.75rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 650, margin: 0 }}>
                    Evolução das Vendas (Últimos 30 Dias)
                  </h3>
                  <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: '0.25rem 0 0 0' }}>
                    Receita e volume de ingressos faturados por dia.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.78rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#818cf8' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#818cf8' }} /> Receita (R$)
                  </span>
                </div>
              </div>

              {salesData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3.5rem 0', color: '#64748b', fontSize: '0.9rem' }}>
                  Nenhuma venda registrada nos últimos 30 dias para este evento.
                </div>
              ) : (
                <div style={{ height: '220px', display: 'flex', alignItems: 'flex-end', gap: '0.5rem', paddingTop: '1rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {salesData.map((d, i) => {
                    const heightPercent = Math.max(10, (d.revenue / maxRevenueInChart) * 100);
                    return (
                      <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', height: '100%', justifyContent: 'flex-end' }}>
                        <div
                          title={`${d.date}: R$ ${d.revenue.toFixed(2)} (${d.tickets} ingressos)`}
                          style={{
                            width: '100%',
                            height: `${heightPercent}%`,
                            background: 'linear-gradient(180deg, #818cf8 0%, rgba(99, 102, 241, 0.3) 100%)',
                            borderRadius: '4px 4px 0 0',
                            transition: 'height 0.3s ease',
                            cursor: 'pointer',
                          }}
                        />
                        <span style={{ fontSize: '0.65rem', color: '#64748b', transform: 'rotate(-45deg)', whiteSpace: 'nowrap' }}>
                          {d.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Two-column: Lotes Manager & AI Insights */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2rem' }}>
              {/* Lotes de Ingressos */}
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 650, margin: 0 }}>
                      Lotes de Ingressos
                    </h3>
                    <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: '0.2rem 0 0 0' }}>
                      Defina lotes progressivos (Promocional, Geral, VIP) com virada automática de preço.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowBatchModal(true)}
                    className="btn-primary"
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
                  >
                    + Novo Lote
                  </button>
                </div>

                {dashboard.batches.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem 0', color: '#64748b', fontSize: '0.85rem', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '10px' }}>
                    Nenhum lote customizado criado. O evento está usando o preço base de R$ {dashboard.revenue}.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {dashboard.batches.map((b) => {
                      const percent = b.totalQty > 0 ? Math.round((b.soldQty / b.totalQty) * 100) : 0;
                      return (
                        <div
                          key={b.id}
                          style={{
                            background: b.isActive ? 'rgba(99, 102, 241, 0.05)' : 'rgba(255,255,255,0.02)',
                            border: `1px solid ${b.isActive ? 'rgba(99, 102, 241, 0.3)' : 'rgba(255,255,255,0.06)'}`,
                            borderRadius: '12px',
                            padding: '1rem',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ fontWeight: 650, fontSize: '0.92rem', color: '#f8fafc' }}>{b.name}</span>
                              {b.isActive && (
                                <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontSize: '0.68rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                                  LOTE ATIVO
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#34d399' }}>
                              R$ {b.price.toFixed(2)}
                            </span>
                          </div>

                          {/* Progress bar */}
                          <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden', margin: '0.5rem 0' }}>
                            <div style={{ width: `${percent}%`, height: '100%', background: percent >= 100 ? '#ef4444' : '#818cf8', borderRadius: '999px' }} />
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94a3b8' }}>
                            <span>Vendidos: {b.soldQty} de {b.totalQty} un</span>
                            <span>{percent}% vendido</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* FastFlow Intelligence (IA) */}
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                    <SparklesIcon size={16} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 650, margin: 0 }}>
                      FastFlow Intelligence
                    </h3>
                    <div style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 600 }}>IA Analítica do Organizador</div>
                  </div>
                </div>

                {aiInsights?.summary && (
                  <div style={{ background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.2)', borderRadius: '12px', padding: '0.85rem 1rem', marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', fontSize: '0.82rem' }}>
                    <div>
                      <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Tendência Semanal:</div>
                      <div style={{ fontWeight: 700, color: aiInsights.summary.salesTrend >= 0 ? '#34d399' : '#f87171' }}>
                        {aiInsights.summary.salesTrend >= 0 ? `+${aiInsights.summary.salesTrend}%` : `${aiInsights.summary.salesTrend}%`}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Contagem Regressiva:</div>
                      <div style={{ fontWeight: 700, color: '#f8fafc' }}>
                        {aiInsights.summary.daysToEvent} dias para o evento
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {aiInsights?.insights.map((insight, idx) => {
                    const isWarn = insight.type === 'warning';
                    const isSuccess = insight.type === 'success';
                    return (
                      <div
                        key={idx}
                        style={{
                          background: isWarn ? 'rgba(239, 68, 68, 0.08)' : isSuccess ? 'rgba(16, 185, 129, 0.08)' : 'rgba(99, 102, 241, 0.08)',
                          border: `1px solid ${isWarn ? 'rgba(239, 68, 68, 0.25)' : isSuccess ? 'rgba(16, 185, 129, 0.25)' : 'rgba(99, 102, 241, 0.25)'}`,
                          borderRadius: '12px',
                          padding: '1rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.88rem', fontWeight: 650, color: isWarn ? '#f87171' : isSuccess ? '#34d399' : '#818cf8' }}>
                            {insight.title}
                          </span>
                        </div>
                        <p style={{ color: '#cbd5e1', fontSize: '0.82rem', margin: 0, lineHeight: 1.5 }}>
                          {insight.message}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* New Batch Modal */}
      {showBatchModal && (
        <div
          onClick={() => setShowBatchModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '18px', maxWidth: '440px', width: '100%', padding: '1.75rem' }}
          >
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1rem 0' }}>Criar Novo Lote de Ingressos</h3>
            <form onSubmit={handleCreateBatch} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '0.35rem' }}>Nome do Lote</label>
                <input
                  type="text"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="Ex: Lote 1 - Promocional, VIP Open Bar..."
                  required
                  style={{ width: '100%', background: '#151922', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.65rem 0.85rem', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '0.35rem' }}>Preço (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={batchPrice}
                    onChange={(e) => setBatchPrice(Number(e.target.value))}
                    required
                    style={{ width: '100%', background: '#151922', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.65rem 0.85rem', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '0.35rem' }}>Quantidade Total</label>
                  <input
                    type="number"
                    min="1"
                    value={batchQty}
                    onChange={(e) => setBatchQty(Number(e.target.value))}
                    required
                    style={{ width: '100%', background: '#151922', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.65rem 0.85rem', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.65rem' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingBatch}
                  className="btn-primary"
                  style={{ flex: 1, padding: '0.65rem' }}
                >
                  {savingBatch ? 'Criando...' : 'Salvar Lote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

