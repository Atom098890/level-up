import { NavLink } from 'react-router-dom'
import { LayoutDashboard, CheckSquare, User, BarChart2 } from 'lucide-react'
import { motion } from 'framer-motion'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Главная' },
  { to: '/tasks', icon: CheckSquare, label: 'Задачи' },
  { to: '/character', icon: User, label: 'Персонаж' },
  { to: '/analytics', icon: BarChart2, label: 'Прогресс' },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {({ isActive }) => (
              <motion.div
                className="flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl"
                whileTap={{ scale: 0.88 }}
                style={isActive ? { background: 'var(--color-accent-dim)' } : {}}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  style={{ color: isActive ? 'var(--color-accent)' : 'var(--color-muted)' }}
                />
                <span
                  className="text-[10px] font-medium"
                  style={{ color: isActive ? 'var(--color-accent)' : 'var(--color-muted)' }}
                >
                  {label}
                </span>
              </motion.div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
