import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Spinner } from '../components/ui/Spinner'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate   = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [showPw,  setShowPw]  = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    setLoading(true)
    try {
      await signUp({ email: form.email, password: form.password, fullName: form.fullName })
      navigate('/')
      toast.success('Welcome to Gatherly! 🎉')
    } catch (err) {
      toast.error(err.message || 'Sign up failed')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        <div className="glass-card animate-fade-in-up" style={{ padding: '2.5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 900, color: 'white', marginBottom: '0.5rem' }}>Join Gatherly</h1>
            <p style={{ color: '#64748b', fontSize: '0.875rem' }}>Create your professional networking profile</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <label className="label-text">Full Name</label>
              <input type="text" required placeholder="Jane Doe"
                value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})}
                className="input-field" />
            </div>
            <div>
              <label className="label-text">Email address</label>
              <input type="email" required placeholder="you@example.com"
                value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                className="input-field" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="label-text">Password</label>
                <div style={{ position: 'relative' }}>
                  <input type={showPw ? 'text' : 'password'} required placeholder="Min. 6 chars"
                    value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                    className="input-field" style={{ paddingRight: '2.75rem' }} />
                  <button type="button" onClick={() => setShowPw(s => !s)} style={{
                    position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: '#475569', cursor: 'pointer', display: 'flex',
                  }}>
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label-text">Confirm</label>
                <input type="password" required placeholder="Repeat"
                  value={form.confirmPassword} onChange={e => setForm({...form, confirmPassword: e.target.value})}
                  className="input-field" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '0.85rem', fontSize: '0.9375rem', marginTop: '0.25rem' }}>
              {loading ? <><Spinner size="sm" /> Creating account...</> : 'Get Started Free'}
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.5rem 0' }}>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.07)' }} />
            <span style={{ fontSize: '0.75rem', color: '#334155' }}>already a member?</span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.07)' }} />
          </div>

          <Link to="/login" className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            Sign In Instead
          </Link>
        </div>
      </div>
    </div>
  )
}
