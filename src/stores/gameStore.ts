import { create } from 'zustand'
import type { UserCategoryStats, Category, LevelUpEvent } from '../types'
import { supabase } from '../lib/supabase'
import { calculateDecay, calculateStreak, xpForLevel, shouldApplyDecay } from '../lib/xp'

interface GameState {
  stats: UserCategoryStats[]
  categories: Category[]
  levelUpEvents: LevelUpEvent[]
  loading: boolean
  fetchCategories: () => Promise<void>
  fetchStats: (userId: string) => Promise<void>
  addXp: (userId: string, categoryId: string, amount: number, reason: string) => Promise<void>
  clearLevelUpEvents: () => void
  applyDecayIfNeeded: (userId: string) => Promise<void>
}

export const useGameStore = create<GameState>((set, get) => ({
  stats: [],
  categories: [],
  levelUpEvents: [],
  loading: false,

  fetchCategories: async () => {
    const { data } = await supabase.from('categories').select('*').order('sort_order')
    if (data) set({ categories: data as Category[] })
  },

  fetchStats: async (userId) => {
    set({ loading: true })
    const { data } = await supabase
      .from('user_category_stats')
      .select('*, category:categories(*)')
      .eq('user_id', userId)
      .order('category_id')

    if (data) set({ stats: data as UserCategoryStats[] })
    set({ loading: false })
  },

  addXp: async (userId, categoryId, amount, reason) => {
    const { stats } = get()
    const stat = stats.find((s) => s.category_id === categoryId)
    if (!stat) return

    const prevLevel = stat.level
    let newLevel = stat.level
    let newCurrentXp = stat.current_xp + amount

    if (amount > 0) {
      // Check for level ups
      while (newCurrentXp >= xpForLevel(newLevel)) {
        newCurrentXp -= xpForLevel(newLevel)
        newLevel++
      }
    } else {
      // XP loss (decay) — can cause level down, min level 1
      while (newCurrentXp < 0 && newLevel > 1) {
        newLevel--
        newCurrentXp += xpForLevel(newLevel)
      }
      newCurrentXp = Math.max(0, newCurrentXp)
    }

    // total_xp_earned is a lifetime counter — only increases
    const newTotalXp = amount > 0 ? stat.total_xp_earned + amount : stat.total_xp_earned

    const today = new Date().toISOString().split('T')[0]
    const streakResult = calculateStreak(stat.last_activity_date)
    let newStreak = stat.streak_days

    if (amount > 0) {
      // Task completed: update streak
      if (streakResult === 1) newStreak = stat.streak_days + 1
      else if (streakResult === -1) newStreak = 1
      // streakResult === 0 means already active today, no change
    } else {
      // Decay: if streak was broken, reset it
      if (streakResult === -1) newStreak = 0
    }

    const { error } = await supabase
      .from('user_category_stats')
      .update({
        current_xp: newCurrentXp,
        level: newLevel,
        total_xp_earned: newTotalXp,
        streak_days: newStreak,
        last_activity_date: amount > 0 ? today : stat.last_activity_date,
      } as any)
      .eq('user_id', userId)
      .eq('category_id', categoryId)

    if (!error) {
      await supabase.from('xp_transactions').insert({
        user_id: userId,
        category_id: categoryId,
        amount,
        reason,
      } as any)

      set((state) => ({
        stats: state.stats.map((s) =>
          s.category_id === categoryId
            ? { ...s, current_xp: newCurrentXp, level: newLevel, total_xp_earned: newTotalXp, streak_days: newStreak }
            : s
        ),
      }))

      if (newLevel > prevLevel) {
        set((state) => ({
          levelUpEvents: [
            ...state.levelUpEvents,
            { categoryId: categoryId as any, newLevel, xpGained: amount },
          ],
        }))
      }
    }
  },

  clearLevelUpEvents: () => set({ levelUpEvents: [] }),

  applyDecayIfNeeded: async (userId) => {
    const { stats } = get()
    const today = new Date()

    for (const stat of stats) {
      if (shouldApplyDecay(stat.last_activity_date)) {
        const decay = calculateDecay(stat.current_xp, stat.last_activity_date, today)
        if (decay > 0) {
          await get().addXp(userId, stat.category_id, -decay, 'decay')
        }
      }
    }
  },
}))
