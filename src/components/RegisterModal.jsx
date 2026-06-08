import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Modal } from './ui/Modal'
import { Spinner } from './ui/Spinner'
import { ClipboardList, ChevronRight, ChevronLeft } from 'lucide-react'
import toast from 'react-hot-toast'

const QUESTIONS = [
  {
    key: 'why_attend',
    label: 'Why do you want to attend?',
    placeholder: 'Share what excites you about this meetup...',
  },
  {
    key: 'want_to_learn',
    label: 'What do you want to learn?',
    placeholder: 'What specific knowledge or skills are you hoping to gain?',
  },
  {
    key: 'can_contribute',
    label: 'What can you contribute?',
    placeholder: 'How can you add value to the community at this meetup?',
  },
]

export function RegisterModal({ isOpen, onClose, meetup, onSuccess }) {
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({ why_attend: '', want_to_learn: '', can_contribute: '' })
  const [loading, setLoading] = useState(false)

  function handleChange(key, value) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  function canGoNext() {
    return answers[QUESTIONS[step].key].trim().length >= 10
  }

  async function handleSubmit() {
    setLoading(true)
    try {
      const { error } = await supabase.from('registrations').insert({
        meetup_id: meetup.id,
        user_id: user.id,
        why_attend: answers.why_attend,
        want_to_learn: answers.want_to_learn,
        can_contribute: answers.can_contribute,
        status: 'registered',
      })
      if (error) {
        if (error.code === '23505') {
          toast.error('You are already registered for this meetup.')
        } else {
          throw error
        }
        return
      }
      toast.success('🎉 Registration successful! See you there.')
      onSuccess?.()
      onClose()
      setStep(0)
      setAnswers({ why_attend: '', want_to_learn: '', can_contribute: '' })
    } catch (err) {
      toast.error(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    setStep(0)
    setAnswers({ why_attend: '', want_to_learn: '', can_contribute: '' })
    onClose()
  }

  const q = QUESTIONS[step]
  const isLast = step === QUESTIONS.length - 1

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Register for Meetup" size="md">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-6">
        {QUESTIONS.map((_, i) => (
          <div
            key={i}
            className="flex-1 h-1.5 rounded-full transition-all duration-300"
            style={{
              background: i <= step
                ? 'linear-gradient(90deg, #4f46e5, #7c3aed)'
                : 'rgba(255,255,255,0.1)',
            }}
          />
        ))}
      </div>

      {/* Meetup info */}
      <div className="flex items-center gap-3 mb-6 p-3 rounded-xl"
        style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
        <ClipboardList size={18} className="text-indigo-400 flex-shrink-0" />
        <div>
          <p className="text-xs text-slate-400">Registering for</p>
          <p className="text-sm font-semibold text-slate-100">{meetup?.title}</p>
        </div>
      </div>

      {/* Question */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
            {step + 1}
          </span>
          <label className="text-sm font-semibold text-slate-200">{q.label}</label>
        </div>
        <textarea
          rows={4}
          placeholder={q.placeholder}
          value={answers[q.key]}
          onChange={(e) => handleChange(q.key, e.target.value)}
          className="input-field resize-none"
          style={{ height: '120px' }}
        />
        <p className="text-xs text-slate-600 mt-1.5">Minimum 10 characters</p>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
          className="btn-secondary text-sm flex items-center gap-1"
          style={{ opacity: step === 0 ? 0.4 : 1 }}
        >
          <ChevronLeft size={14} /> Back
        </button>

        {isLast ? (
          <button
            onClick={handleSubmit}
            disabled={!canGoNext() || loading}
            className="btn-primary flex items-center gap-2"
          >
            {loading ? <Spinner size="sm" /> : null}
            {loading ? 'Submitting...' : 'Complete Registration'}
          </button>
        ) : (
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canGoNext()}
            className="btn-primary flex items-center gap-1"
          >
            Next <ChevronRight size={14} />
          </button>
        )}
      </div>
    </Modal>
  )
}
