import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import Spinner from '../components/Spinner';
import {
  CheckIcon,
  CameraIcon,
  QrCodeIcon,
} from '../components/Icons';
import api from '../services/api';

interface CheckInResult {
  valid: boolean;
  message: string;
  status?: string;
  checkedInAt?: string;
  ticket?: {
    orderId: string;
    customer: string;
    email: string;
    event: string;
    date: string;
    location: string;
    quantity: number;
    batchName?: string;
  };
}

interface CheckInHistoryItem {
  id: string;
  createdAt: string;
  order: {
    user: { name: string; email: string };
    event: { name: string };
    quantity: number;
  };
}

interface EventItem {
  id: string;
  name: string;
  date: string;
  location: string;
}

export default function CheckInScanner() {
  const { eventId: urlEventId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(urlEventId || '');
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [history, setHistory] = useState<CheckInHistoryItem[]>([]);
  const [stats, setStats] = useState<{ totalOrders: number; checkedInOrders: number; totalCheckIns: number; presenceRate: number } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    // Load events list for selection
    api.get('/events').then(({ data }) => {
      setEvents(data);
      if (!selectedEventId && data.length > 0) {
        setSelectedEventId(data[0].id);
      }
    });
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!selectedEventId) return;
    loadStatsAndHistory(selectedEventId);
  }, [selectedEventId]);

  async function loadStatsAndHistory(evId: string) {
    try {
      const [statsRes, histRes] = await Promise.all([
        api.get(`/checkin/event/${evId}/stats`),
        api.get(`/checkin/event/${evId}/history`),
      ]);
      setStats(statsRes.data);
      setHistory(histRes.data);
    } catch (err) {
      console.error('Erro ao carregar estatísticas do checkin', err);
    }
  }

  async function handleValidate(codeToScan?: string) {
    const code = codeToScan || qrCodeInput.trim();
    if (!code) return;
    setScanning(true);
    setResult(null);

    try {
      const { data } = await api.post('/checkin/scan', { qrCode: code });
      setResult(data);
      setQrCodeInput('');
      if (selectedEventId) loadStatsAndHistory(selectedEventId);
      // Play positive audio feedback
      playBeep(true);
    } catch (err: any) {
      const errData = err.response?.data || { valid: false, message: 'Erro ao validar ingresso' };
      setResult(errData);
      playBeep(false);
    } finally {
      setScanning(false);
    }
  }

  function playBeep(success: boolean) {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = success ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(success ? 880 : 220, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + (success ? 0.2 : 0.4));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (success ? 0.2 : 0.4));
    } catch (e) {
      // Audio context might be restricted before interaction
    }
  }

  async function toggleCamera() {
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraActive(true);
      } catch (err) {
        alert('Não foi possível acessar a câmera do dispositivo. Use o leitor ou digite o código manualmente.');
      }
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#07080b', color: '#f8fafc', paddingBottom: '5rem' }}>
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
              FastFlow Access
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button onClick={() => navigate('/organizer')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Painel Organizador
            </button>
            <button onClick={() => navigate('/tickets')} className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}>
              Meus Ingressos
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: '1160px', margin: '2rem auto', padding: '0 1.5rem' }}>
        {/* Event selector bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8' }}>
              <QrCodeIcon size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Controle de Portaria</div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 650, margin: 0, color: '#f8fafc' }}>
                Validação de Ingressos em Tempo Real
              </h2>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <label style={{ fontSize: '0.84rem', color: '#94a3b8' }}>Evento:</label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              style={{
                background: '#151922',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#f8fafc',
                borderRadius: '8px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.86rem',
                outline: 'none',
              }}
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Metrics Row */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <div style={{ background: '#0d1017', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '1rem 1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Check-ins Realizados</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#34d399', marginTop: '0.25rem' }}>{stats.checkedInOrders}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>de {stats.totalOrders} ingressos vendidos</div>
            </div>

            <div style={{ background: '#0d1017', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '1rem 1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Taxa de Presença</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#818cf8', marginTop: '0.25rem' }}>{stats.presenceRate}%</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>do público já entrou no festival</div>
            </div>

            <div style={{ background: '#0d1017', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '1rem 1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Entradas Restantes</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#f59e0b', marginTop: '0.25rem' }}>
                {Math.max(0, stats.totalOrders - stats.checkedInOrders)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>aguardando validação</div>
            </div>
          </div>
        )}

        {/* Scanner and Validation Area */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2rem' }}>
          {/* Scanner column */}
          <div>
            <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 650, margin: '0 0 1rem 0' }}>
                Leitor de QR Code & Código
              </h3>

              {/* Camera view toggle */}
              <div style={{ marginBottom: '1.25rem' }}>
                <button
                  onClick={toggleCamera}
                  className="btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.88rem' }}
                >
                  <CameraIcon size={18} /> {cameraActive ? 'Fechar Câmera' : 'Abrir Câmera do Dispositivo'}
                </button>
                {cameraActive && (
                  <div style={{ marginTop: '0.75rem', borderRadius: '12px', overflow: 'hidden', background: '#000', position: 'relative' }}>
                    <video ref={videoRef} autoPlay playsInline style={{ width: '100%', maxHeight: '240px', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', inset: 0, border: '2px solid rgba(99, 102, 241, 0.5)', borderRadius: '12px', pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ background: 'rgba(0,0,0,0.6)', padding: '0.3rem 0.75rem', borderRadius: '6px', fontSize: '0.75rem', color: '#818cf8' }}>
                        Alinhe o QR Code na tela
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Fast Barcode/QR input form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleValidate();
                }}
                style={{ display: 'flex', gap: '0.75rem' }}
              >
                <input
                  type="text"
                  placeholder="Escaneie ou digite o código (ex: FF-...)"
                  value={qrCodeInput}
                  onChange={(e) => setQrCodeInput(e.target.value)}
                  autoFocus
                  style={{
                    flex: 1,
                    background: '#151922',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#f8fafc',
                    borderRadius: '10px',
                    padding: '0.75rem 1rem',
                    fontSize: '0.95rem',
                    outline: 'none',
                    fontFamily: 'monospace',
                  }}
                />
                <button
                  type="submit"
                  disabled={scanning || !qrCodeInput.trim()}
                  className="btn-primary"
                  style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem', whiteSpace: 'nowrap' }}
                >
                  {scanning ? <Spinner size="sm" /> : 'Validar'}
                </button>
              </form>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
                Suporta leitores a laser/USB, pistolas leitoras de código de barras e entrada manual.
              </div>
            </div>

            {/* Verification Result Banner */}
            {result && (
              <div
                style={{
                  background: result.valid ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                  border: `2px solid ${result.valid ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                  borderRadius: '16px',
                  padding: '1.5rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  animation: 'fadeIn 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: result.valid ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                    color: result.valid ? '#34d399' : '#f87171',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {result.valid ? <CheckIcon size={24} /> : '✕'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: result.valid ? '#34d399' : '#f87171' }}>
                    {result.valid ? 'ENTRADA LIBERADA' : 'ACESSO NEGADO'}
                  </div>
                  <div style={{ color: '#cbd5e1', fontSize: '0.92rem', marginTop: '0.2rem' }}>
                    {result.message}
                  </div>

                  {result.ticket && (
                    <div style={{ marginTop: '1rem', background: 'rgba(0,0,0,0.3)', borderRadius: '10px', padding: '1rem', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.65rem', fontSize: '0.85rem' }}>
                      <div>
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Comprador:</span>
                        <div style={{ fontWeight: 650, color: '#f8fafc' }}>{result.ticket.customer}</div>
                      </div>
                      <div>
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>E-mail:</span>
                        <div style={{ color: '#cbd5e1' }}>{result.ticket.email}</div>
                      </div>
                      <div>
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Evento:</span>
                        <div style={{ color: '#cbd5e1' }}>{result.ticket.event}</div>
                      </div>
                      <div>
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Quantidade:</span>
                        <div style={{ fontWeight: 650, color: '#34d399' }}>{result.ticket.quantity} ingresso(s)</div>
                      </div>
                    </div>
                  )}

                  {result.checkedInAt && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#f87171' }}>
                      Primeira entrada registrada em: {new Date(result.checkedInAt).toLocaleString('pt-BR')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* History column */}
          <div>
            <div style={{ background: '#0e1118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem', maxHeight: '520px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 650, margin: 0 }}>
                  Últimas Entradas Registradas
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  {history.length} leituras
                </span>
              </div>

              {history.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 0', color: '#64748b', fontSize: '0.85rem' }}>
                  Nenhum check-in registrado para este evento ainda.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: '10px',
                        padding: '0.75rem 1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f8fafc' }}>
                          {item.order.user?.name || 'Cliente'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                          {item.order.quantity} un • {item.order.user?.email}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#34d399', fontSize: '0.7rem', fontWeight: 600, padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                          OK
                        </span>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.2rem' }}>
                          {new Date(item.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

