import { motion } from 'framer-motion'
import { Flame } from 'lucide-react'
import { XpBar } from '../ui/XpBar'
import type { UserCategoryStats, Category } from '../../types'

interface StatCardProps {
  stat: UserCategoryStats
  category: Category
  index?: number
  onClick?: () => void
}

export function StatCard({ stat, category, index = 0, onClick }: StatCardProps) {
  return (
    <motion.div
      className="card-interactive p-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
          style={{ background: `${category.color}12`, border: `1px solid ${category.color}22` }}
        >
          {category.icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
              {category.name}
            </span>
            {stat.streak_days >= 3 && (
              <span
                className="flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-md"
                style={{ background: 'rgba(251,146,60,0.12)', color: '#ea580c' }}
              >
                <Flame size={10} />
                {stat.streak_days}
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted mt-0.5 truncate">{category.description}</p>
        </div>

        <div
          className="shrink-0 px-2.5 py-1 rounded-lg font-mono font-bold text-sm"
          style={{
            background: `${category.color}10`,
            color: category.color,
            border: `1px solid ${category.color}22`,
          }}
        >
          {stat.level}
        </div>
      </div>

      <XpBar currentXp={stat.current_xp} level={stat.level} color={category.color} size="sm" />
    </motion.div>
  )
}
