import { AnimatePresence, motion } from 'framer-motion'
import { useGameStore } from '../../stores/gameStore'
import { useEffect } from 'react'
import { getRankTitle } from '../../lib/xp'

export function LevelUpOverlay() {
  const { levelUpEvents, clearLevelUpEvents, categories } = useGameStore()
  const event = levelUpEvents[0]

  useEffect(() => {
    if (event) {
      const timer = setTimeout(() => clearLevelUpEvents(), 3000)
      return () => clearTimeout(timer)
    }
  }, [event, clearLevelUpEvents])

  if (!event) return null
  const category = categories.find((c) => c.id === event.categoryId)

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(250,250,249,0.88)', backdropFilter: 'blur(8px)' }}
          />
          <motion.div
            className="relative text-center space-y-4 px-8 max-w-xs"
            initial={{ scale: 0.75, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.88, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          >
            <motion.div
              className="text-6xl"
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 0.45, delay: 0.12 }}
            >
              {category?.icon ?? '⚡'}
            </motion.div>

            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-muted mb-2">
                Новый уровень
              </p>
              <div
                className="text-7xl font-black font-mono text-gradient"
                style={{ lineHeight: 1 }}
              >
                {event.newLevel}
              </div>
              <p className="text-sm text-muted mt-2">{category?.name}</p>
              <p
                className="text-sm font-bold mt-1"
                style={{ color: category?.color ?? 'var(--color-accent)' }}
              >
                {getRankTitle(event.newLevel)}
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
              style={{ background: 'var(--color-gold-dim)', color: 'var(--color-accent)' }}
            >
              +{event.xpGained} XP
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
