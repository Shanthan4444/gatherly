import { getInitials } from '../../lib/utils'

export function Avatar({ src, name, size = 'md', className = '' }) {
  const sizes = {
    xs:  'w-7 h-7 text-xs',
    sm:  'w-9 h-9 text-sm',
    md:  'w-11 h-11 text-sm',
    lg:  'w-14 h-14 text-base',
    xl:  'w-20 h-20 text-xl',
    '2xl': 'w-28 h-28 text-2xl',
  }

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={`${sizes[size]} rounded-full object-cover ring-2 ring-white/10 ${className}`}
        onError={(e) => { e.target.onerror = null; e.target.style.display = 'none' }}
      />
    )
  }

  const colors = [
    'from-indigo-500 to-purple-600',
    'from-blue-500 to-indigo-600',
    'from-violet-500 to-purple-600',
    'from-pink-500 to-rose-600',
    'from-emerald-500 to-teal-600',
  ]
  const colorIndex = name ? name.charCodeAt(0) % colors.length : 0

  return (
    <div
      className={`${sizes[size]} rounded-full bg-gradient-to-br ${colors[colorIndex]} flex items-center justify-center font-semibold text-white ring-2 ring-white/10 flex-shrink-0 ${className}`}
    >
      {getInitials(name)}
    </div>
  )
}
