export type CategoryId = 'mind' | 'strength' | 'health' | 'charisma'

export interface Category {
  id: CategoryId
  name: string
  icon: string
  color: string
  description: string
  sort_order: number
}

export interface DifficultyLinear {
  type: 'linear'
  multiplier: number
}

export interface DifficultyStep {
  type: 'step'
  steps: number[]
}

export type DifficultyСurve = DifficultyLinear | DifficultyStep

export interface Task {
  id: string
  user_id: string | null
  category_id: CategoryId
  category?: Category
  name: string
  description: string | null
  base_xp: number
  difficulty_curve: DifficultyСurve
  unit: string | null
  base_requirement: number | null
  is_default: boolean
  is_active: boolean
  created_at: string
}

export interface UserTask {
  id: string
  user_id: string
  task_id: string
  task?: Task
  is_enabled: boolean
  created_at: string
}

export interface UserCategoryStats {
  id: string
  user_id: string
  category_id: CategoryId
  category?: Category
  current_xp: number
  level: number
  total_xp_earned: number
  streak_days: number
  last_activity_date: string | null
  updated_at: string
}

export interface TaskCompletion {
  id: string
  user_id: string
  task_id: string
  task?: Task
  completed_at: string
  xp_gained: number
  streak_multiplier: number
  actual_value: number | null
  notes: string | null
}

export interface XpTransaction {
  id: string
  user_id: string
  category_id: CategoryId
  amount: number
  reason: 'task_complete' | 'streak_bonus' | 'decay' | 'level_up'
  created_at: string
}

export interface AiInsight {
  id: string
  user_id: string
  content: string
  insight_type: 'weekly' | 'achievement' | 'recommendation'
  created_at: string
}

export interface Profile {
  id: string
  username: string
  avatar_emoji: string
  bio: string | null
  created_at: string
  updated_at: string
}

// Computed/derived types
export interface CharacterStats {
  totalLevel: number
  totalXp: number
  overallRank: string
  categoryStats: UserCategoryStats[]
}

export interface TaskWithProgress extends Task {
  requiredValue: number
  currentXp: number
  completedToday: boolean
  completionsCount: number
}

export interface LevelUpEvent {
  categoryId: CategoryId
  newLevel: number
  xpGained: number
}
