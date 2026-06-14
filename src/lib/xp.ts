import type { DifficultyСurve, UserCategoryStats } from '../types'

// XP needed to reach next level from current level
// Level 1→2: 1000 XP, Level 2→3: 4000 XP, Level 3→4: 9000 XP... (quadratic)
// Designed for ~3 years of consistent use to reach level 10 per category
export function xpForLevel(level: number): number {
  return level * level * 1000
}

// Total XP needed to reach a given level from 0
export function totalXpForLevel(level: number): number {
  let total = 0
  for (let i = 1; i < level; i++) {
    total += xpForLevel(i)
  }
  return total
}

// Calculate level from total XP
export function levelFromTotalXp(totalXp: number): { level: number; currentXp: number; xpToNext: number } {
  let level = 1
  let remaining = totalXp

  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level)
    level++
  }

  return {
    level,
    currentXp: remaining,
    xpToNext: xpForLevel(level),
  }
}

// Progress percentage within current level (0-100)
export function levelProgress(currentXp: number, level: number): number {
  const needed = xpForLevel(level)
  return Math.min(100, Math.round((currentXp / needed) * 100))
}

// Calculate how much XP a task gives at a given category level
export function calculateTaskXp(
  baseXp: number,
  curve: DifficultyСurve,
  categoryLevel: number,
  streakDays: number
): number {
  let xp = baseXp
  if (curve.type === 'linear') {
    xp = Math.round(baseXp * Math.pow(curve.multiplier, categoryLevel - 1))
  }
  // Step curve: XP increases at milestone levels
  if (curve.type === 'step') {
    const idx = Math.min(categoryLevel - 1, curve.steps.length - 1)
    xp = Math.round(baseXp * (1 + idx * 0.1))
  }

  // Streak multiplier: +5% per consecutive day, max 2x
  const streakMultiplier = Math.min(2, 1 + streakDays * 0.05)
  return Math.round(xp * streakMultiplier)
}

// Get required value for a task at a given level
export function getRequiredValue(
  baseRequirement: number | null,
  curve: DifficultyСurve,
  categoryLevel: number
): number | null {
  if (baseRequirement === null) return null

  if (curve.type === 'step') {
    const idx = Math.min(categoryLevel - 1, curve.steps.length - 1)
    return curve.steps[idx]
  }

  if (curve.type === 'linear') {
    return Math.round(baseRequirement * Math.pow(curve.multiplier, categoryLevel - 1))
  }

  return baseRequirement
}

// Calculate XP decay for missed days
export function calculateDecay(
  currentXp: number,
  lastActivityDate: string | null,
  today = new Date()
): number {
  if (!lastActivityDate) return 0

  const last = new Date(lastActivityDate)
  const diffMs = today.getTime() - last.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 1) return 0

  // -5% XP per missed day after the first, max -40%
  const decayPercent = Math.min(0.4, (diffDays - 1) * 0.05)
  return Math.round(currentXp * decayPercent)
}

// Update streak
export function calculateStreak(lastActivityDate: string | null, today = new Date()): number {
  if (!lastActivityDate) return 1

  const last = new Date(lastActivityDate)
  const todayDate = new Date(today.toDateString())
  const lastDate = new Date(last.toDateString())
  const diffMs = todayDate.getTime() - lastDate.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 0  // already active today
  if (diffDays === 1) return 1  // continue streak
  return -1                     // streak broken
}

// Get overall character level from all category stats
// Uses ceil so leveling up any single category immediately reflects in overall level
export function getOverallLevel(stats: UserCategoryStats[]): number {
  if (stats.length === 0) return 1
  const sum = stats.reduce((acc, s) => acc + s.level, 0)
  return Math.ceil(sum / stats.length)
}

// Get rank title based on overall level (tuned for 3-year progression)
export function getRankTitle(level: number): string {
  if (level < 2) return 'Новобранец'
  if (level < 4) return 'Ученик'
  if (level < 6) return 'Искатель'
  if (level < 8) return 'Воин'
  if (level < 10) return 'Герой'
  if (level < 12) return 'Мастер'
  if (level < 15) return 'Легенда'
  return 'Бог'
}

// XP decay check — returns true if decay should be applied
export function shouldApplyDecay(lastActivityDate: string | null): boolean {
  if (!lastActivityDate) return false
  const last = new Date(lastActivityDate)
  const today = new Date()
  const diffMs = today.getTime() - last.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  return diffDays > 1
}
