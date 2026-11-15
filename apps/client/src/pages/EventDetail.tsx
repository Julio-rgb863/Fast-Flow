import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import Logo from '../components/Logo';
import Spinner from '../components/Spinner';
import {
  CalendarIcon,
  MapPinIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  CheckIcon,
  MusicIcon,
  UsersIcon,
  } from '../components/Icons';
import api from '../services/api';

interface Batch {
  id: string;
  name: string;
  price: number;
  totalQty: number;
  soldQty: number;
  isActive: boolean;
}

interface Artist {
  id: string;
  name: string;
  bio?: string;
  photoUrl?: string;
  stage?: string;
  startTime?: string;
}

interface EventImage {
  id: string;
  url: string;
  caption?: string;
}

interface Sponsor {
  id: string;
  name: string;
  logoUrl?: string;
  tier?: string;
}

interface Event {
  id: string;
  name: string;
  description: string;
  date: string;
  endDate?: string;
  location: string;
  totalTickets: number;
  soldTickets: number;
  price: number;
  bannerUrl?: string;
  category?: string;
  status?: string;
  batches?: Batch[];
  artists?: Artist[];
  images?: EventImage[];
  sponsors?: Sponsor[];
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  

  const [event, setEvent] = useState<Event | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'about' | 'lineup' | 'gallery' | 'sponsors'>('about');

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    api.get(`/events/${id}`)
      .then(({ data }) => {
        setEvent(data);
        if (data.batches && data.batches.length > 0) {
          const active = data.batches.find((b: Batch) => b.isActive) || data.batches[0];
          setSelectedBatchId(active.id);
        }
      })
      .catch((err) => console.error('Erro ao buscar evento', err))
      .finally(() => setLoading(false));
  }, [id]);

  // Update countdown every second
  useEffect(() => {
    if (!event) return;
    function updateTimer() {
      const diff = new Date(event!.date).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds });
    }

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [event]);

  // Current selected price
  const selectedBatch = event?.batches?.find((b) => b.id === selectedBatchId);
  const currentPrice = selectedBatch ? selectedBatch.price : event?.price || 0;
  const totalPrice = currentPrice * quantity;

  async function handleBuy() {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setBuying(true);
    setError('');
    try {
      const { data } = await api.post('/orders', {
        eventId: id,
        quantity,
        ticketBatchId: selectedBatchId || undefined,
      });

      navigate('/payment', {
        state: {
          orderId: data.id,
          total: data.total,
          eventName: event?.name,
          quantity: quantity,
          batchName: selectedBatch?.name || 'Ingresso Geral',
        },
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao processar compra de ingressos');
    } finally {
      setBuying(false);
    }
  }

  // Default mock lineup if event has none yet
  const defaultLineup: Artist[] = event?.artists && event.artists.length > 0 ? event.artists : [
    { id: '1', name: 'Vintage Culture', stage: 'Palco Principal', startTime: '22:00', photoUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&auto=format&fit=crop&q=80' },
    { id: '2', name: 'Alok', stage: 'Palco Sunset', startTime: '20:30', photoUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80' },
    { id: '3', name: 'Cat Dealers', stage: 'Palco Eletrônico', startTime: '19:00', photoUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80' },
    { id: '4', name: 'Dubdogz', stage: 'Palco Sunset', startTime: '17:30', photoUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&auto=format&fit=crop&q=80' },
  ];

  // Default mock gallery images if event has none
  const defaultGallery = event?.images && event.images.length > 0 ? event.images : [
    { id: '1', url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80', caption: 'Palco Principal à Noite' },
    { id: '2', url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80', caption: 'Público e Efeitos Especiais' },
    { id: '3', url: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=600&auto=format&fit=crop&q=80', caption: 'Pôr do Sol no Festival' },
    { id: '4', url: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80', caption: 'Área VIP & Lounges' },
  ];

  // Default sponsors
  const defaultSponsors = event?.sponsors && event.sponsors.length > 0 ? event.sponsors : [
    { id: '1', name: 'Heineken', tier: 'Master Sponsor' },
    { id: '2', name: 'Red Bull', tier: 'Energy Partner' },
    { id: '3', name: 'Mercado Pago', tier: 'Pagamentos Oficiais' },
    { id: '4', name: 'Spotify', tier: 'Official Streaming' },
  ];

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#07080b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner size="lg" />
        <p style={{ marginTop: '1rem', color: '#94a3b8' }}>Carregando detalhes do festival...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div style={{ minHeight: '100vh', background: '#07080b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#f8fafc' }}>
        <h2>Evento não encontrado</h2>
        <button onClick={() => navigate('/')} className="btn-primary" style={{ marginTop: '1rem' }}>Voltar para a Home</button>
      </div>
    );
  }

  const defaultHeroBg = event.bannerUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1600&auto=format&fit=crop&q=80';
  const eventDate = new Date(event.date);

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
            <span style={{ fontSize: '1.05rem', fontWeight: 650, letterSpacing: '-0.02em', color: '#f8fafc' }}>
              FastFlow
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <LanguageSwitcher />
            <button onClick={() => navigate('/tickets')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Meus Ingressos
            </button>
            <button onClick={() => navigate('/')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Todos os Eventos
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner with Festival Aesthetics */}
      <div
        style={{
          height: '420px',
          background: `linear-gradient(180deg, rgba(7, 8, 11, 0.4) 0%, rgba(7, 8, 11, 0.95) 100%), url(${defaultHeroBg}) center/cover no-repeat`,
          position: 'relative',
          display: 'flex',
          alignItems: 'flex-end',
          paddingBottom: '2.5rem',
        }}
      >
        <div style={{ maxWidth: '1240px', margin: '0 auto', width: '100%', padding: '0 1.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1.5rem' }}>
          <div>
            {/* Category / Live Badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <span style={{ background: 'rgba(99, 102, 241, 0.2)', border: '1px solid rgba(99, 102, 241, 0.4)', color: '#818cf8', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Festival Oficial
              </span>
              <span style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', fontSize: '0.75rem', fontWeight: 650, padding: '0.25rem 0.75rem', borderRadius: '999px' }}>
                ● Vendas Abertas
              </span>
            </div>

            <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', fontWeight: 800, margin: '0 0 0.5rem 0', letterSpacing: '-0.03em', textShadow: '0 4px 20px rgba(0,0,0,0.8)' }}>
              {event.name}
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', color: '#e2e8f0', fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CalendarIcon size={18} color="#818cf8" />
                <span>{eventDate.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} • {eventDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPinIcon size={18} color="#818cf8" />
                <span>{event.location}</span>
              </div>
            </div>
          </div>

          {/* Countdown Clock Box */}
          <div style={{ background: 'rgba(14, 17, 24, 0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', textAlign: 'center' }}>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 750, color: '#f8fafc' }}>{String(timeLeft.days).padStart(2, '0')}</div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Dias</div>
            </div>
            <div style={{ color: '#6366f1', fontSize: '1.25rem', fontWeight: 700 }}>:</div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 750, color: '#f8fafc' }}>{String(timeLeft.hours).padStart(2, '0')}</div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Horas</div>
            </div>
            <div style={{ color: '#6366f1', fontSize: '1.25rem', fontWeight: 700 }}>:</div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 750, color: '#f8fafc' }}>{String(timeLeft.minutes).padStart(2, '0')}</div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Min</div>
            </div>
            <div style={{ color: '#6366f1', fontSize: '1.25rem', fontWeight: 700 }}>:</div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 750, color: '#818cf8' }}>{String(timeLeft.seconds).padStart(2, '0')}</div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Seg</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Content & Sticky Purchase Box */}
      <main style={{ maxWidth: '1240px', margin: '2.5rem auto', padding: '0 1.5rem', display: 'grid', gridTemplateColumns: '1.4fr 0.9fr', gap: '2.5rem' }}>
        {/* Left Column: Festival Tabs & Content */}
        <div>
          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '0.75rem', marginBottom: '2rem' }}>
            {[
              { id: 'about', label: 'Sobre o Evento' },
              { id: 'lineup', label: 'Line-up Artistas' },
              { id: 'gallery', label: 'Galeria de Fotos' },
              { id: 'sponsors', label: 'Patrocinadores' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  background: activeTab === tab.id ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  border: activeTab === tab.id ? '1px solid rgba(99, 102, 241, 0.35)' : '1px solid transparent',
                  color: activeTab === tab.id ? '#f8fafc' : '#94a3b8',
                  borderRadius: '8px',
                  padding: '0.55rem 1rem',
                  fontSize: '0.88rem',
                  fontWeight: activeTab === tab.id ? 650 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: About */}
          {activeTab === 'about' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.75rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1rem 0' }}>Experiência FastFlow</h3>
                <p style={{ color: '#cbd5e1', fontSize: '0.95rem', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-line' }}>
                  {event.description}
                </p>
              </div>

              {/* Event Features Highlights */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
                  <ShieldCheckIcon size={20} color="#34d399" />
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 650, margin: '0.5rem 0 0.25rem 0' }}>Entrada Digital 100% Segura</h4>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: 0 }}>QR Code antifraude exclusivo com validação instantânea na portaria.</p>
                </div>
                <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
                  <UsersIcon size={20} color="#818cf8" />
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 650, margin: '0.5rem 0 0.25rem 0' }}>Capacidade Garantida</h4>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: 0 }}>Ingressos nominais com controle rigoroso de lotação e segurança.</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Line-up */}
          {activeTab === 'lineup' && (
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1.25rem 0' }}>Line-up Confirmado</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
                {defaultLineup.map((artist) => (
                  <div
                    key={artist.id}
                    style={{
                      background: '#0e1118',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        height: '180px',
                        background: artist.photoUrl ? `url(${artist.photoUrl}) center/cover no-repeat` : 'linear-gradient(135deg, #1e1b4b 0%, #31104b 100%)',
                        position: 'relative',
                      }}
                    >
                      {artist.stage && (
                        <span style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', color: '#818cf8', fontSize: '0.72rem', fontWeight: 650, padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
                          {artist.stage}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: '#f8fafc' }}>{artist.name}</h4>
                        {artist.startTime && (
                          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Horário: {artist.startTime}</span>
                        )}
                      </div>
                      <MusicIcon size={18} color="#818cf8" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Gallery */}
          {activeTab === 'gallery' && (
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1.25rem 0' }}>Momentos do Festival</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                {defaultGallery.map((img) => (
                  <div key={img.id} style={{ borderRadius: '14px', overflow: 'hidden', height: '200px', position: 'relative' }}>
                    <img src={img.url} alt={img.caption || 'Festival'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    {img.caption && (
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.8) 100%)', padding: '0.75rem', fontSize: '0.8rem', color: '#fff' }}>
                        {img.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 4: Sponsors */}
          {activeTab === 'sponsors' && (
            <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1rem 0' }}>Marcas & Patrocinadores Oficiais</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                {defaultSponsors.map((sp) => (
                  <div key={sp.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '1.25rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f8fafc', letterSpacing: '0.04em' }}>{sp.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#818cf8', marginTop: '0.25rem', textTransform: 'uppercase' }}>{sp.tier}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Ticket Batches & Checkout Card */}
        <div>
          <div
            style={{
              position: 'sticky',
              top: '90px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '20px',
              padding: '1.75rem',
              boxShadow: '0 20px 50px -10px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#818cf8', fontWeight: 650 }}>
                Selecione seu Ingresso
              </span>
              <span style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#34d399', fontSize: '0.72rem', fontWeight: 700, padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                Lotes Disponíveis
              </span>
            </div>

            {/* Ticket Batches Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              {event.batches && event.batches.length > 0 ? (
                event.batches.map((batch) => {
                  const isSelected = selectedBatchId === batch.id;
                  const isSoldOut = batch.soldQty >= batch.totalQty;
                  return (
                    <div
                      key={batch.id}
                      onClick={() => !isSoldOut && setSelectedBatchId(batch.id)}
                      style={{
                        background: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'rgba(255,255,255,0.02)',
                        border: `1.5px solid ${isSelected ? '#6366f1' : 'rgba(255,255,255,0.08)'}`,
                        borderRadius: '12px',
                        padding: '1rem',
                        cursor: isSoldOut ? 'not-allowed' : 'pointer',
                        opacity: isSoldOut ? 0.5 : 1,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 650, fontSize: '0.92rem', color: '#f8fafc' }}>
                            {batch.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: isSoldOut ? '#ef4444' : '#94a3b8' }}>
                            {isSoldOut ? 'Lote Esgotado' : `${batch.totalQty - batch.soldQty} ingressos restantes`}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.15rem', fontWeight: 750, color: '#34d399' }}>
                            R$ {batch.price.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    background: 'rgba(99, 102, 241, 0.12)',
                    border: '1.5px solid #6366f1',
                    borderRadius: '12px',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 650, fontSize: '0.92rem', color: '#f8fafc' }}>Ingresso Geral</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Acesso completo ao festival</div>
                    </div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 750, color: '#34d399' }}>
                      R$ {event.price.toFixed(2)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Picker */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.03)', padding: '0.75rem 1rem', borderRadius: '12px' }}>
              <span style={{ fontSize: '0.88rem', color: '#cbd5e1', fontWeight: 550 }}>Quantidade:</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  -
                </button>
                <span style={{ fontSize: '1rem', fontWeight: 700, minWidth: '20px', textAlign: 'center' }}>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(10, quantity + 1))}
                  style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  +
                </button>
              </div>
            </div>

            {/* Total calculation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1rem', marginBottom: '1.25rem' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Total do Pedido:</span>
              <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#34d399' }}>
                R$ {totalPrice.toFixed(2)}
              </span>
            </div>

            {error && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', padding: '0.75rem', borderRadius: '10px', fontSize: '0.82rem', marginBottom: '1rem' }}>
                {error}
              </div>
            )}

            {/* CTA Button */}
            <button
              onClick={handleBuy}
              disabled={buying}
              className="btn-primary"
              style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', fontWeight: 650, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {buying ? <Spinner size="sm" /> : <>Comprar Ingressos <ArrowRightIcon size={18} /></>}
            </button>

            {/* Badges footer */}
            <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.75rem', color: '#94a3b8' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckIcon size={14} color="#34d399" /> Pagamento com Pix Instantâneo ou Cartão em até 12x
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckIcon size={14} color="#34d399" /> Ingresso com QR Code direto na Carteira Digital
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


