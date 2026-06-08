import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Avatar } from '../components/ui/Avatar'
import { Spinner } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { downloadCSV, formatDate, formatDateTime } from '../lib/utils'
import {
  Users, UserCheck, TrendingUp, Star, Download,
  CalendarDays, BarChart3, FileSpreadsheet
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function Dashboard() {
  const { user } = useAuth()
  const [meetups,       setMeetups]       = useState([])
  const [selectedId,    setSelectedId]    = useState('')
  const [stats,         setStats]         = useState(null)
  const [topMembers,    setTopMembers]    = useState([])
  const [registrations, setRegistrations] = useState([])
  const [attendance,    setAttendance]    = useState([])
  const [loading,       setLoading]       = useState(true)
  const [exporting,     setExporting]     = useState(false)

  // Load admin's meetups
  useEffect(() => {
    async function fetchMeetups() {
      const { data } = await supabase
        .from('meetups')
        .select('id, title, meetup_date')
        .eq('organizer_id', user.id)
        .order('meetup_date', { ascending: false })
      setMeetups(data || [])
      if (data?.length) setSelectedId(data[0].id)
      else setLoading(false)
    }
    fetchMeetups()
  }, [user.id])

  const fetchMeetupStats = useCallback(async () => {
    if (!selectedId) return
    setLoading(true)

    const [regRes, attRes] = await Promise.all([
      supabase
        .from('registrations')
        .select('*, profiles(id, full_name, profile_picture, profession, company, email)')
        .eq('meetup_id', selectedId),
      supabase
        .from('attendance')
        .select('*, profiles(id, full_name, profile_picture, profession, company, email)')
        .eq('meetup_id', selectedId)
        .order('check_in_time', { ascending: true }),
    ])

    const regs = regRes.data || []
    const atts = attRes.data || []

    setRegistrations(regs)
    setAttendance(atts)

    const totalReg     = regs.length
    const totalCheckIn = atts.length
    const pct          = totalReg > 0 ? Math.round((totalCheckIn / totalReg) * 100) : 0

    setStats({ totalReg, totalCheckIn, pct })

    // Most active members: users with most registrations across ALL meetups
    const { data: allRegs } = await supabase
      .from('registrations')
      .select('user_id, profiles(id, full_name, profile_picture, profession, company)')
    const memberCount = {}
    const memberInfo  = {}
    allRegs?.forEach((r) => {
      memberCount[r.user_id] = (memberCount[r.user_id] || 0) + 1
      memberInfo[r.user_id]  = r.profiles
    })
    const sorted = Object.entries(memberCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([uid, count]) => ({ ...memberInfo[uid], registrationCount: count }))
    setTopMembers(sorted)
    setLoading(false)
  }, [selectedId])

  useEffect(() => { fetchMeetupStats() }, [fetchMeetupStats])

  async function exportAttendees() {
    setExporting(true)
    try {
      const rows = attendance.map((a) => ({
        Name:        a.profiles?.full_name || '',
        Email:       a.profiles?.email || '',
        Profession:  a.profiles?.profession || '',
        Company:     a.profiles?.company || '',
        CheckInTime: formatDateTime(a.check_in_time),
      }))
      downloadCSV(rows, `attendees-${selectedId}.csv`)
      toast.success('Attendee list exported')
    } finally {
      setExporting(false)
    }
  }

  async function exportResponses() {
    setExporting(true)
    try {
      const rows = registrations.map((r) => ({
        Name:           r.profiles?.full_name || '',
        Email:          r.profiles?.email || '',
        Status:         r.status,
        WhyAttend:      r.why_attend || '',
        WantToLearn:    r.want_to_learn || '',
        CanContribute:  r.can_contribute || '',
        RegisteredAt:   formatDateTime(r.created_at),
      }))
      downloadCSV(rows, `responses-${selectedId}.csv`)
      toast.success('Registration responses exported')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 animate-fade-in-up">
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-1">Analytics Dashboard</h1>
          <p className="text-slate-400 text-sm">Monitor registrations, check-ins, and attendee insights</p>
        </div>

        {/* Meetup selector */}
        {meetups.length > 0 && (
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="input-field max-w-xs"
          >
            {meetups.map((m) => (
              <option key={m.id} value={m.id} style={{ background: '#0f172a' }}>
                {m.title} — {formatDate(m.meetup_date)}
              </option>
            ))}
          </select>
        )}
      </div>

      {meetups.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No meetups yet"
          description="Create your first meetup to see analytics here."
        />
      ) : loading ? (
        <div className="flex justify-center py-24"><Spinner size="lg" /></div>
      ) : (
        <div className="space-y-8">

          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 stagger">
            <StatCard
              icon={Users}
              label="Total Registrations"
              value={stats?.totalReg ?? 0}
              color="indigo"
              index={0}
            />
            <StatCard
              icon={UserCheck}
              label="Total Check-Ins"
              value={stats?.totalCheckIn ?? 0}
              color="emerald"
              index={1}
            />
            <StatCard
              icon={TrendingUp}
              label="Attendance Rate"
              value={`${stats?.pct ?? 0}%`}
              color="purple"
              index={2}
              sub={stats?.totalReg > 0 ? `${stats.totalCheckIn} of ${stats.totalReg} attended` : 'No registrations yet'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Most active members */}
            <div className="lg:col-span-1">
              <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                <h2 className="section-title mb-5 flex items-center gap-2">
                  <Star size={18} className="text-yellow-400" /> Most Active Members
                </h2>
                {topMembers.length === 0 ? (
                  <p className="text-sm text-slate-500">No data yet</p>
                ) : (
                  <div className="space-y-3">
                    {topMembers.map((m, i) => (
                      <div key={m.id || i} className="flex items-center gap-3">
                        <span className="text-lg font-bold text-slate-600 w-5">#{i + 1}</span>
                        <Avatar src={m.profile_picture} name={m.full_name} size="sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-200 truncate">{m.full_name}</p>
                          <p className="text-xs text-slate-500">{m.registrationCount} event{m.registrationCount !== 1 ? 's' : ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Export section */}
            <div className="lg:col-span-2">
              <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '240ms' }}>
                <h2 className="section-title mb-2 flex items-center gap-2">
                  <Download size={18} className="text-indigo-400" /> Export Data
                </h2>
                <p className="text-sm text-slate-500 mb-6">Download CSV reports for the selected meetup</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ExportCard
                    icon={UserCheck}
                    title="Attendee List"
                    description={`${attendance.length} checked-in members`}
                    onClick={exportAttendees}
                    loading={exporting}
                    disabled={attendance.length === 0}
                  />
                  <ExportCard
                    icon={FileSpreadsheet}
                    title="Registration Responses"
                    description={`${registrations.length} registration answers`}
                    onClick={exportResponses}
                    loading={exporting}
                    disabled={registrations.length === 0}
                  />
                </div>
              </div>

              {/* Attendance progress */}
              {stats?.totalReg > 0 && (
                <div className="glass-card p-6 mt-5 animate-fade-in-up" style={{ animationDelay: '280ms' }}>
                  <h2 className="section-title mb-5 flex items-center gap-2">
                    <BarChart3 size={18} className="text-indigo-400" /> Attendance Breakdown
                  </h2>
                  <div className="space-y-4">
                    <ProgressBar
                      label="Registered"
                      count={stats.totalReg}
                      total={stats.totalReg}
                      color="#6366f1"
                    />
                    <ProgressBar
                      label="Checked In"
                      count={stats.totalCheckIn}
                      total={stats.totalReg}
                      color="#10b981"
                    />
                    <ProgressBar
                      label="Did Not Attend"
                      count={stats.totalReg - stats.totalCheckIn}
                      total={stats.totalReg}
                      color="#ef4444"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Registrations table */}
          <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '320ms' }}>
            <h2 className="section-title mb-5 flex items-center gap-2">
              <Users size={18} className="text-indigo-400" /> All Registrations
            </h2>
            {registrations.length === 0 ? (
              <EmptyState icon={Users} title="No registrations yet" description="Registrations will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Member</th>
                      <th className="text-left py-3 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Profession</th>
                      <th className="text-left py-3 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Company</th>
                      <th className="text-left py-3 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="text-left py-3 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Registered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {registrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-white/3 transition-colors">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar src={reg.profiles?.profile_picture} name={reg.profiles?.full_name} size="xs" />
                            <div>
                              <p className="font-medium text-slate-200">{reg.profiles?.full_name}</p>
                              <p className="text-xs text-slate-500">{reg.profiles?.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-400 hidden sm:table-cell">{reg.profiles?.profession || '—'}</td>
                        <td className="py-3 px-3 text-slate-400 hidden md:table-cell">{reg.profiles?.company || '—'}</td>
                        <td className="py-3 px-3">
                          <span className={`badge text-xs ${reg.status === 'checked_in' ? 'badge-success' : 'badge-primary'}`}>
                            {reg.status === 'checked_in' ? 'Checked In' : 'Registered'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500 hidden lg:table-cell">{formatDateTime(reg.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color, sub, index }) {
  const colors = {
    indigo:  { bg: 'rgba(99,102,241,0.12)',  border: 'rgba(99,102,241,0.2)',  text: '#818cf8', icon: 'rgba(99,102,241,0.2)'  },
    emerald: { bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.2)',  text: '#34d399', icon: 'rgba(16,185,129,0.2)'  },
    purple:  { bg: 'rgba(139,92,246,0.12)',  border: 'rgba(139,92,246,0.2)',  text: '#a78bfa', icon: 'rgba(139,92,246,0.2)'  },
  }
  const c = colors[color]
  return (
    <div
      className="glass-card p-6 animate-fade-in-up"
      style={{ animationDelay: `${index * 80}ms`, background: c.bg, borderColor: c.border, animationFillMode: 'both', opacity: 0 }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: c.icon }}>
          <Icon size={20} style={{ color: c.text }} />
        </div>
      </div>
      <p className="text-3xl font-bold mb-1" style={{ color: c.text }}>{value}</p>
      <p className="text-sm text-slate-400">{label}</p>
      {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
    </div>
  )
}

function ExportCard({ icon: Icon, title, description, onClick, loading, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className="p-5 rounded-xl text-left transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
      onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)' }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)' }}
    >
      <div className="flex items-center gap-3 mb-2">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.15)' }}>
          <Icon size={16} className="text-indigo-400" />
        </div>
        <p className="font-semibold text-slate-200 text-sm group-hover:text-indigo-300 transition-colors">{title}</p>
      </div>
      <p className="text-xs text-slate-500 mb-3">{description}</p>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 group-hover:text-indigo-300 transition-colors">
        {loading ? <Spinner size="sm" /> : <Download size={12} />}
        {loading ? 'Exporting...' : 'Download CSV'}
      </div>
    </button>
  )
}

function ProgressBar({ label, count, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-300 font-semibold">{count} <span className="text-slate-500">({pct}%)</span></span>
      </div>
      <div className="w-full h-2 rounded-full bg-white/8 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  )
}
