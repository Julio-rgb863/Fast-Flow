import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetail from './pages/EventDetail';
import TicketWallet from './pages/TicketWallet';
import OrganizerDashboard from './pages/OrganizerDashboard';
import CheckInScanner from './pages/CheckInScanner';
import Payment from './pages/Payment';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentCancel from './pages/PaymentCancel';
import Admin from './pages/Admin';
import MobileBottomNav from './components/MobileBottomNav';

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/tickets" element={<TicketWallet />} />
            <Route path="/my-orders" element={<TicketWallet />} />
            <Route path="/organizer" element={<OrganizerDashboard />} />
            <Route path="/checkin" element={<CheckInScanner />} />
            <Route path="/checkin/:eventId" element={<CheckInScanner />} />
            <Route path="/payment" element={<Payment />} />
            <Route path="/payment/success" element={<PaymentSuccess />} />
            <Route path="/payment/cancel" element={<PaymentCancel />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <MobileBottomNav />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
