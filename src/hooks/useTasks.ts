import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { useGameStore } from '../stores/gameStore'
import { calculateTaskXp } from '../lib/xp'
import { showToast } from '../components/ui/Toast'
import type { Task, TaskCompletion } from '../types'
import { startOfDay, isSameDay } from 'date-fns'

export function useTasks(categoryId?: string) {
  const { user } = useAuthStore()

  return useQuery({
    queryKey: ['tasks', user?.id, categoryId],
    enabled: !!user,
    queryFn: async () => {
      // Fetch IDs of default tasks the user has hidden
      const { data: hiddenData } = await supabase
        .from('user_tasks')
        .select('task_id')
        .eq('user_id', user!.id)
        .eq('is_enabled', false)

      const hiddenIds = new Set((hiddenData ?? []).map((h: any) => h.task_id))

      let query = supabase
        .from('tasks')
        .select('*, category:categories(*)')
        .eq('is_active', true)
        .or(`is_default.eq.true,user_id.eq.${user!.id}`)

      if (categoryId) query = query.eq('category_id', categoryId)

      const { data, error } = await query.order('is_default', { ascending: false })
      if (error) throw error
      return (data as Task[]).filter((t) => !hiddenIds.has(t.id))
    },
  })
}

export function useTodayCompletions() {
  const { user } = useAuthStore()

  return useQuery({
    queryKey: ['completions-today', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const today = startOfDay(new Date()).toISOString()
      const { data, error } = await supabase
        .from('task_completions')
        .select('*, task:tasks(*)')
        .eq('user_id', user!.id)
        .gte('completed_at', today)
        .order('completed_at', { ascending: false })

      if (error) throw error
      return data as TaskCompletion[]
    },
  })
}

export function useRecentCompletions(days = 7) {
  const { user } = useAuthStore()

  return useQuery({
    queryKey: ['completions-recent', user?.id, days],
    enabled: !!user,
    queryFn: async () => {
      const since = new Date()
      since.setDate(since.getDate() - days)
      const { data, error } = await supabase
        .from('task_completions')
        .select('*, task:tasks(*, category:categories(*))')
        .eq('user_id', user!.id)
        .gte('completed_at', since.toISOString())
        .order('completed_at', { ascending: false })

      if (error) throw error
      return data as TaskCompletion[]
    },
  })
}

export function useCompleteTask() {
  const { user } = useAuthStore()
  const { stats, addXp } = useGameStore()
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async ({
      task,
      actualValue,
      notes,
    }: {
      task: Task
      actualValue?: number
      notes?: string
    }) => {
      if (!user) throw new Error('Not authenticated')

      const categoryStat = stats.find((s) => s.category_id === task.category_id)
      const level = categoryStat?.level ?? 1
      const streak = categoryStat?.streak_days ?? 0

      const xpGained = calculateTaskXp(task.base_xp, task.difficulty_curve, level, streak)
      const streakMultiplier = Math.min(2, 1 + streak * 0.05)

      const { error } = await supabase.from('task_completions').insert({
        user_id: user.id,
        task_id: task.id,
        xp_gained: xpGained,
        streak_multiplier: streakMultiplier,
        actual_value: actualValue ?? null,
        notes: notes ?? null,
      })
      if (error) throw error

      await addXp(user.id, task.category_id, xpGained, 'task_complete')
      return { xpGained }
    },
    onSuccess: ({ xpGained }, { task }) => {
      showToast(`+${xpGained} XP за "${task.name}"`, 'xp')
      qc.invalidateQueries({ queryKey: ['completions-today'] })
      qc.invalidateQueries({ queryKey: ['completions-recent'] })
    },
    onError: (err: Error) => {
      showToast(err.message ?? 'Ошибка', 'error')
    },
  })
}

export function useAddCustomTask() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (task: Omit<Task, 'id' | 'created_at' | 'is_default'>) => {
      if (!user) throw new Error('Not authenticated')
      const payload = { ...task, user_id: user.id, is_default: false }
      const { error } = await supabase.from('tasks').insert(payload as any)
      if (error) throw error
    },
    onSuccess: () => {
      showToast('Задача добавлена!', 'success')
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
    onError: (err: Error) => {
      showToast(err.message ?? 'Ошибка при создании задачи', 'error')
    },
  })
}

export function useDeleteTask() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (taskId: string) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', user.id)
      if (error) throw error
    },
    onSuccess: () => {
      showToast('Задача удалена', 'info')
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export function useHideDefaultTask() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (taskId: string) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase
        .from('user_tasks')
        .upsert(
          { user_id: user.id, task_id: taskId, is_enabled: false } as any,
          { onConflict: 'user_id,task_id' }
        )
      if (error) throw error
    },
    onSuccess: () => {
      showToast('Задача скрыта', 'info')
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export function isCompletedToday(taskId: string, completions: TaskCompletion[]): boolean {
  const today = new Date()
  return completions.some(
    (c) => c.task_id === taskId && isSameDay(new Date(c.completed_at), today)
  )
}
