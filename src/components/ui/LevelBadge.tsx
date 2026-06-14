interface LevelBadgeProps {
  level: number
  color?: string
  size?: 'sm' | 'md' | 'lg'
}

export function LevelBadge({ level, color = '#818cf8', size = 'md' }: LevelBadgeProps) {
  const sizeMap = {
    sm: { outer: 'w-7 h-7 text-xs', font: '0.65rem' },
    md: { outer: 'w-9 h-9 text-sm', font: '0.75rem' },
    lg: { outer: 'w-12 h-12 text-base', font: '1rem' },
  }
  const s = sizeMap[size]

  return (
    <div
      className={`${s.outer} rounded-lg flex items-center justify-center font-bold font-mono shrink-0`}
      style={{
        background: `${color}14`,
        border: `1px solid ${color}30`,
        color,
        fontSize: s.font,
      }}
    >
      {level}
    </div>
  )
}
