import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { supabase } from './lib/supabase'
import { useAuthStore } from './stores/authStore'
import { useGameStore } from './stores/gameStore'
import { AppLayout } from './components/layout/AppLayout'
import { AuthPage } from './pages/Auth/AuthPage'
import { DashboardPage } from './pages/Dashboard/DashboardPage'
import { TasksPage } from './pages/Tasks/TasksPage'
import { CharacterPage } from './pages/Character/CharacterPage'
import { AnalyticsPage } from './pages/Analytics/AnalyticsPage'
import { FullPageSpinner } from './components/ui/Spinner'
import { ToastContainer } from './components/ui/Toast'

const qc = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 1,
    },
  },
})

function AppContent() {
  const { user, session, setSession, fetchProfile, initialized } = useAuthStore()
  const { fetchCategories, fetchStats, applyDecayIfNeeded } = useGameStore()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      useAuthStore.setState({ initialized: true })
      if (session?.user) {
        fetchProfile(session.user.id)
        fetchCategories()
        fetchStats(session.user.id)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      useAuthStore.setState({ initialized: true })
      if (session?.user) {
        fetchProfile(session.user.id)
        fetchCategories()
        fetchStats(session.user.id)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Apply decay daily on load
  useEffect(() => {
    if (user) {
      applyDecayIfNeeded(user.id)
    }
  }, [user?.id])

  if (!initialized) return <FullPageSpinner />

  if (!user) {
    return (
      <>
        <AuthPage />
        <ToastContainer />
      </>
    )
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/character" element={<CharacterPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
