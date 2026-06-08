import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Avatar } from './ui/Avatar'
import { LogOut, User, LayoutDashboard, PlusCircle, Menu, X, Star, ChevronDown, MessageSquare } from 'lucide-react'
import toast from 'react-hot-toast'

export function Navbar() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)
  const [unread,   setUnread]   = useState(0)

  // Poll unread messages count
  useEffect(() => {
    if (!user) return
    async function fetchUnread() {
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('read', false)
      setUnread(count || 0)
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [user])

  async function handleSignOut() {
    try { await signOut(); navigate('/'); toast.success('Signed out') }
    catch { toast.error('Sign out failed') }
  }

  const navLinks = [
    { to: '/', label: 'Meetups' },
    ...(isAdmin ? [
      { to: '/meetups/create', label: 'Create', icon: PlusCircle },
      { to: '/dashboard',      label: 'Dashboard', icon: LayoutDashboard },
    ] : []),
  ]

  const isActive = (to) => location.pathname === to

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 40,
      background: 'rgba(8,11,24,0.88)', backdropFilter: 'blur(24px)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
    }}>
      <div className="page-wrap" style={{ height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', textDecoration: 'none' }}>
          <div className="animate-pulse-glow" style={{
            width: '32px', height: '32px', borderRadius: '10px',
            background: 'linear-gradient(135deg,#4f46e5,#7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Star size={14} color="white" fill="white" />
          </div>
          <span style={{ fontSize: '1.15rem', fontWeight: 900, background: 'linear-gradient(135deg,#818cf8,#c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Gatherly
          </span>
        </Link>

        {/* Desktop nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} className="nav-desktop">
          {navLinks.map((link) => (
            <Link key={link.to} to={link.to} style={{
              display: 'flex', alignItems: 'center', gap: '0.375rem',
              padding: '0.5rem 0.875rem', borderRadius: '10px',
              fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', transition: 'all 0.15s',
              color: isActive(link.to) ? '#a5b4fc' : '#64748b',
              background: isActive(link.to) ? 'rgba(99,102,241,0.12)' : 'transparent',
            }}>
              {link.icon && <link.icon size={13} />}
              {link.label}
            </Link>
          ))}
          {/* Messages link — only for logged in users */}
          {user && (
            <Link to="/messages" style={{
              display: 'flex', alignItems: 'center', gap: '0.375rem',
              padding: '0.5rem 0.875rem', borderRadius: '10px', position: 'relative',
              fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', transition: 'all 0.15s',
              color: isActive('/messages') ? '#a5b4fc' : '#64748b',
              background: isActive('/messages') ? 'rgba(99,102,241,0.12)' : 'transparent',
            }}>
              <MessageSquare size={13} />
              Messages
              {unread > 0 && (
                <span style={{
                  position: 'absolute', top: '4px', right: '4px',
                  minWidth: '16px', height: '16px', borderRadius: '999px',
                  background: '#6366f1', color: 'white',
                  fontSize: '0.6rem', fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px',
                }}>{unread}</span>
              )}
            </Link>
          )}
        </div>

        {/* Right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {user ? (
            <div style={{ position: 'relative' }}>
              <button onClick={() => setDropOpen(o => !o)} style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.375rem 0.75rem', borderRadius: '14px', cursor: 'pointer',
                background: dropOpen ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.04)',
                border: '1px solid', borderColor: dropOpen ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)',
                transition: 'all 0.15s',
              }}>
                <Avatar src={profile?.profile_picture} name={profile?.full_name || user.email} size="xs" />
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0' }} className="nav-desktop">
                  {profile?.full_name?.split(' ')[0] || 'Account'}
                </span>
                <ChevronDown size={12} style={{ color: '#64748b', transform: dropOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} className="nav-desktop" />
              </button>

              {dropOpen && (
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setDropOpen(false)} />
                  <div className="animate-fade-in" style={{
                    position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: '210px', zIndex: 20,
                    background: 'rgba(10,12,22,0.98)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px', boxShadow: '0 20px 48px rgba(0,0,0,0.7)', overflow: 'hidden',
                  }}>
                    <div style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                      <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f1f5f9' }}>{profile?.full_name}</p>
                      <p style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</p>
                      {isAdmin && <span className="badge badge-warning" style={{ marginTop: '6px' }}>Admin</span>}
                    </div>
                    <div style={{ padding: '0.5rem' }}>
                      <DropItem icon={User} label="My Profile" onClick={() => { navigate('/profile'); setDropOpen(false) }} />
                      {isAdmin && <DropItem icon={LayoutDashboard} label="Dashboard" onClick={() => { navigate('/dashboard'); setDropOpen(false) }} />}
                      <div style={{ margin: '0.375rem 0', borderTop: '1px solid rgba(255,255,255,0.07)' }} />
                      <DropItem icon={LogOut} label="Sign Out" onClick={handleSignOut} danger />
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} className="nav-desktop">
              <Link to="/login"  className="btn-ghost" style={{ fontSize: '0.875rem' }}>Sign In</Link>
              <Link to="/signup" className="btn-primary" style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}>Get Started</Link>
            </div>
          )}

          <button onClick={() => setMenuOpen(o => !o)} style={{
            width: '36px', height: '36px', borderRadius: '10px', border: 'none',
            background: 'rgba(255,255,255,0.07)', color: '#94a3b8', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }} className="nav-mobile">
            {menuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="animate-fade-in" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '0.75rem 1.5rem 1rem', background: 'rgba(8,11,24,0.98)' }}>
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)} style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 0',
              fontSize: '0.9rem', fontWeight: 600, textDecoration: 'none',
              color: isActive(link.to) ? '#a5b4fc' : '#94a3b8',
              borderBottom: '1px solid rgba(255,255,255,0.05)',
            }}>
              {link.icon && <link.icon size={14} />} {link.label}
            </Link>
          ))}
          {!user && (
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
              <Link to="/login"  onClick={() => setMenuOpen(false)} className="btn-secondary" style={{ flex: 1 }}>Sign In</Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-primary"   style={{ flex: 1 }}>Sign Up</Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        @media(max-width:768px){ .nav-desktop{display:none!important} }
        @media(min-width:769px){ .nav-mobile{display:none!important} }
      `}</style>
    </nav>
  )
}

function DropItem({ icon: Icon, label, onClick, danger }) {
  return (
    <button onClick={onClick} style={{
      width: '100%', display: 'flex', alignItems: 'center', gap: '0.625rem',
      padding: '0.6rem 0.75rem', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 600,
      cursor: 'pointer', border: 'none', background: 'transparent', textAlign: 'left',
      color: danger ? '#f87171' : '#cbd5e1', transition: 'background 0.15s',
    }}
    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      <Icon size={14} /> {label}
    </button>
  )
}
