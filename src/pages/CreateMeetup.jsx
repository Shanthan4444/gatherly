import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Spinner } from '../components/ui/Spinner'
import { Upload, X, Calendar, Clock, MapPin, Users, Link2, FileText, Image } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CreateMeetup() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileRef  = useRef()

  const [form, setForm] = useState({
    title: '',
    description: '',
    meetup_date: '',
    start_time: '',
    end_time: '',
    venue_name: '',
    google_maps_link: '',
    capacity_limit: '',
    registration_deadline: '',
  })
  const [banner,     setBanner]     = useState(null)      // File object
  const [preview,    setPreview]    = useState(null)      // data URL
  const [uploading,  setUploading]  = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { toast.error('Banner must be under 5MB'); return }
    setBanner(file)
    const reader = new FileReader()
    reader.onload = (ev) => setPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  function removeBanner() {
    setBanner(null)
    setPreview(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function uploadBanner(meetupId) {
    if (!banner) return null
    const ext  = banner.name.split('.').pop()
    const path = `${meetupId}/banner.${ext}`
    const { error } = await supabase.storage
      .from('meetup-banners')
      .upload(path, banner, { upsert: true, contentType: banner.type })
    if (error) throw error
    const { data } = supabase.storage.from('meetup-banners').getPublicUrl(path)
    return data.publicUrl
  }

  async function handleSubmit(e) {
    e.preventDefault()

    // Validate time
    if (form.start_time && form.end_time && form.start_time >= form.end_time) {
      toast.error('End time must be after start time')
      return
    }
    // Validate deadline
    if (form.registration_deadline && form.meetup_date &&
      form.registration_deadline > form.meetup_date) {
      toast.error('Registration deadline must be before or on the meetup date')
      return
    }

    setSubmitting(true)
    try {
      // Insert meetup first (get the ID)
      const { data: meetupData, error: meetupErr } = await supabase
        .from('meetups')
        .insert({
          title:                 form.title,
          description:           form.description,
          meetup_date:           form.meetup_date,
          start_time:            form.start_time,
          end_time:              form.end_time,
          venue_name:            form.venue_name,
          google_maps_link:      form.google_maps_link || null,
          capacity_limit:        form.capacity_limit ? parseInt(form.capacity_limit) : null,
          registration_deadline: form.registration_deadline || null,
          organizer_id:          user.id,
        })
        .select()
        .single()

      if (meetupErr) throw meetupErr

      // Upload banner if provided
      if (banner) {
        setUploading(true)
        const bannerUrl = await uploadBanner(meetupData.id)
        await supabase.from('meetups').update({ banner_url: bannerUrl }).eq('id', meetupData.id)
      }

      toast.success('Meetup created successfully! 🎉')
      navigate(`/meetups/${meetupData.id}`)
    } catch (err) {
      toast.error(err.message || 'Failed to create meetup')
    } finally {
      setSubmitting(false)
      setUploading(false)
    }
  }

  const isLoading = submitting || uploading

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl font-bold gradient-text mb-2">Create Meetup</h1>
        <p className="text-slate-400">Fill in the details to create a new meetup event.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Banner upload */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '40ms' }}>
          <h2 className="section-title mb-4 flex items-center gap-2"><Image size={18} className="text-indigo-400" /> Banner Image</h2>
          {preview ? (
            <div className="relative rounded-xl overflow-hidden">
              <img src={preview} alt="Banner preview" className="w-full h-52 object-cover" />
              <button
                type="button"
                onClick={removeBanner}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-red-500/80 text-white flex items-center justify-center hover:bg-red-500 transition-all"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full h-44 rounded-xl border-2 border-dashed border-white/15 flex flex-col items-center justify-center gap-3 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all group"
            >
              <Upload size={24} className="text-slate-500 group-hover:text-indigo-400 transition-colors" />
              <div className="text-center">
                <p className="text-sm font-medium text-slate-400 group-hover:text-slate-300">Click to upload banner</p>
                <p className="text-xs text-slate-600 mt-1">PNG, JPG up to 5MB</p>
              </div>
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </div>

        {/* Basic info */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
          <h2 className="section-title mb-5 flex items-center gap-2"><FileText size={18} className="text-indigo-400" /> Basic Info</h2>
          <div className="space-y-5">
            <div>
              <label className="label-text">Meetup Title *</label>
              <input name="title" required value={form.title} onChange={handleChange}
                placeholder="e.g. Web Dev Meetup – June 2026" className="input-field" />
            </div>
            <div>
              <label className="label-text">Description *</label>
              <textarea name="description" required rows={5} value={form.description} onChange={handleChange}
                placeholder="Describe what attendees can expect, agenda, speakers, etc."
                className="input-field resize-none" />
            </div>
          </div>
        </div>

        {/* Date & Time */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '120ms' }}>
          <h2 className="section-title mb-5 flex items-center gap-2"><Calendar size={18} className="text-indigo-400" /> Date & Time</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="label-text">Date *</label>
              <input type="date" name="meetup_date" required value={form.meetup_date} onChange={handleChange}
                className="input-field" min={new Date().toISOString().split('T')[0]} />
            </div>
            <div>
              <label className="label-text">Start Time *</label>
              <input type="time" name="start_time" required value={form.start_time} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="label-text">End Time *</label>
              <input type="time" name="end_time" required value={form.end_time} onChange={handleChange} className="input-field" />
            </div>
          </div>
        </div>

        {/* Venue */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '160ms' }}>
          <h2 className="section-title mb-5 flex items-center gap-2"><MapPin size={18} className="text-indigo-400" /> Venue</h2>
          <div className="space-y-5">
            <div>
              <label className="label-text">Venue Name *</label>
              <input name="venue_name" required value={form.venue_name} onChange={handleChange}
                placeholder="e.g. The Hub, Koramangala, Bengaluru" className="input-field" />
            </div>
            <div>
              <label className="label-text">Google Maps Link</label>
              <div className="relative">
                <Link2 size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input name="google_maps_link" value={form.google_maps_link} onChange={handleChange}
                  placeholder="https://maps.google.com/..." className="input-field pl-10" />
              </div>
            </div>
          </div>
        </div>

        {/* Registration settings */}
        <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <h2 className="section-title mb-5 flex items-center gap-2"><Users size={18} className="text-indigo-400" /> Registration Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="label-text">Capacity Limit</label>
              <input type="number" name="capacity_limit" min="1" value={form.capacity_limit} onChange={handleChange}
                placeholder="Leave blank for unlimited" className="input-field" />
            </div>
            <div>
              <label className="label-text">Registration Deadline</label>
              <input type="date" name="registration_deadline" value={form.registration_deadline} onChange={handleChange}
                className="input-field" max={form.meetup_date || undefined} />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-4 justify-end pb-4">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn-primary px-8">
            {isLoading ? <Spinner size="sm" /> : null}
            {uploading ? 'Uploading banner...' : submitting ? 'Creating...' : 'Create Meetup'}
          </button>
        </div>
      </form>
    </div>
  )
}
