import { motion } from 'framer-motion'
import { useAuthStore } from '../../stores/authStore'
import { useGameStore } from '../../stores/gameStore'
import { getOverallLevel, getRankTitle } from '../../lib/xp'
import { XpBar } from '../../components/ui/XpBar'
import { useRecentCompletions } from '../../hooks/useTasks'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Trophy, Flame, Zap, Settings } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '../../components/ui/Modal'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../components/ui/Toast'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts'

const EMOJI_OPTIONS = ['⚔️','🔥','⚡','🛡️','🦅','🐉','🌟','💀','🎯','🚀','🧙','🦁','🐺','🌊','🧠']

export function CharacterPage() {
  const { profile, fetchProfile, user } = useAuthStore()
  const { stats, categories } = useGameStore()
  const { data: completions = [] } = useRecentCompletions(30)
  const [showSettings, setShowSettings] = useState(false)
  const [newUsername, setNewUsername] = useState(profile?.username ?? '')
  const [newEmoji, setNewEmoji] = useState(profile?.avatar_emoji ?? '⚔️')
  const [saving, setSaving] = useState(false)

  const overallLevel = getOverallLevel(stats)
  const rank         = getRankTitle(overallLevel)
  const totalXpAll   = stats.reduce((sum, s) => sum + s.total_xp_earned, 0)
  const maxStreak    = Math.max(0, ...stats.map((s) => s.streak_days))

  // fullMark fixed at 10 — aligns with the ~3-year progression goal
  const radarData = stats.map((s) => {
    const cat = categories.find((c) => c.id === s.category_id)
    return { category: cat?.name ?? s.category_id, level: s.level, fullMark: 10 }
  })

  const handleSave = async () => {
    if (!user || !newUsername.trim()) return
    setSaving(true)
    const { error } = await supabase.from('profiles')
      .update({ username: newUsername.trim(), avatar_emoji: newEmoji } as any).eq('id', user.id)
    if (!error) { await fetchProfile(user.id); showToast('Профиль обновлён!', 'success'); setShowSettings(false) }
    else showToast('Ошибка при сохранении', 'error')
    setSaving(false)
  }

  return (
    <div className="px-4 pt-10 max-w-lg mx-auto pb-nav">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--color-text)' }}>Персонаж</h1>
        <button onClick={() => setShowSettings(true)} className="btn-ghost"><Settings size={16} /></button>
      </div>

      {/* Character card */}
      <motion.div className="card p-5 mb-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0"
            style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border-md)' }}>
            {profile?.avatar_emoji ?? '⚔️'}
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--color-text)' }}>
              {profile?.username ?? 'Герой'}
            </h2>
            <p className="text-sm font-bold text-gradient">{rank}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md"
                style={{ background: 'var(--color-accent-dim)', color: 'var(--color-accent-dark)', border: '1px solid var(--color-accent-border)' }}>
                LVL {overallLevel}
              </span>
              <span className="text-[11px] text-muted">{totalXpAll.toLocaleString()} XP</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-5 pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <MiniStat icon={<Trophy size={13}/>} value={overallLevel} label="Уровень"  color="var(--color-accent)" />
          <MiniStat icon={<Flame size={13}/>}  value={maxStreak}    label="Серия"    color="#ea580c" />
          <MiniStat icon={<Zap size={13}/>}    value={completions.length} label="Задач/30д" color="var(--color-green)" />
        </div>
      </motion.div>

      {/* Radar */}
      {stats.length > 0 && (
        <motion.div className="card p-4 mb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-3">Паутина характеристик</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
                <PolarGrid stroke="var(--color-border)" />
                <PolarAngleAxis dataKey="category" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} />
                <Radar name="Level" dataKey="level" stroke="var(--color-accent)" fill="var(--color-accent)" fillOpacity={0.12} strokeWidth={1.5} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {/* Category stats */}
      <div className="space-y-2 mb-5">
        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">Характеристики</p>
        {stats.map((stat, i) => {
          const cat = categories.find((c) => c.id === stat.category_id)
          if (!cat) return null
          return (
            <motion.div key={stat.id} className="card p-4"
              initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                  style={{ background: `${cat.color}10`, border: `1px solid ${cat.color}20` }}>
                  {cat.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{cat.name}</span>
                    <span className="font-mono text-sm font-bold" style={{ color: cat.color }}>LVL {stat.level}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-muted mt-0.5">
                    <span>{stat.total_xp_earned.toLocaleString()} XP</span>
                    {stat.streak_days > 0 && (
                      <span className="flex items-center gap-0.5" style={{ color: '#ea580c' }}>
                        <Flame size={10} />{stat.streak_days}д
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <XpBar currentXp={stat.current_xp} level={stat.level} color={cat.color} size="md" />
            </motion.div>
          )
        })}
      </div>

      {/* Recent */}
      {completions.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">Последние выполнения</p>
          {completions.slice(0, 6).map((c) => {
            const task = (c as any).task
            const cat  = task?.category
            return (
              <div key={c.id} className="card flex items-center gap-3 px-3.5 py-2.5">
                <span className="text-sm">{cat?.icon ?? '📌'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate" style={{ color: 'var(--color-text)' }}>{task?.name ?? 'Задача'}</p>
                  <p className="text-[11px] text-muted">{format(new Date(c.completed_at), 'd MMM, HH:mm', { locale: ru })}</p>
                </div>
                <span className="text-xs font-mono font-bold" style={{ color: 'var(--color-accent)' }}>+{c.xp_gained}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Settings modal */}
      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="Настройки профиля">
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-muted mb-1.5">Имя героя</label>
            <input className="input-field" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-muted mb-2">Аватар</label>
            <div className="grid grid-cols-5 gap-2">
              {EMOJI_OPTIONS.map((emoji) => (
                <button key={emoji} type="button" onClick={() => setNewEmoji(emoji)}
                  className="text-xl h-10 rounded-xl flex items-center justify-center transition-all"
                  style={newEmoji === emoji
                    ? { background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent-border)', transform: 'scale(1.08)' }
                    : { background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }
                  }>
                  {emoji}
                </button>
              ))}
            </div>
          </div>
          <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Сохранить'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

function MiniStat({ icon, value, label, color }: { icon: React.ReactNode; value: number; label: string; color: string }) {
  return (
    <div className="text-center">
      <div className="flex justify-center mb-1" style={{ color }}>{icon}</div>
      <div className="text-lg font-black font-mono" style={{ color }}>{value}</div>
      <div className="text-[10px] text-muted">{label}</div>
    </div>
  )
}
