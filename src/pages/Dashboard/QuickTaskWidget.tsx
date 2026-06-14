import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useTasks, isCompletedToday } from '../../hooks/useTasks'
import { useGameStore } from '../../stores/gameStore'
import type { TaskCompletion } from '../../types'
import { ChevronRight } from 'lucide-react'
import { getRequiredValue } from '../../lib/xp'

interface QuickTaskWidgetProps {
  completions: TaskCompletion[]
}

export function QuickTaskWidget({ completions }: QuickTaskWidgetProps) {
  const { data: tasks = [] } = useTasks()
  const { stats, categories } = useGameStore()
  const navigate = useNavigate()

  const incomplete = tasks.filter((t) => !isCompletedToday(t.id, completions)).slice(0, 4)
  const totalIncomplete = tasks.filter((t) => !isCompletedToday(t.id, completions)).length

  if (totalIncomplete === 0) return (
    <motion.div
      className="card p-5 text-center space-y-1.5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="text-2xl">🎉</div>
      <p className="font-semibold text-sm">Все задачи выполнены!</p>
      <p className="text-xs text-muted">Отличный день, герой.</p>
    </motion.div>
  )

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-[11px] font-semibold text-muted uppercase tracking-wider">Сегодня осталось</h2>
        <span className="text-[11px] text-muted">{totalIncomplete} задач</span>
      </div>

      {incomplete.map((task, i) => {
        const category = categories.find((c) => c.id === task.category_id)
        const stat = stats.find((s) => s.category_id === task.category_id)
        const req = getRequiredValue(task.base_requirement, task.difficulty_curve, stat?.level ?? 1)

        return (
          <motion.button
            key={task.id}
            className="card-interactive w-full px-4 py-3 flex items-center gap-3 text-left"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => navigate(`/tasks?category=${task.category_id}`)}
          >
            <span className="text-lg shrink-0">{category?.icon ?? '📌'}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{task.name}</p>
              {req && task.unit && (
                <p className="text-[11px] text-muted">{req} {task.unit}</p>
              )}
            </div>
            <ChevronRight size={14} className="text-muted shrink-0" />
          </motion.button>
        )
      })}

      {totalIncomplete > 4 && (
        <button
          onClick={() => navigate('/tasks')}
          className="w-full text-center text-[11px] text-muted hover:text-subtle transition-colors py-2"
        >
          Ещё {totalIncomplete - 4} задач →
        </button>
      )}
    </div>
  )
}
