import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { RegisterModal } from '../components/RegisterModal'
import { Avatar } from '../components/ui/Avatar'
import { Spinner, PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import {
  Calendar, Clock, MapPin, Users, User, ExternalLink,
  CheckCircle2, UserCheck, AlertCircle, ChevronRight,
  UserX, Briefcase, Building2, Heart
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
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
                    Live Check-Ins ({attendance.length})
                  </span>
                }
                active={activeTab === 'checked-in'}
                onClick={() => setActiveTab('checked-in')}
              />
            </div>

            {activeTab === 'registered' ? (
              registrations.length === 0 ? (
                <EmptyState icon={Users} title="No registrations yet" description="Be the first to register for this meetup." />
              ) : (
                <div className="space-y-3 stagger">
                  {registrations.map((reg, i) => (
                    <AttendeeRow key={reg.id} person={reg.profiles} index={i} extra={
                      <span className={`badge text-xs ${reg.status === 'checked_in' ? 'badge-success' : 'badge-primary'}`}>
                        {reg.status === 'checked_in' ? 'Checked In' : 'Registered'}
                      </span>
                    } />
                  ))}
                </div>
              )
            ) : (
              attendance.length === 0 ? (
                <EmptyState icon={UserCheck} title="No check-ins yet" description="Check-ins will appear here in real-time." />
              ) : (
                <div className="space-y-3 stagger">
                  {attendance.map((att, i) => (
                    <AttendeeRow key={att.id} person={att.profiles} index={i} extra={
                      <span className="badge badge-success text-xs flex items-center gap-1">
                        <CheckCircle2 size={10} /> Present
                      </span>
                    } />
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

function AttendeeRow({ person, extra, index }) {
  if (!person) return null
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/4 transition-all animate-fade-in-up"
      style={{ animationDelay: `${index * 40}ms`, animationFillMode: 'both', opacity: 0 }}
    >
      <Avatar src={person.profile_picture} name={person.full_name} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-200 truncate">{person.full_name}</p>
        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
          {person.profession && (
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Briefcase size={10} /> {person.profession}
            </span>
          )}
          {person.company && (
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Building2 size={10} /> {person.company}
            </span>
          )}
          {person.looking_for && (
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Heart size={10} /> {person.looking_for}
            </span>
          )}
        </div>
      </div>
      {extra}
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
