import { motion } from 'framer-motion'
import { useAuthStore } from '../../stores/authStore'
import { useGameStore } from '../../stores/gameStore'
import { StatCard } from '../../components/character/StatCard'
import { Flame, Zap, CheckCircle } from 'lucide-react'
import { getOverallLevel, getRankTitle } from '../../lib/xp'
import { useTodayCompletions } from '../../hooks/useTasks'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { useNavigate } from 'react-router-dom'
import { QuickTaskWidget } from './QuickTaskWidget'

export function DashboardPage() {
  const { profile } = useAuthStore()
  const { stats, categories, loading } = useGameStore()
  const { data: todayCompletions = [] } = useTodayCompletions()
  const navigate = useNavigate()

  const overallLevel = getOverallLevel(stats)
  const rank = getRankTitle(overallLevel)
  const totalXpToday = todayCompletions.reduce((sum, c) => sum + c.xp_gained, 0)
  const maxStreak = Math.max(0, ...stats.map((s) => s.streak_days))
  const dateStr = format(new Date(), 'EEEE, d MMMM', { locale: ru })

  return (
    <div className="px-4 pt-10 max-w-lg mx-auto space-y-5 pb-nav">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="text-xs text-muted capitalize mb-1">{dateStr}</p>
        <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--color-text)' }}>
          {profile?.avatar_emoji ?? '⚔️'}{' '}
          <span className="text-gradient">{profile?.username ?? 'Герой'}</span>
        </h1>
        <div className="flex items-center gap-2 mt-1.5">
          <span
            className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md"
            style={{
              background: 'var(--color-accent-dim)',
              color: 'var(--color-accent-dark)',
              border: '1px solid var(--color-accent-border)',
            }}
          >
            LVL {overallLevel}
          </span>
          <span className="text-xs text-muted">{rank}</span>
        </div>
      </motion.div>

      {/* Quick stats */}
      <motion.div
        className="grid grid-cols-3 gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.07 }}
      >
        <QuickStat icon={<Zap size={14} />}         value={`+${totalXpToday}`}           label="XP сегодня"  color="var(--color-accent)" />
        <QuickStat icon={<CheckCircle size={14} />}  value={String(todayCompletions.length)} label="Выполнено"   color="var(--color-green)" />
        <QuickStat icon={<Flame size={14} />}        value={String(maxStreak)}             label="Серия дней"  color="#ea580c" />
      </motion.div>

      {/* Stats */}
      <div className="space-y-2">
        <SectionHeader
          title="Характеристики"
          action={{ label: 'Детали →', onClick: () => navigate('/character') }}
        />
        {loading ? (
          <div className="space-y-2">
            {[1,2,3,4].map((i) => <div key={i} className="card h-20 shimmer" />)}
          </div>
        ) : (
          <div className="space-y-2">
            {stats.map((stat, i) => {
              const category = categories.find((c) => c.id === stat.category_id)
              if (!category) return null
              return (
                <StatCard
                  key={stat.id} stat={stat} category={category} index={i}
                  onClick={() => navigate(`/tasks?category=${stat.category_id}`)}
                />
              )
            })}
          </div>
        )}
      </div>

      <QuickTaskWidget completions={todayCompletions} />
    </div>
  )
}

function QuickStat({ icon, value, label, color }: {
  icon: React.ReactNode; value: string; label: string; color: string
}) {
  return (
    <div className="card p-3 text-center">
      <div className="flex justify-center mb-1.5" style={{ color }}>{icon}</div>
      <div className="text-base font-black font-mono" style={{ color }}>{value}</div>
      <div className="text-[10px] text-muted mt-0.5">{label}</div>
    </div>
  )
}

function SectionHeader({ title, action }: {
  title: string; action?: { label: string; onClick: () => void }
}) {
  return (
    <div className="flex items-center justify-between mb-1">
      <h2 className="text-[11px] font-semibold text-muted uppercase tracking-wider">{title}</h2>
      {action && (
        <button onClick={action.onClick} className="text-[11px] font-medium text-accent">
          {action.label}
        </button>
      )}
    </div>
  )
}
