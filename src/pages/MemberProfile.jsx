import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Avatar } from '../components/ui/Avatar'
import { PageLoader } from '../components/ui/Spinner'
import { MessageModal } from '../components/MessageModal'
import {
  Briefcase, Building2, Heart, MessageSquare,
  UserPlus, UserCheck, ArrowLeft, Calendar, Mail
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function MemberProfile() {
  const { id }        = useParams()
  const { user }      = useAuth()
  const [member,      setMember]      = useState(null)
  const [meetups,     setMeetups]     = useState([])
  const [connStatus,  setConnStatus]  = useState(null) // null | 'pending' | 'accepted'
  const [connecting,  setConnecting]  = useState(false)
  const [showMsg,     setShowMsg]     = useState(false)
  const [loading,     setLoading]     = useState(true)

  const fetchAll = useCallback(async () => {
    const [profRes, regRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).single(),
      supabase
        .from('registrations')
        .select('meetups(id, title, meetup_date, venue_name)')
        .eq('user_id', id)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: false })
        .limit(6),
    ])
    if (profRes.data) setMember(profRes.data)
    setMeetups(regRes.data?.map(r => r.meetups).filter(Boolean) || [])

    // Check connection status
    if (user && user.id !== id) {
      const { data: conn } = await supabase
        .from('connections')
        .select('status')
        .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .or(`requester_id.eq.${id},receiver_id.eq.${id}`)
        .maybeSingle()
      setConnStatus(conn?.status || null)
    }
    setLoading(false)
  }, [id, user])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function handleConnect() {
    if (!user) { toast.error('Sign in to connect'); return }
    setConnecting(true)
    try {
      const { error } = await supabase.from('connections').insert({
        requester_id: user.id,
        receiver_id: id,
        status: 'pending',
      })
      if (error) throw error
      setConnStatus('pending')
      toast.success('Connection request sent!')
    } catch (err) {
      toast.error(err.message || 'Could not send request')
    } finally { setConnecting(false) }
  }

  if (loading) return <PageLoader />
  if (!member)  return (
    <div style={{ textAlign: 'center', padding: '5rem 1rem' }}>
      <p style={{ color: '#64748b' }}>Member not found.</p>
      <Link to="/" className="btn-primary" style={{ marginTop: '1rem', display: 'inline-flex' }}>Go Home</Link>
    </div>
  )

  const isSelf = user?.id === id
  const canInteract = user && !isSelf

  const ConnectBtn = () => {
    if (!canInteract) return null
    if (connStatus === 'accepted') return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', borderRadius: '12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
        <UserCheck size={16} style={{ color: '#34d399' }} />
        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#34d399' }}>Connected</span>
      </div>
    )
    if (connStatus === 'pending') return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', borderRadius: '12px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
        <UserPlus size={16} style={{ color: '#fbbf24' }} />
        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#fbbf24' }}>Request Sent</span>
      </div>
    )
    return (
      <button onClick={handleConnect} disabled={connecting} className="btn-primary" style={{ padding: '0.6rem 1.25rem' }}>
        <UserPlus size={16} /> {connecting ? 'Sending...' : 'Connect'}
      </button>
    )
  }

  return (
    <div className="page-wrap" style={{ paddingTop: '2.5rem', paddingBottom: '5rem' }}>
      {/* Back */}
      <Link to={-1} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#64748b', textDecoration: 'none', marginBottom: '1.5rem', transition: 'color 0.15s' }}
        onMouseEnter={e => e.currentTarget.style.color = '#a5b4fc'}
        onMouseLeave={e => e.currentTarget.style.color = '#64748b'}>
        <ArrowLeft size={15} /> Back
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', maxWidth: '680px' }}>

        {/* Profile card */}
        <div className="glass-card animate-fade-in-up" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '1.5rem' }}>
            <Avatar src={member.profile_picture} name={member.full_name} size="xl" />

            <div style={{ flex: 1, minWidth: '200px' }}>
              <h1 style={{ fontSize: '1.625rem', fontWeight: 900, color: 'white', marginBottom: '0.375rem' }}>
                {member.full_name}
              </h1>

              {/* Meta */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.875rem', marginBottom: '1rem' }}>
                {member.profession && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', color: '#94a3b8' }}>
                    <Briefcase size={13} style={{ color: '#818cf8' }} /> {member.profession}
                  </span>
                )}
                {member.company && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', color: '#94a3b8' }}>
                    <Building2 size={13} style={{ color: '#818cf8' }} /> {member.company}
                  </span>
                )}
              </div>

              {/* Looking for */}
              {member.looking_for && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.5rem 0.875rem', borderRadius: '10px',
                  background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)',
                  marginBottom: '1.25rem', width: 'fit-content',
                }}>
                  <Heart size={12} style={{ color: '#c084fc' }} />
                  <span style={{ fontSize: '0.8rem', color: '#a5b4fc', fontWeight: 600 }}>
                    Looking for: {member.looking_for}
                  </span>
                </div>
              )}

              {/* Actions */}
              {canInteract && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                  <ConnectBtn />
                  <button onClick={() => setShowMsg(true)} className="btn-secondary" style={{ padding: '0.6rem 1.25rem' }}>
                    <MessageSquare size={15} /> Message
                  </button>
                </div>
              )}
              {isSelf && (
                <Link to="/profile" className="btn-secondary" style={{ display: 'inline-flex', padding: '0.6rem 1.25rem' }}>
                  Edit My Profile
                </Link>
              )}
            </div>
          </div>

          {/* Bio */}
          {member.bio && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <p style={{ fontSize: '0.875rem', color: '#94a3b8', lineHeight: 1.7 }}>{member.bio}</p>
            </div>
          )}
        </div>

        {/* Meetup history */}
        {meetups.length > 0 && (
          <div className="glass-card animate-fade-in-up" style={{ padding: '1.5rem', animationDelay: '80ms' }}>
            <h2 className="section-title" style={{ marginBottom: '1.125rem' }}>
              <Calendar size={16} style={{ color: '#818cf8' }} />
              Meetups Attended
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {meetups.map(m => (
                <Link key={m.id} to={`/meetups/${m.id}`} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.75rem 1rem', borderRadius: '12px', textDecoration: 'none',
                  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.08)'; e.currentTarget.style.borderColor = 'rgba(99,102,241,0.25)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)' }}>
                  <div>
                    <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#e2e8f0' }}>{m.title}</p>
                    <p style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px' }}>{m.venue_name}</p>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#475569', whiteSpace: 'nowrap', marginLeft: '1rem' }}>
                    {new Date(m.meetup_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <MessageModal isOpen={showMsg} onClose={() => setShowMsg(false)} recipient={member} />
    </div>
  )
}
