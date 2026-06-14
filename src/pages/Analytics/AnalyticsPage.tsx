import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../../stores/authStore'
import { useGameStore } from '../../stores/gameStore'
import { useRecentCompletions } from '../../hooks/useTasks'
import { generateWeeklyInsight, generateTaskRecommendation } from '../../lib/deepseek'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../components/ui/Toast'
import type { AiInsight } from '../../types'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { format, subDays, isSameDay } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Sparkles, Brain, Zap } from 'lucide-react'

export function AnalyticsPage() {
  const { user, profile } = useAuthStore()
  const { stats, categories } = useGameStore()
  const { data: completions = [] } = useRecentCompletions(30)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiRec, setAiRec] = useState<string | null>(null)

  const { data: insights = [], refetch } = useQuery({
    queryKey: ['ai-insights', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('ai_insights').select('*')
        .eq('user_id', user!.id).order('created_at', { ascending: false }).limit(5)
      return (data ?? []) as AiInsight[]
    },
  })

  const dailyData = Array.from({ length: 14 }, (_, i) => {
    const date = subDays(new Date(), 13 - i)
    const day  = completions.filter((c) => isSameDay(new Date(c.completed_at), date))
    return { date: format(date, 'd MMM', { locale: ru }), xp: day.reduce((s,c) => s+c.xp_gained, 0), count: day.length }
  })

  const categoryData = categories.map((cat) => {
    const xp = completions
      .filter((c) => (c as any).task?.category_id === cat.id)
      .reduce((s,c) => s + c.xp_gained, 0)
    return { ...cat, xp, level: stats.find((s) => s.category_id === cat.id)?.level ?? 1 }
  })

  const totalXpWeek   = dailyData.slice(-7).reduce((s,d) => s+d.xp, 0)
  const totalTasksWeek = dailyData.slice(-7).reduce((s,d) => s+d.count, 0)
  const bestDay       = [...dailyData].sort((a,b) => b.xp-a.xp)[0]

  const handleInsight = async () => {
    if (!user || !profile) return
    setAiLoading(true)
    try {
      const week = completions.filter((c) => new Date(c.completed_at) >= subDays(new Date(), 7))
      const text = await generateWeeklyInsight({ stats, categories, completions: week as any, username: profile.username })
      await supabase.from('ai_insights').insert({ user_id: user.id, content: text, insight_type: 'weekly' } as any)
      refetch(); showToast('Анализ готов!', 'success')
    } catch (e: any) { showToast(e.message ?? 'Ошибка AI', 'error') }
    finally { setAiLoading(false) }
  }

  const handleRec = async () => {
    if (!user || !profile) return
    setAiLoading(true)
    try { setAiRec(await generateTaskRecommendation(stats, categories, profile.username)) }
    catch (e: any) { showToast(e.message ?? 'Ошибка AI', 'error') }
    finally { setAiLoading(false) }
  }

  // Recharts tooltip style
  const tooltipStyle = {
    contentStyle: {
      background: 'var(--color-surface-1)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      fontSize: 12,
      color: 'var(--color-text)',
      boxShadow: '0 4px 12px rgba(28,25,23,0.08)',
    },
    labelStyle: { color: 'var(--color-muted)' },
    itemStyle: { color: 'var(--color-accent)' },
  }

  return (
    <div className="px-4 pt-10 max-w-lg mx-auto pb-nav">
      <div className="mb-5">
        <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--color-text)' }}>Прогресс</h1>
        <p className="text-xs text-muted mt-0.5">Аналитика и AI-наставник</p>
      </div>

      {/* Week summary */}
      <motion.div className="card p-4 mb-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-3">Эта неделя</p>
        <div className="grid grid-cols-3 gap-3">
          <Metric value={totalXpWeek}   label="XP заработано"   color="var(--color-accent)" />
          <Metric value={totalTasksWeek} label="Задач выполнено" color="var(--color-green)" />
          <Metric value={bestDay?.date ?? '—'} label="Лучший день"  color="#2563eb" isText />
        </div>
      </motion.div>

      {/* XP bar chart */}
      <motion.div className="card p-4 mb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }}>
        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-3">XP за 14 дней</p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyData} margin={{ top: 4, right: 4, bottom: 4, left: -28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: 'var(--color-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fill: 'var(--color-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="xp" fill="var(--color-accent)" radius={[4,4,0,0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Category breakdown */}
      <motion.div className="card p-4 mb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }}>
        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-3">XP по категориям (30 дней)</p>
        <div className="space-y-3">
          {categoryData.sort((a,b) => b.xp-a.xp).map((cat) => {
            const maxXp = Math.max(1, ...categoryData.map((c) => c.xp))
            return (
              <div key={cat.id} className="flex items-center gap-3">
                <span className="text-sm w-5 text-center">{cat.icon}</span>
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-subtle font-medium">{cat.name}</span>
                    <span className="font-mono font-semibold" style={{ color: cat.color }}>+{cat.xp} XP</span>
                  </div>
                  <div className="xp-bar">
                    <motion.div className="h-full rounded-full" style={{ background: cat.color, opacity: 0.7 }}
                      initial={{ width: 0 }} animate={{ width: `${(cat.xp / maxXp) * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.2 }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </motion.div>

      {/* AI section */}
      <motion.div className="space-y-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.16 }}>
        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles size={12} style={{ color: 'var(--color-accent)' }} />
          AI-Наставник
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={handleInsight} disabled={aiLoading}
            className="card-interactive p-4 text-left disabled:opacity-50">
            <Brain size={18} style={{ color: '#2563eb' }} className="mb-2" />
            <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Недельный анализ</p>
            <p className="text-[11px] text-muted mt-0.5">AI оценит прогресс</p>
          </button>
          <button onClick={handleRec} disabled={aiLoading}
            className="card-interactive p-4 text-left disabled:opacity-50">
            <Zap size={18} style={{ color: 'var(--color-accent)' }} className="mb-2" />
            <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Рекомендации</p>
            <p className="text-[11px] text-muted mt-0.5">Что прокачать</p>
          </button>
        </div>

        {aiLoading && (
          <div className="card p-6 text-center">
            <div className="w-7 h-7 rounded-full animate-spin mx-auto mb-3"
              style={{ border: '2px solid var(--color-border)', borderTopColor: 'var(--color-accent)' }} />
            <p className="text-sm text-muted">AI думает...</p>
          </div>
        )}

        {aiRec && (
          <motion.div className="card p-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            style={{ borderColor: 'var(--color-accent-border)' }}>
            <div className="flex items-center gap-2 mb-3">
              <Zap size={13} style={{ color: 'var(--color-accent)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--color-accent-dark)' }}>Рекомендации</span>
            </div>
            <div className="text-sm text-subtle whitespace-pre-wrap leading-relaxed">{aiRec}</div>
          </motion.div>
        )}

        {insights.length > 0 && (
          <div className="space-y-2">
            {insights.map((insight, i) => (
              <motion.div key={insight.id} className="card p-4"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={12} style={{ color: 'var(--color-accent)' }} />
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-accent-dark)' }}>
                      {insight.insight_type === 'weekly' ? 'Недельный анализ' : 'Рекомендация'}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted">{format(new Date(insight.created_at), 'd MMM', { locale: ru })}</span>
                </div>
                <div className="text-sm text-subtle whitespace-pre-wrap leading-relaxed">{insight.content}</div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}

function Metric({ value, label, color, isText }: { value: number | string; label: string; color: string; isText?: boolean }) {
  return (
    <div className="text-center">
      <div className={`font-black font-mono ${isText ? 'text-sm' : 'text-xl'}`} style={{ color }}>{value}</div>
      <div className="text-[10px] text-muted mt-0.5">{label}</div>
    </div>
  )
}
