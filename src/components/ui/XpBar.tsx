import { motion } from 'framer-motion'
import { levelProgress, xpForLevel } from '../../lib/xp'

interface XpBarProps {
  currentXp: number
  level: number
  color?: string
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function XpBar({ currentXp, level, color = '#818cf8', showLabel = true, size = 'md' }: XpBarProps) {
  const progress = levelProgress(currentXp, level)
  const needed = xpForLevel(level)

  return (
    <div className="w-full space-y-1.5">
      {showLabel && (
        <div className="flex justify-between items-center">
          <span className="text-[11px] font-mono text-muted">{currentXp} / {needed} XP</span>
          <span className="text-[11px] font-mono font-semibold" style={{ color }}>{progress}%</span>
        </div>
      )}
      <div className={size === 'lg' ? 'xp-bar-lg' : 'xp-bar'}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, opacity: 0.85 }}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  )
}
