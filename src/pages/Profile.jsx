import { useState, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Avatar } from '../components/ui/Avatar'
import { Spinner } from '../components/ui/Spinner'
import { Camera, Save, User, Briefcase, Building2, Heart, Mail } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth()
  const fileRef = useRef()

  const [form, setForm] = useState({
    full_name:   profile?.full_name   || '',
    profession:  profile?.profession  || '',
    company:     profile?.company     || '',
    looking_for: profile?.looking_for || '',
  })
  const [avatarFile,    setAvatarFile]    = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [saving,        setSaving]        = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleAvatarChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be under 2MB'); return }
    setAvatarFile(file)
    const reader = new FileReader()
    reader.onload = (ev) => setAvatarPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      let profilePictureUrl = profile?.profile_picture || null

      if (avatarFile) {
        const ext  = avatarFile.name.split('.').pop()
        const path = `${user.id}/avatar.${ext}`
        const { error: upErr } = await supabase.storage
          .from('meetup-banners')
          .upload(path, avatarFile, { upsert: true, contentType: avatarFile.type })
        if (upErr) throw upErr
        const { data } = supabase.storage.from('meetup-banners').getPublicUrl(path)
        profilePictureUrl = data.publicUrl
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name:       form.full_name,
          profession:      form.profession,
          company:         form.company,
          looking_for:     form.looking_for,
          profile_picture: profilePictureUrl,
        })
        .eq('id', user.id)

      if (error) throw error
      await refreshProfile()
      toast.success('Profile updated successfully!')
      setAvatarFile(null)
      setAvatarPreview(null)
    } catch (err) {
      toast.error(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const displayAvatar = avatarPreview || profile?.profile_picture

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl font-bold gradient-text mb-2">My Profile</h1>
        <p className="text-slate-400 text-sm">Keep your professional profile up to date for better networking.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">

        {/* Avatar section */}
        <div className="glass-card p-6 flex items-center gap-6 animate-fade-in-up" style={{ animationDelay: '40ms' }}>
          <div className="relative">
            <Avatar src={displayAvatar} name={form.full_name || user?.email} size="2xl" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center text-white transition-all hover:scale-110"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
            >
              <Camera size={14} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-100">{profile?.full_name || 'Your Name'}</p>
            <div className="flex items-center gap-1.5 text-slate-500 text-sm mt-1">
              <Mail size={12} />
              <span>{user?.email}</span>
            </div>
            <span className={`badge mt-2 ${profile?.role === 'admin' ? 'badge-warning' : 'badge-primary'} capitalize`}>
              {profile?.role || 'member'}
            </span>
          </div>
        </div>

        {/* Info fields */}
        <div className="glass-card p-6 space-y-5 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
          <h2 className="section-title flex items-center gap-2">
            <User size={18} className="text-indigo-400" /> Personal Info
          </h2>

          <div>
            <label className="label-text">Full Name *</label>
            <input
              name="full_name"
              required
              value={form.full_name}
              onChange={handleChange}
              placeholder="Jane Doe"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text flex items-center gap-1.5">
              <Briefcase size={11} /> Profession
            </label>
            <input
              name="profession"
              value={form.profession}
              onChange={handleChange}
              placeholder="e.g. Software Engineer, Product Manager"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text flex items-center gap-1.5">
              <Building2 size={11} /> Company
            </label>
            <input
              name="company"
              value={form.company}
              onChange={handleChange}
              placeholder="e.g. Acme Corp"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text flex items-center gap-1.5">
              <Heart size={11} /> Looking For
            </label>
            <input
              name="looking_for"
              value={form.looking_for}
              onChange={handleChange}
              placeholder="e.g. Co-founder, Mentorship, Freelance projects"
              className="input-field"
            />
            <p className="text-xs text-slate-600 mt-1.5">This is shown to other attendees on meetup pages</p>
          </div>
        </div>

        <div className="flex justify-end pb-4">
          <button type="submit" disabled={saving} className="btn-primary px-8">
            {saving ? <Spinner size="sm" /> : <Save size={16} />}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  )
}
