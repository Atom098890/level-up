import type { ReactNode } from 'react'
import { BottomNav } from './BottomNav'
import { ToastContainer } from '../ui/Toast'
import { LevelUpOverlay } from '../character/LevelUpOverlay'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-dvh" style={{ background: 'var(--color-bg)' }}>
      <main>{children}</main>
      <BottomNav />
      <ToastContainer />
      <LevelUpOverlay />
    </div>
  )
}
