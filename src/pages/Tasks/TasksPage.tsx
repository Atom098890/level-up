import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import { useTasks, useTodayCompletions, useCompleteTask, useAddCustomTask, useDeleteTask, useHideDefaultTask, isCompletedToday } from '../../hooks/useTasks'
import { useGameStore } from '../../stores/gameStore'
import { getRequiredValue, calculateTaskXp } from '../../lib/xp'
import type { Task, CategoryId } from '../../types'
import { Plus, CheckCircle2, Circle, Trash2, Zap, ChevronDown } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') ?? 'all'
  const { categories, stats } = useGameStore()
  const { data: tasks = [], isLoading } = useTasks()
  const { data: completions = [] } = useTodayCompletions()
  const { mutate: completeTask } = useCompleteTask()
  const [showAdd, setShowAdd] = useState(false)
  const [confirmTask, setConfirmTask] = useState<Task | null>(null)
  const [actualValue, setActualValue] = useState('')

  const filtered = activeCategory === 'all' ? tasks : tasks.filter((t) => t.category_id === activeCategory)
  const pending   = filtered.filter((t) => !isCompletedToday(t.id, completions))
  const completed = filtered.filter((t) => isCompletedToday(t.id, completions))

  const stat   = stats.find((s) => s.category_id === activeCategory) ?? stats[0]
  const level  = stat?.level ?? 1
  const streak = stat?.streak_days ?? 0

  const handleComplete = (task: Task) => {
    if (task.base_requirement) { setConfirmTask(task); setActualValue('') }
    else completeTask({ task })
  }

  return (
    <div className="px-4 pt-10 max-w-lg mx-auto pb-nav">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--color-text)' }}>Задачи</h1>
          <p className="text-xs text-muted mt-0.5">Выполняй — прокачивайся</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary py-2 px-3.5 text-xs">
          <Plus size={14} /> Добавить
        </button>
      </div>

      {/* Category filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 mb-5 no-scrollbar">
        <Chip label="Все" active={activeCategory === 'all'} onClick={() => setSearchParams({})} />
        {categories.map((cat) => (
          <Chip key={cat.id} label={`${cat.icon} ${cat.name}`} active={activeCategory === cat.id}
            color={cat.color} onClick={() => setSearchParams({ category: cat.id })} />
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="card h-14 shimmer" />)}</div>
      ) : (
        <div className="space-y-4">
          {pending.length > 0 && (
            <Group title="Ожидает" tasks={pending} completions={completions} stats={stats}
              catsMap={categories.reduce((a,c) => ({...a,[c.id]:c}), {} as any)}
              onComplete={handleComplete} initCollapsed={false} />
          )}
          {completed.length > 0 && (
            <Group title={`Готово сегодня · ${completed.length}`} tasks={completed} completions={completions}
              stats={stats} catsMap={categories.reduce((a,c) => ({...a,[c.id]:c}), {} as any)}
              onComplete={handleComplete} initCollapsed />
          )}
          {filtered.length === 0 && (
            <div className="text-center py-14 space-y-2">
              <p className="text-3xl">📋</p>
              <p className="text-sm text-muted">Нет задач в этой категории</p>
              <button onClick={() => setShowAdd(true)} className="text-xs text-accent hover:underline">Добавить задачу</button>
            </div>
          )}
        </div>
      )}

      {/* Add task modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Новая задача">
        <AddTaskForm onClose={() => setShowAdd(false)}
          defaultCategory={(activeCategory !== 'all' ? activeCategory : undefined) as CategoryId | undefined} />
      </Modal>

      {/* Confirm completion modal */}
      <Modal isOpen={!!confirmTask} onClose={() => setConfirmTask(null)} title={confirmTask?.name ?? ''}>
        {confirmTask && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent-border)' }}>
              <Zap size={14} style={{ color: 'var(--color-accent)' }} />
              <span style={{ color: 'var(--color-accent-dark)', fontWeight: 600 }}>
                +{calculateTaskXp(confirmTask.base_xp, confirmTask.difficulty_curve, level, streak)} XP
              </span>
              {confirmTask.base_requirement && (
                <span className="text-muted ml-auto text-xs">
                  Цель: {getRequiredValue(confirmTask.base_requirement, confirmTask.difficulty_curve, level)} {confirmTask.unit}
                </span>
              )}
            </div>
            {confirmTask.unit && (
              <div>
                <label className="block text-xs text-muted mb-1.5">Сколько сделал? ({confirmTask.unit})</label>
                <input type="number" className="input-field" placeholder="Введи результат..."
                  value={actualValue} onChange={(e) => setActualValue(e.target.value)} autoFocus />
              </div>
            )}
            <button onClick={() => {
              completeTask({ task: confirmTask, actualValue: actualValue ? parseFloat(actualValue) : undefined })
              setConfirmTask(null)
            }} className="btn-primary w-full">Засчитать выполнение</button>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ── Chip ── */
function Chip({ label, active, color, onClick }: { label: string; active: boolean; color?: string; onClick: () => void }) {
  const c = color ?? 'var(--color-accent)'
  return (
    <button onClick={onClick} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
      style={active
        ? { background: `${c}12`, color: c, border: `1px solid ${c}25` }
        : { background: 'var(--color-surface-1)', color: 'var(--color-muted)', border: '1px solid var(--color-border)' }
      }>
      {label}
    </button>
  )
}

/* ── Task group ── */
function Group({ title, tasks, completions, stats, catsMap, onComplete, initCollapsed }: {
  title: string; tasks: Task[]; completions: any[]; stats: any[]; catsMap: Record<string,any>;
  onComplete: (t: Task) => void; initCollapsed: boolean
}) {
  const [collapsed, setCollapsed] = useState(initCollapsed)
  return (
    <div>
      <button className="flex items-center gap-2 w-full mb-2 text-left" onClick={() => setCollapsed(!collapsed)}>
        <span className="text-[11px] font-semibold text-muted uppercase tracking-wider">{title}</span>
        <ChevronDown size={13} className="text-muted ml-auto transition-transform"
          style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(180deg)' }} />
      </button>
      <AnimatePresence>
        {!collapsed && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} className="space-y-1.5 overflow-hidden">
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} category={catsMap[task.category_id]}
                stat={stats.find((s: any) => s.category_id === task.category_id)}
                completedToday={isCompletedToday(task.id, completions)} onComplete={() => onComplete(task)} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ── Task row ── */
function TaskRow({ task, category, stat, completedToday, onComplete }: {
  task: Task; category: any; stat: any; completedToday: boolean; onComplete: () => void
}) {
  const { mutate: deleteTask } = useDeleteTask()
  const { mutate: hideTask } = useHideDefaultTask()
  const xp  = calculateTaskXp(task.base_xp, task.difficulty_curve, stat?.level ?? 1, stat?.streak_days ?? 0)
  const req  = getRequiredValue(task.base_requirement, task.difficulty_curve, stat?.level ?? 1)
  const color = category?.color ?? 'var(--color-accent)'

  const handleRemove = () => {
    if (task.is_default) hideTask(task.id)
    else deleteTask(task.id)
  }

  return (
    <motion.div className="card flex items-center gap-3 px-3.5 py-3"
      style={{ opacity: completedToday ? 0.5 : 1, transition: 'opacity 0.2s' }} layout>
      <button onClick={onComplete} disabled={completedToday} className="shrink-0 active:scale-90 transition-transform">
        {completedToday
          ? <CheckCircle2 size={20} style={{ color }} />
          : <Circle size={20} style={{ color: 'var(--color-border-md)' }} />
        }
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm" style={{ color: 'var(--color-text)',
            textDecoration: completedToday ? 'line-through' : 'none',
            opacity: completedToday ? 0.6 : 1 }}>
            {task.name}
          </span>
          {!task.is_default && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
              style={{ background: 'var(--color-accent-dim)', color: 'var(--color-accent-dark)' }}>
              своя
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {req && task.unit && <span className="text-[11px] text-muted">{req} {task.unit}</span>}
          <span className="text-[11px] font-mono font-semibold" style={{ color: `${color}cc` }}>+{xp} XP</span>
        </div>
      </div>
      {category && <span className="text-sm shrink-0">{category.icon}</span>}
      <button onClick={handleRemove} className="shrink-0 transition-colors text-muted hover:text-red-500">
        <Trash2 size={13} />
      </button>
    </motion.div>
  )
}

/* ── Add task form ── */
function AddTaskForm({ onClose, defaultCategory }: { onClose: () => void; defaultCategory?: CategoryId }) {
  const { categories } = useGameStore()
  const { mutate: addTask, isPending } = useAddCustomTask()
  const [name, setName]       = useState('')
  const [categoryId, setCat]  = useState<CategoryId>(defaultCategory ?? 'mind')
  const [baseXp, setBaseXp]   = useState('50')
  const [unit, setUnit]       = useState('')
  const [baseReq, setBaseReq] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    addTask({
      user_id: null, category_id: categoryId, name: name.trim(), description: null,
      base_xp: parseInt(baseXp) || 50, difficulty_curve: { type: 'linear', multiplier: 1.05 },
      unit: unit.trim() || null, base_requirement: baseReq ? parseFloat(baseReq) : null, is_active: true,
    }, { onSuccess: onClose })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs text-muted mb-1.5">Название *</label>
        <input className="input-field" placeholder="Например: Йога по утрам" value={name}
          onChange={(e) => setName(e.target.value)} required autoFocus />
      </div>
      <div>
        <label className="block text-xs text-muted mb-2">Категория</label>
        <div className="grid grid-cols-2 gap-1.5">
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setCat(c.id as CategoryId)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all"
              style={categoryId === c.id
                ? { background: `${c.color}12`, border: `1px solid ${c.color}28`, color: c.color }
                : { background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: 'var(--color-muted)' }
              }>
              <span>{c.icon}</span><span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-muted mb-1.5">Единица</label>
          <input className="input-field" placeholder="раз, мин..." value={unit} onChange={(e) => setUnit(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs text-muted mb-1.5">Цель</label>
          <input className="input-field" type="number" placeholder="10" value={baseReq} onChange={(e) => setBaseReq(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="block text-xs text-muted mb-1.5">XP за выполнение</label>
        <input className="input-field" type="number" min="10" max="500" value={baseXp} onChange={(e) => setBaseXp(e.target.value)} />
      </div>
      <button type="submit" disabled={isPending || !name.trim()} className="btn-primary w-full">
        {isPending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Создать задачу'}
      </button>
    </form>
  )
}
