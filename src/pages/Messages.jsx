import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Avatar } from '../components/ui/Avatar'
import { PageLoader, Spinner } from '../components/ui/Spinner'
import { Send, MessageSquare, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Messages() {
  const { user, profile } = useAuth()
  const [conversations, setConversations] = useState([])  // list of unique contacts
  const [selected,      setSelected]      = useState(null) // selected contact profile
  const [thread,        setThread]        = useState([])   // messages in thread
  const [reply,         setReply]         = useState('')
  const [loading,       setLoading]       = useState(true)
  const [sending,       setSending]       = useState(false)
  const [showThread,    setShowThread]    = useState(false) // mobile toggle

  const fetchConversations = useCallback(async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(id,full_name,profile_picture,profession), receiver:profiles!messages_receiver_id_fkey(id,full_name,profile_picture,profession)')
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order('created_at', { ascending: false })

    if (error) { console.error(error); setLoading(false); return }

    // Group by the OTHER person
    const contactMap = {}
    data?.forEach(msg => {
      const other = msg.sender_id === user.id ? msg.receiver : msg.sender
      if (!other) return
      if (!contactMap[other.id]) {
        contactMap[other.id] = { contact: other, lastMsg: msg, unread: 0 }
      }
      if (!msg.read && msg.receiver_id === user.id) {
        contactMap[other.id].unread++
      }
    })

    setConversations(Object.values(contactMap))
    setLoading(false)
  }, [user])

  useEffect(() => { fetchConversations() }, [fetchConversations])

  const fetchThread = useCallback(async (contactId) => {
    const { data } = await supabase
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(id,full_name,profile_picture)')
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${contactId}),and(sender_id.eq.${contactId},receiver_id.eq.${user.id})`
      )
      .order('created_at', { ascending: true })

    setThread(data || [])

    // Mark as read
    await supabase
      .from('messages')
      .update({ read: true })
      .eq('sender_id', contactId)
      .eq('receiver_id', user.id)
      .eq('read', false)

    fetchConversations()
  }, [user, fetchConversations])

  function openConversation(conv) {
    setSelected(conv.contact)
    fetchThread(conv.contact.id)
    setShowThread(true)
  }

  async function handleSend(e) {
    e.preventDefault()
    if (!reply.trim() || !selected) return
    setSending(true)
    try {
      const { error } = await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: selected.id,
        content: reply.trim(),
      })
      if (error) throw error
      setReply('')
      fetchThread(selected.id)
    } catch (err) {
      toast.error(err.message || 'Failed to send')
    } finally { setSending(false) }
  }

  if (loading) return <PageLoader />

  return (
    <div className="page-wrap" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'white', marginBottom: '1.5rem' }}>
        Messages
      </h1>

      <div style={{
        display: 'grid',
        gridTemplateColumns: showThread && window.innerWidth < 768 ? '1fr' : '300px 1fr',
        gap: '1rem', height: 'calc(100vh - 220px)', minHeight: '500px',
      }}>

        {/* ── Conversation list ── */}
        <div className="glass-card" style={{
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          display: showThread && window.innerWidth < 768 ? 'none' : 'flex',
        }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Conversations ({conversations.length})
            </p>
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {conversations.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem', textAlign: 'center' }}>
                <MessageSquare size={36} style={{ color: '#334155', marginBottom: '0.75rem' }} />
                <p style={{ color: '#475569', fontSize: '0.875rem' }}>No messages yet</p>
                <p style={{ color: '#334155', fontSize: '0.75rem', marginTop: '0.25rem' }}>Go to a meetup and message an attendee</p>
              </div>
            ) : conversations.map(conv => (
              <button key={conv.contact.id}
                onClick={() => openConversation(conv)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '0.875rem',
                  padding: '0.875rem 1.25rem', border: 'none', cursor: 'pointer', textAlign: 'left',
                  background: selected?.id === conv.contact.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                  borderLeft: selected?.id === conv.contact.id ? '3px solid #6366f1' : '3px solid transparent',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { if (selected?.id !== conv.contact.id) e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
                onMouseLeave={e => { if (selected?.id !== conv.contact.id) e.currentTarget.style.background = 'transparent' }}>
                <Avatar src={conv.contact.profile_picture} name={conv.contact.full_name} size="sm" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.contact.full_name}
                    </p>
                    {conv.unread > 0 && (
                      <span style={{
                        minWidth: '18px', height: '18px', borderRadius: '999px', fontSize: '0.65rem', fontWeight: 800,
                        background: '#6366f1', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px',
                      }}>{conv.unread}</span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.75rem', color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>
                    {conv.lastMsg.sender_id === user.id ? 'You: ' : ''}{conv.lastMsg.content}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── Thread ── */}
        <div className="glass-card" style={{
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          display: !selected && window.innerWidth < 768 ? 'none' : 'flex',
        }}>
          {!selected ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '0.75rem' }}>
              <MessageSquare size={48} style={{ color: '#1e293b' }} />
              <p style={{ color: '#334155', fontSize: '0.875rem' }}>Select a conversation to read</p>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button onClick={() => { setShowThread(false); setSelected(null) }} style={{
                  background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', padding: '4px',
                }}>
                  <ArrowLeft size={16} />
                </button>
                <Avatar src={selected.profile_picture} name={selected.full_name} size="xs" />
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: 800, color: '#f1f5f9' }}>{selected.full_name}</p>
                  {selected.profession && <p style={{ fontSize: '0.72rem', color: '#475569' }}>{selected.profession}</p>}
                </div>
              </div>

              {/* Messages */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {thread.length === 0 ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    <p style={{ color: '#334155', fontSize: '0.875rem' }}>No messages yet. Say hello! 👋</p>
                  </div>
                ) : thread.map(msg => {
                  const isMe = msg.sender_id === user.id
                  return (
                    <div key={msg.id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', gap: '0.5rem', alignItems: 'flex-end' }}>
                      {!isMe && <Avatar src={selected.profile_picture} name={selected.full_name} size="xs" />}
                      <div style={{
                        maxWidth: '70%', padding: '0.625rem 0.875rem', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                        background: isMe ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : 'rgba(255,255,255,0.07)',
                        border: isMe ? 'none' : '1px solid rgba(255,255,255,0.09)',
                      }}>
                        <p style={{ fontSize: '0.875rem', color: 'white', lineHeight: 1.5 }}>{msg.content}</p>
                        <p style={{ fontSize: '0.65rem', color: isMe ? 'rgba(255,255,255,0.5)' : '#334155', marginTop: '4px', textAlign: isMe ? 'right' : 'left' }}>
                          {new Date(msg.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Reply box */}
              <form onSubmit={handleSend} style={{ padding: '0.875rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                <textarea
                  value={reply}
                  onChange={e => setReply(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e) } }}
                  placeholder="Type a message... (Enter to send)"
                  rows={2}
                  className="input-field"
                  style={{ flex: 1, resize: 'none', lineHeight: 1.5 }}
                />
                <button type="submit" disabled={sending || !reply.trim()} className="btn-primary" style={{ padding: '0.65rem', flexShrink: 0 }}>
                  {sending ? <Spinner size="sm" /> : <Send size={15} />}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
