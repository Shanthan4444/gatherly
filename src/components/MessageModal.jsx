import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Spinner } from './ui/Spinner'
import { Send, X, MessageSquare } from 'lucide-react'
import { Avatar } from './ui/Avatar'
import toast from 'react-hot-toast'

export function MessageModal({ isOpen, onClose, recipient }) {
  const { user } = useAuth()
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)

  if (!isOpen) return null

  async function handleSend(e) {
    e.preventDefault()
    if (!content.trim()) return
    setSending(true)
    try {
      const { error } = await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: recipient.id,
        content: content.trim(),
      })
      if (error) throw error
      toast.success(`Message sent to ${recipient.full_name}!`)
      setContent('')
      onClose()
    } catch (err) {
      toast.error(err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        className="animate-fade-in-up"
        style={{
          width: '100%', maxWidth: '460px',
          background: '#0d0f1f',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'rgba(99,102,241,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MessageSquare size={17} style={{ color: '#818cf8' }} />
            </div>
            <div>
              <p style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#f1f5f9' }}>Send Message</p>
              <p style={{ fontSize: '0.75rem', color: '#475569', marginTop: '1px' }}>to {recipient?.full_name}</p>
            </div>
          </div>
          <button onClick={onClose} style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'rgba(255,255,255,0.06)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: '#64748b', transition: 'all 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'white'}
          onMouseLeave={e => e.currentTarget.style.color = '#64748b'}>
            <X size={15} />
          </button>
        </div>

        {/* Recipient */}
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Avatar src={recipient?.profile_picture} name={recipient?.full_name} size="sm" />
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#e2e8f0' }}>{recipient?.full_name}</p>
              <p style={{ fontSize: '0.75rem', color: '#475569' }}>
                {[recipient?.profession, recipient?.company].filter(Boolean).join(' · ') || 'Member'}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSend} style={{ padding: '1.25rem 1.5rem' }}>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder={`Hi ${recipient?.full_name?.split(' ')[0]}, I saw you at the meetup and wanted to connect...`}
            required
            rows={4}
            className="input-field"
            style={{ resize: 'vertical', minHeight: '100px', lineHeight: 1.6 }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ padding: '0.6rem 1.25rem' }}>
              Cancel
            </button>
            <button type="submit" disabled={sending || !content.trim()} className="btn-primary" style={{ padding: '0.6rem 1.25rem' }}>
              {sending ? <><Spinner size="sm" /> Sending...</> : <><Send size={14} /> Send Message</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
