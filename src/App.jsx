import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MemberProfile from './pages/MemberProfile'
import Messages from './pages/Messages'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './contexts/AuthContext'
import { Navbar } from './components/Navbar'
import { ProtectedRoute, AdminRoute, GuestRoute } from './components/ProtectedRoute'
import { Star } from 'lucide-react'

import Home          from './pages/Home'
import Login         from './pages/Login'
import Signup        from './pages/Signup'
import MeetupDetails from './pages/MeetupDetails'
import CreateMeetup  from './pages/CreateMeetup'
import Dashboard     from './pages/Dashboard'
import Profile       from './pages/Profile'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/"                element={<Home />} />
              <Route path="/meetups/:id"     element={<MeetupDetails />} />
              <Route path="/members/:id"     element={<MemberProfile />} />
              <Route path="/messages"         element={<ProtectedRoute><Messages /></ProtectedRoute>} />
              <Route path="/login"  element={<GuestRoute><Login /></GuestRoute>} />
              <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />
              <Route path="/profile"         element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/meetups/create"  element={<AdminRoute><CreateMeetup /></AdminRoute>} />
              <Route path="/dashboard"       element={<AdminRoute><Dashboard /></AdminRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>

        <Toaster position="top-right" toastOptions={{
          style: {
            background: '#0d0f1f', color: '#e2e8f0',
            border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px',
            fontSize: '14px', fontFamily: 'Inter, sans-serif',
          },
          success: { iconTheme: { primary: '#34d399', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#f87171', secondary: '#fff' } },
        }} />
      </AuthProvider>
    </BrowserRouter>
  )
}

function Footer() {
  return (
    <footer style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(8,11,24,0.8)' }}>
      <div className="page-wrap" style={{ padding: '1.75rem 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{ width: '24px', height: '24px', borderRadius: '8px', background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Star size={12} color="white" fill="white" />
          </div>
          <span style={{ fontWeight: 900, fontSize: '1rem', background: 'linear-gradient(135deg,#818cf8,#c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Gatherly</span>
          <span style={{ color: '#334155', fontSize: '0.875rem' }}>· Connect &amp; grow together</span>
        </div>
        <p style={{ fontSize: '0.75rem', color: '#334155' }}>© {new Date().getFullYear()} Gatherly. Built for professional communities.</p>
      </div>
    </footer>
  )
}

function NotFound() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', textAlign: 'center', padding: '2rem' }}>
      <div style={{ fontSize: '5rem', fontWeight: 900, background: 'linear-gradient(135deg,#818cf8,#c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>404</div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white', margin: '1rem 0 0.5rem' }}>Page not found</h2>
      <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>The page you're looking for doesn't exist.</p>
      <a href="/" className="btn-primary">Go Home</a>
    </div>
  )
}
