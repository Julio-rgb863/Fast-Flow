import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HomeIcon, TicketIcon, ShoppingBagIcon, UserIcon } from './Icons';

export default function MobileBottomNav() {
  const { user } = useAuth();

  const navItems = [
    { to: '/', label: 'Início', icon: HomeIcon },
    { to: user ? '/tickets' : '/login', label: 'Ingressos', icon: TicketIcon },
    { to: user ? '/organizer' : '/login', label: 'Organizador', icon: ShoppingBagIcon },
    { to: user ? '/tickets' : '/login', label: user ? 'Perfil' : 'Entrar', icon: UserIcon },
  ];

  return (
    <nav
      className="mobile-glass-nav mobile-safe-bottom"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingTop: '0.6rem',
        paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))',
        background: 'rgba(7, 8, 11, 0.92)',
        backdropFilter: 'blur(16px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
      aria-label="Navegação Mobile"
    >
      <style>{`
        @media (min-width: 769px) {
          .mobile-bottom-bar {
            display: none !important;
          }
        }
      `}</style>
      <div className="mobile-bottom-bar" style={{ display: 'contents' }}>
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            className={({ isActive }) =>
              `touch-press flex flex-col items-center justify-center transition-all ${
                isActive ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`
            }
            style={{
              padding: '0.25rem 0.8rem',
              borderRadius: '8px',
              textDecoration: 'none',
              gap: '0.25rem',
            }}
          >
            <item.icon size={20} />
            <span style={{ fontSize: '0.68rem', letterSpacing: '-0.01em' }}>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
