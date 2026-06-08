import { Link } from 'react-router-dom'
import { Calendar, MapPin, Users, Clock, ChevronRight } from 'lucide-react'
import { formatDate, formatTime, seatsRemaining, isDeadlinePassed } from '../lib/utils'

const PLACEHOLDERS = [
  { emoji: '⚡', from: '#1e1b4b', via: '#312e81', color: '#818cf8' },
  { emoji: '🌱', from: '#064e3b', via: '#065f46', color: '#34d399' },
  { emoji: '🚀', from: '#1e3a5f', via: '#1e3a8a', color: '#60a5fa' },
  { emoji: '✨', from: '#4a1d96', via: '#5b21b6', color: '#c084fc' },
  { emoji: '🔥', from: '#7c2d12', via: '#9a3412', color: '#fb923c' },
  { emoji: '💡', from: '#134e4a', via: '#0f766e', color: '#2dd4bf' },
]

export function MeetupCard({ meetup, registrationCount = 0, index = 0 }) {
  const seats          = seatsRemaining(meetup.capacity_limit, registrationCount)
  const deadlinePassed = isDeadlinePassed(meetup.registration_deadline)
  const isFull         = meetup.capacity_limit && seats <= 0
  const closed         = deadlinePassed || isFull
  const pct = meetup.capacity_limit
    ? Math.min(100, Math.round((registrationCount / meetup.capacity_limit) * 100))
    : 0
  const p = PLACEHOLDERS[index % PLACEHOLDERS.length]

  return (
    <Link to={`/meetups/${meetup.id}`}
      className="glass-card animate-fade-in-up"
      style={{ display: 'block', overflow: 'hidden', textDecoration: 'none', opacity: 0, animationDelay: `${index * 70}ms`, animationFillMode: 'both' }}>

      {/* Banner */}
      <div style={{ height: '180px', position: 'relative', overflow: 'hidden' }}>
        {meetup.banner_url ? (
          <img src={meetup.banner_url} alt={meetup.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{
            width: '100%', height: '100%', position: 'relative', overflow: 'hidden',
            background: `linear-gradient(135deg, ${p.from}, ${p.via})`,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
          }}>
            <div style={{ position: 'absolute', top: '-16px', right: '-16px', width: '72px', height: '72px', borderRadius: '50%', background: `${p.color}20` }} />
            <div style={{ fontSize: '2.25rem' }}>{p.emoji}</div>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: p.color, textAlign: 'center', padding: '0 1rem' }}>
              {meetup.title.slice(0, 28)}{meetup.title.length > 28 ? '…' : ''}
            </div>
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 60%)' }} />

        {/* Date chip */}
        <div style={{
          position: 'absolute', bottom: '10px', left: '10px',
          display: 'flex', alignItems: 'center', gap: '5px',
          background: 'rgba(79,70,229,0.8)', backdropFilter: 'blur(8px)',
          padding: '4px 10px', borderRadius: '8px',
          fontSize: '0.68rem', fontWeight: 800, color: 'white',
          border: '1px solid rgba(99,102,241,0.5)',
        }}>
          <Calendar size={10} /> {formatDate(meetup.meetup_date)}
        </div>

        {/* Status badges */}
        {closed && (
          <div style={{
            position: 'absolute', top: '10px', right: '10px',
            background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
            padding: '3px 8px', borderRadius: '6px',
            fontSize: '0.65rem', fontWeight: 800, color: '#fca5a5',
          }}>
            {deadlinePassed ? 'CLOSED' : 'FULL'}
          </div>
        )}
        {!closed && meetup.capacity_limit && seats <= 5 && (
          <div style={{
            position: 'absolute', top: '10px', right: '10px',
            background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)',
            padding: '3px 8px', borderRadius: '6px',
            fontSize: '0.65rem', fontWeight: 800, color: '#fcd34d',
          }}>
            {seats} LEFT
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: '1rem' }}>
        <h3 style={{
          fontSize: '0.95rem', fontWeight: 800, color: '#f1f5f9', marginBottom: '0.75rem', lineHeight: 1.35,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {meetup.title}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '0.875rem' }}>
          <MetaRow icon={Clock}  text={`${formatTime(meetup.start_time)} – ${formatTime(meetup.end_time)}`} />
          <MetaRow icon={MapPin} text={meetup.venue_name} />
          {meetup.capacity_limit && <MetaRow icon={Users} text={`${registrationCount} / ${meetup.capacity_limit} registered`} />}
        </div>

        {/* Progress */}
        {meetup.capacity_limit && (
          <div style={{ height: '3px', background: 'rgba(255,255,255,0.07)', borderRadius: '2px', overflow: 'hidden', marginBottom: '0.875rem' }}>
            <div style={{
              height: '100%', borderRadius: '2px', transition: 'width 0.6s ease',
              width: `${pct}%`,
              background: isFull ? '#ef4444' : pct > 80 ? '#f97316' : 'linear-gradient(90deg,#4f46e5,#14b8a6)',
            }} />
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '20px', height: '20px', borderRadius: '50%',
              background: 'linear-gradient(135deg,#4f46e5,#7c3aed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.6rem', fontWeight: 900, color: 'white',
            }}>
              {(meetup.profiles?.full_name || 'O')[0]}
            </div>
            <span style={{ fontSize: '0.75rem', color: '#475569' }}>{meetup.profiles?.full_name || 'Organizer'}</span>
          </div>
          <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '0.75rem', fontWeight: 700, color: '#818cf8' }}>
            View <ChevronRight size={12} />
          </span>
        </div>
      </div>
    </Link>
  )
}

function MetaRow({ icon: Icon, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.775rem', color: '#64748b' }}>
      <Icon size={10} style={{ color: '#818cf8', opacity: 0.7, flexShrink: 0 }} />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{text}</span>
    </div>
  )
}
