import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MeetupCard } from '../components/MeetupCard'
import { Spinner } from '../components/ui/Spinner'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'
import { CalendarPlus, Search, Star } from 'lucide-react'

export default function Home() {
  const { isAdmin } = useAuth()
  const [meetups, setMeetups] = useState([])
  const [counts,  setCounts]  = useState({})
  const [loading, setLoading] = useState(true)
  const [search,  setSearch]  = useState('')

  useEffect(() => { fetchMeetups() }, [])

  async function fetchMeetups() {
    setLoading(true)
    const { data } = await supabase
      .from('meetups')
      .select('*, profiles(full_name, profile_picture)')
      .order('meetup_date', { ascending: true })

    if (data?.length) {
      const ids = data.map(m => m.id)
      const { data: rd } = await supabase
        .from('registrations').select('meetup_id')
        .in('meetup_id', ids).neq('status', 'cancelled')
      const cm = {}
      rd?.forEach(r => { cm[r.meetup_id] = (cm[r.meetup_id] || 0) + 1 })
      setCounts(cm)
    }
    setMeetups(data || [])
    setLoading(false)
  }

  const filtered = meetups.filter(m =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    m.venue_name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      {/* Hero */}
      <div style={{ position: 'relative', overflow: 'hidden', padding: '5rem 1.5rem 3.5rem', textAlign: 'center' }}>
        <div className="dot-grid" style={{ position: 'absolute', inset: 0, opacity: 0.4, pointerEvents: 'none' }} />
        <div style={{
          position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
          width: '700px', height: '300px', pointerEvents: 'none',
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.15) 0%, transparent 70%)',
        }} />

        <div className="page-wrap" style={{ position: 'relative' }}>
          <div className="animate-fade-in-up" style={{ marginBottom: '1.25rem' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.3rem 0.875rem', borderRadius: '999px',
              background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
              fontSize: '0.72rem', fontWeight: 700, color: '#a5b4fc', letterSpacing: '0.04em',
            }}>
              <Star size={10} fill="#fbbf24" color="#fbbf24" /> Professional Networking Platform
            </span>
          </div>

          <h1 className="animate-fade-in-up" style={{
            fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 900, color: 'white',
            marginBottom: '1.25rem', animationDelay: '60ms', animationFillMode: 'both', opacity: 0,
          }}>
            Discover{' '}
            <span style={{ background: 'linear-gradient(135deg,#818cf8,#c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Meetups
            </span>
          </h1>

          <p className="animate-fade-in-up" style={{
            fontSize: '1.1rem', color: '#64748b', marginBottom: '2.25rem', maxWidth: '500px', margin: '0 auto 2.25rem',
            animationDelay: '120ms', animationFillMode: 'both', opacity: 0, lineHeight: 1.65,
          }}>
            Connect with like-minded professionals. Attend events, share knowledge, and grow your network.
          </p>

          <div className="animate-fade-in-up" style={{
            display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center',
            marginBottom: '3rem', animationDelay: '180ms', animationFillMode: 'both', opacity: 0,
          }}>
            {isAdmin
              ? <Link to="/meetups/create" className="btn-primary" style={{ padding: '0.8rem 1.75rem', fontSize: '0.9375rem' }}><CalendarPlus size={17} /> Create Meetup</Link>
              : <a href="#meetups" className="btn-primary" style={{ padding: '0.8rem 1.75rem', fontSize: '0.9375rem' }}>Browse Events</a>
            }
            <Link to="/signup" className="btn-secondary" style={{ padding: '0.8rem 1.75rem', fontSize: '0.9375rem' }}>Join Free</Link>
          </div>
        </div>
      </div>

      {/* Meetups */}
      <div id="meetups" className="page-wrap" style={{ paddingBottom: '5rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'white', marginBottom: '0.25rem' }}>Upcoming Meetups</h2>
            <p style={{ fontSize: '0.8rem', color: '#475569' }}>
              {loading ? 'Loading...' : `${filtered.length} event${filtered.length !== 1 ? 's' : ''} available`}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#334155', pointerEvents: 'none' }} />
              <input type="text" placeholder="Search events or venue..." value={search}
                onChange={e => setSearch(e.target.value)}
                className="input-field" style={{ paddingLeft: '2.2rem', width: '220px', paddingTop: '0.55rem', paddingBottom: '0.55rem' }} />
            </div>
            {isAdmin && <Link to="/meetups/create" className="btn-primary"><CalendarPlus size={14} /> New Meetup</Link>}
          </div>
        </div>

        <hr className="divider" style={{ marginBottom: '1.75rem' }} />

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem 0' }}><Spinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '5rem 1rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📅</div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#e2e8f0', marginBottom: '0.5rem' }}>
              {search ? `No results for "${search}"` : 'No meetups yet'}
            </h3>
            <p style={{ color: '#475569', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {isAdmin ? 'Create your first meetup to get started.' : 'Check back soon for upcoming meetups.'}
            </p>
            {isAdmin && !search && <Link to="/meetups/create" className="btn-primary"><CalendarPlus size={15} /> Create First Meetup</Link>}
          </div>
        ) : (
          <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
            {filtered.map((meetup, i) => (
              <MeetupCard key={meetup.id} meetup={meetup} registrationCount={counts[meetup.id] || 0} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
