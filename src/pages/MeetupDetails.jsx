import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { RegisterModal } from '../components/RegisterModal'
import { MessageModal } from '../components/MessageModal'
import { Avatar } from '../components/ui/Avatar'
import { Spinner, PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import {
  Calendar, Clock, MapPin, Users, User, ExternalLink,
  CheckCircle2, UserCheck, AlertCircle, ChevronRight,
  UserX, Briefcase, Building2, Heart, MessageSquare, UserPlus
} from 'lucide-react'
import {
  formatDate, formatTime, isDeadlinePassed, seatsRemaining
} from '../lib/utils'
import toast from 'react-hot-toast'

export default function MeetupDetails() {
  const { id }        = useParams()
  const { user, isAdmin } = useAuth()
  const navigate      = useNavigate()

  const [meetup,       setMeetup]       = useState(null)
  const [registrations, setRegistrations] = useState([])
  const [attendance,   setAttendance]   = useState([])
  const [myReg,        setMyReg]        = useState(null)
  const [loading,      setLoading]      = useState(true)
  const [checkingIn,   setCheckingIn]   = useState(false)
  const [showRegModal, setShowRegModal] = useState(false)
  const [showMsg,      setShowMsg]      = useState(false)
  const [msgRecipient, setMsgRecipient] = useState(null)
  const [activeTab,    setActiveTab]    = useState('registered') // 'registered' | 'checked-in'

  const fetchData = useCallback(async () => {
    const [meetupRes, regRes, attRes] = await Promise.all([
      supabase
        .from('meetups')
        .select('*, profiles(id, full_name, email, profile_picture, profession, company)')
        .eq('id', id)
        .single(),
      supabase
        .from('registrations')
        .select('*, profiles(id, full_name, profile_picture, profession, company, looking_for)')
        .eq('meetup_id', id)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: true }),
      supabase
        .from('attendance')
        .select('*, profiles(id, full_name, profile_picture, profession, company)')
        .eq('meetup_id', id)
        .order('check_in_time', { ascending: true }),
    ])

    if (meetupRes.error) { navigate('/'); return }
    setMeetup(meetupRes.data)
    setRegistrations(regRes.data || [])
    setAttendance(attRes.data || [])

    if (user) {
      const mine = regRes.data?.find((r) => r.user_id === user.id) || null
      setMyReg(mine)
    }
    setLoading(false)
  }, [id, user, navigate])

  useEffect(() => { fetchData() }, [fetchData])

  async function handleCheckIn() {
    if (!myReg) return
    setCheckingIn(true)
    try {
      // Check if already checked in
      const alreadyIn = attendance.find((a) => a.user_id === user.id)
      if (alreadyIn) { toast('You are already checked in!'); return }

      const { error: attErr } = await supabase.from('attendance').insert({
        meetup_id: id,
        user_id: user.id,
        check_in_time: new Date().toISOString(),
      })
      if (attErr) throw attErr

      const { error: regErr } = await supabase
        .from('registrations')
        .update({ status: 'checked_in' })
        .eq('id', myReg.id)
      if (regErr) throw regErr

      toast.success('✅ Checked in successfully!')
      fetchData()
    } catch (err) {
      toast.error(err.message || 'Check-in failed')
    } finally {
      setCheckingIn(false)
    }
  }

  if (loading) return <PageLoader />
  if (!meetup) return null

  const deadlinePassed = isDeadlinePassed(meetup.registration_deadline)
  const seats          = seatsRemaining(meetup.capacity_limit, registrations.length)
  const isFull         = meetup.capacity_limit && seats <= 0
  const canRegister    = user && !myReg && !deadlinePassed && !isFull
  const isCheckedIn    = myReg?.status === 'checked_in'
  const hasAttended    = !!attendance.find((a) => a.user_id === user?.id)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">

          {/* Banner */}
          <div className="glass-card overflow-hidden p-0 animate-fade-in-up">
            <div className="relative h-64 sm:h-80 bg-gradient-to-br from-indigo-900/50 to-purple-900/50">
              {meetup.banner_url ? (
                <img src={meetup.banner_url} alt={meetup.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #1e1b4b, #312e81, #1e1b4b)' }}>
                  <div className="text-center"><div className="text-7xl mb-3">✨</div></div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">{meetup.title}</h1>
              </div>
            </div>

            {/* Meta */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MetaItem icon={Calendar} label="Date" value={formatDate(meetup.meetup_date)} />
              <MetaItem icon={Clock} label="Time" value={`${formatTime(meetup.start_time)} – ${formatTime(meetup.end_time)}`} />
              <MetaItem
                icon={MapPin}
                label="Venue"
                value={meetup.venue_name}
                link={meetup.google_maps_link}
              />
              <MetaItem
                icon={Users}
                label="Capacity"
                value={
                  meetup.capacity_limit
                    ? `${registrations.length} / ${meetup.capacity_limit} registered`
                    : `${registrations.length} registered`
                }
              />
            </div>
          </div>

          {/* Description */}
          <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '60ms' }}>
            <h2 className="section-title mb-4">About this Meetup</h2>
            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{meetup.description}</p>
          </div>

          {/* Tabs: Registered / Checked-In */}
          <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '120ms' }}>
            <div className="flex items-center gap-2 mb-6">
              <TabBtn label={`Registered Members (${registrations.length})`} active={activeTab === 'registered'} onClick={() => setActiveTab('registered')} />
              <TabBtn
                label={
                  <span style={{ display:'flex', alignItems:'center', gap:'0.375rem' }}>
                    <span style={{ width:'7px', height:'7px', borderRadius:'50%', background:'#34d399', display:'inline-block', animation:'pulse 1.5s ease-in-out infinite' }} />
                    Live Check-Ins ({attendance.length})
                  </span>
                }
                active={activeTab === 'checked-in'}
                onClick={() => setActiveTab('checked-in')}
              />
            </div>

            {/* Live count banner */}
            {activeTab === 'checked-in' && attendance.length > 0 && (
              <div style={{
                display:'flex', alignItems:'center', gap:'0.75rem',
                padding:'0.75rem 1rem', borderRadius:'12px', marginBottom:'1.25rem',
                background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.2)',
              }}>
                <div style={{ width:'8px', height:'8px', borderRadius:'50%', background:'#34d399', flexShrink:0, animation:'pulse 1.5s ease-in-out infinite' }} />
                <p style={{ fontSize:'0.875rem', fontWeight:700, color:'#34d399' }}>
                  {attendance.length} {attendance.length === 1 ? 'person' : 'people'} currently checked in
                </p>
              </div>
            )}

            {activeTab === 'registered' ? (
              registrations.length === 0 ? (
                <EmptyState icon={Users} title="No registrations yet" description="Be the first to register for this meetup." />
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                  {registrations.map((reg, i) => (
                    <AttendeeRow
                      key={reg.id} person={reg.profiles} index={i}
                      currentUserId={user?.id}
                      onMessage={(p) => { setMsgRecipient(p); setShowMsg(true) }}
                      badge={<span className={`badge text-xs ${reg.status === 'checked_in' ? 'badge-success' : 'badge-primary'}`}>{reg.status === 'checked_in' ? 'Checked In' : 'Registered'}</span>}
                    />
                  ))}
                </div>
              )
            ) : (
              attendance.length === 0 ? (
                <EmptyState icon={UserCheck} title="No check-ins yet" description="Check-ins will appear here in real-time." />
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                  {attendance.map((att, i) => (
                    <AttendeeRow
                      key={att.id} person={att.profiles} index={i}
                      currentUserId={user?.id}
                      onMessage={(p) => { setMsgRecipient(p); setShowMsg(true) }}
                      badge={<span className="badge badge-success text-xs" style={{ display:'flex', alignItems:'center', gap:'4px' }}><CheckCircle2 size={10} /> Present</span>}
                    />
                  ))}
                </div>
              )
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Action card */}
          <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
            <h3 className="font-semibold text-slate-200 mb-5">Your Status</h3>

            {!user ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-400 mb-4">Sign in to register for this meetup.</p>
                <Link to="/login" className="btn-primary w-full">Sign In to Register</Link>
              </div>
            ) : isCheckedIn || hasAttended ? (
              <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <CheckCircle2 size={20} className="text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-emerald-400">Checked In</p>
                  <p className="text-xs text-slate-500">Attendance recorded</p>
                </div>
              </div>
            ) : myReg ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <CheckCircle2 size={20} className="text-indigo-400" />
                  <div>
                    <p className="text-sm font-semibold text-indigo-300">Registered</p>
                    <p className="text-xs text-slate-500">You're on the list!</p>
                  </div>
                </div>
                <button
                  onClick={handleCheckIn}
                  disabled={checkingIn}
                  className="btn-primary w-full"
                  style={{ background: 'linear-gradient(135deg, #059669, #047857)' }}
                >
                  {checkingIn ? <Spinner size="sm" /> : <UserCheck size={16} />}
                  {checkingIn ? 'Checking in...' : 'Check In Now'}
                </button>
              </div>
            ) : deadlinePassed ? (
              <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <AlertCircle size={20} className="text-red-400" />
                <div>
                  <p className="text-sm font-semibold text-red-400">Registration Closed</p>
                  <p className="text-xs text-slate-500">The deadline has passed</p>
                </div>
              </div>
            ) : isFull ? (
              <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <UserX size={20} className="text-red-400" />
                <div>
                  <p className="text-sm font-semibold text-red-400">Event Full</p>
                  <p className="text-xs text-slate-500">No seats remaining</p>
                </div>
              </div>
            ) : (
              <button onClick={() => setShowRegModal(true)} className="btn-primary w-full">
                Register Now <ChevronRight size={16} />
              </button>
            )}

            {/* Seats info */}
            {meetup.capacity_limit && !isCheckedIn && !hasAttended && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                  <span>{registrations.length} registered</span>
                  <span>{isFull ? '0' : seats} seats left</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (registrations.length / meetup.capacity_limit) * 100)}%`,
                      background: isFull ? '#ef4444' : 'linear-gradient(90deg, #4f46e5, #7c3aed)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Organizer */}
          <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '140ms' }}>
            <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <User size={16} className="text-indigo-400" /> Organizer
            </h3>
            <div className="flex items-center gap-3">
              <Avatar
                src={meetup.profiles?.profile_picture}
                name={meetup.profiles?.full_name}
                size="md"
              />
              <div>
                <p className="font-semibold text-slate-100 text-sm">{meetup.profiles?.full_name}</p>
                <p className="text-xs text-slate-500">{meetup.profiles?.email}</p>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <h3 className="font-semibold text-slate-200 mb-4">Event Stats</h3>
            <div className="grid grid-cols-2 gap-3">
              <StatBox label="Registered" value={registrations.length} color="indigo" />
              <StatBox label="Checked In" value={attendance.length} color="emerald" />
              {registrations.length > 0 && (
                <StatBox
                  label="Attendance"
                  value={`${Math.round((attendance.length / registrations.length) * 100)}%`}
                  color="purple"
                  wide
                />
              )}
            </div>
          </div>

          {/* Registration deadline */}
          {meetup.registration_deadline && (
            <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '240ms' }}>
              <p className="text-xs text-slate-400 mb-1">Registration Deadline</p>
              <p className={`text-sm font-semibold ${deadlinePassed ? 'text-red-400' : 'text-slate-200'}`}>
                {formatDate(meetup.registration_deadline)}
              </p>
              {deadlinePassed && <p className="text-xs text-red-500 mt-1">Registration is closed</p>}
            </div>
          )}
        </div>
      </div>

      <RegisterModal
        isOpen={showRegModal}
        onClose={() => setShowRegModal(false)}
        meetup={meetup}
        onSuccess={fetchData}
      />

      <MessageModal
        isOpen={showMsg}
        onClose={() => { setShowMsg(false); setMsgRecipient(null) }}
        recipient={msgRecipient}
      />
    </div>
  )
}

function MetaItem({ icon: Icon, label, value, link }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{ background: 'rgba(99,102,241,0.15)' }}>
        <Icon size={14} className="text-indigo-400" />
      </div>
      <div>
        <p className="text-xs text-slate-500 mb-0.5">{label}</p>
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer"
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
            {value} <ExternalLink size={11} />
          </a>
        ) : (
          <p className="text-sm font-medium text-slate-200">{value}</p>
        )}
      </div>
    </div>
  )
}

function AttendeeRow({ person, badge, index, currentUserId, onMessage }) {
  const [connStatus, setConnStatus] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const { user } = useAuth()

  useEffect(() => {
    async function checkConn() {
      if (!user || !person?.id || user.id === person.id) return
      const { data } = await supabase
        .from('connections')
        .select('status')
        .or(`and(requester_id.eq.${user.id},receiver_id.eq.${person.id}),and(requester_id.eq.${person.id},receiver_id.eq.${user.id})`)
        .maybeSingle()
      setConnStatus(data?.status || null)
    }
    checkConn()
  }, [person?.id, user])

  async function handleConnect(e) {
    e.preventDefault()
    e.stopPropagation()
    if (!user) { toast.error('Sign in to connect'); return }
    setConnecting(true)
    try {
      const { error } = await supabase.from('connections').insert({
        requester_id: user.id, receiver_id: person.id, status: 'pending',
      })
      if (error) throw error
      setConnStatus('pending')
      toast.success('Connection request sent!')
    } catch (err) {
      toast.error(err.message || 'Could not connect')
    } finally { setConnecting(false) }
  }

  if (!person) return null
  const isSelf = currentUserId === person.id

  return (
    <div className="animate-fade-in-up" style={{
      animationDelay: `${index * 40}ms`, animationFillMode: 'both', opacity: 0,
      display: 'flex', alignItems: 'center', gap: '0.75rem',
      padding: '0.75rem', borderRadius: '14px',
      background: 'rgba(255,255,255,0.02)', border: '1px solid transparent',
      transition: 'all 0.2s',
    }}
    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.05)'; e.currentTarget.style.borderColor = 'rgba(99,102,241,0.15)' }}
    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor = 'transparent' }}>

      {/* Avatar → links to profile */}
      <Link to={`/members/${person.id}`} style={{ flexShrink: 0, textDecoration: 'none' }}>
        <Avatar src={person.profile_picture} name={person.full_name} size="sm" />
      </Link>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <Link to={`/members/${person.id}`} style={{ textDecoration: 'none' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {person.full_name}
          </p>
        </Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem' }}>
          {person.profession && (
            <span style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'0.72rem', color:'#64748b' }}>
              <Briefcase size={9} /> {person.profession}
            </span>
          )}
          {person.company && (
            <span style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'0.72rem', color:'#64748b' }}>
              <Building2 size={9} /> {person.company}
            </span>
          )}
          {person.looking_for && (
            <span style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'0.72rem', color:'#818cf8' }}>
              <Heart size={9} /> {person.looking_for}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        {badge}
        {!isSelf && user && (
          <>
            {/* Message btn */}
            <button
              onClick={(e) => { e.preventDefault(); onMessage(person) }}
              title="Send message"
              style={{
                width: '30px', height: '30px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                background: 'rgba(99,102,241,0.12)', color: '#818cf8',
                display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.25)'; e.currentTarget.style.color = '#a5b4fc' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.12)'; e.currentTarget.style.color = '#818cf8' }}>
              <MessageSquare size={13} />
            </button>

            {/* Connect btn */}
            {connStatus === 'accepted' ? (
              <div title="Connected" style={{ width:'30px', height:'30px', borderRadius:'8px', background:'rgba(16,185,129,0.12)', color:'#34d399', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <UserCheck size={13} />
              </div>
            ) : connStatus === 'pending' ? (
              <div title="Request sent" style={{ width:'30px', height:'30px', borderRadius:'8px', background:'rgba(245,158,11,0.12)', color:'#fbbf24', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <UserPlus size={13} />
              </div>
            ) : (
              <button
                onClick={handleConnect} disabled={connecting}
                title="Send connection request"
                style={{
                  width: '30px', height: '30px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                  background: 'rgba(255,255,255,0.06)', color: '#94a3b8',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.15)'; e.currentTarget.style.color = '#a5b4fc' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#94a3b8' }}>
                {connecting ? <Spinner size="sm" /> : <UserPlus size={13} />}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function TabBtn({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2.5 px-4 text-sm font-medium rounded-xl transition-all duration-200 ${
        active
          ? 'text-indigo-300'
          : 'text-slate-500 hover:text-slate-300'
      }`}
      style={active ? { background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' } : {}}
    >
      {label}
    </button>
  )
}

function StatBox({ label, value, color, wide }) {
  const colors = {
    indigo: 'text-indigo-400',
    emerald: 'text-emerald-400',
    purple: 'text-purple-400',
  }
  return (
    <div
      className={`p-3 rounded-xl ${wide ? 'col-span-2' : ''}`}
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      <p className={`text-xl font-bold ${colors[color]}`}>{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
    </div>
  )
}
