import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../components/ui/Toast'
import { Eye, EyeOff } from 'lucide-react'

type Mode = 'login' | 'register'

export function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'register') {
        if (username.trim().length < 3) { showToast('Имя минимум 3 символа', 'error'); return }
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { username: username.trim() } },
        })
        if (error) throw error
        showToast('Добро пожаловать, герой!', 'success')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err: any) {
      const msg = err.message?.includes('Invalid login') ? 'Неверный email или пароль'
        : err.message?.includes('already registered') ? 'Email уже зарегистрирован'
        : err.message ?? 'Произошла ошибка'
      showToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 py-12 bg-dots"
      style={{ background: 'var(--color-bg)' }}
    >
      <motion.div
        className="w-full max-w-sm"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Logo */}
        <div className="mb-9">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-base font-black"
              style={{
                background: 'var(--color-accent)',
                color: '#fff',
                boxShadow: '0 2px 12px rgba(245,158,11,0.35)',
              }}
            >
              ⚡
            </div>
            <span
              className="text-xl font-black tracking-tight"
              style={{ color: 'var(--color-text)' }}
            >
              Level Up
            </span>
          </div>
          <p className="text-sm text-muted">
            {mode === 'login' ? 'Войди и продолжи прокачку' : 'Создай героя и начни путь'}
          </p>
        </div>

        {/* Card */}
        <div className="card p-5 space-y-4">
          {/* Tabs */}
          <div
            className="flex rounded-lg p-0.5 gap-0.5"
            style={{ background: 'var(--color-surface-2)' }}
          >
            {(['login', 'register'] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="flex-1 py-1.5 rounded-md text-sm font-semibold transition-all duration-200"
                style={
                  mode === m
                    ? { background: 'var(--color-surface-1)', color: 'var(--color-text)', boxShadow: '0 1px 3px rgba(28,25,23,0.08)' }
                    : { color: 'var(--color-muted)' }
                }
              >
                {m === 'login' ? 'Войти' : 'Регистрация'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <AnimatePresence mode="wait">
              {mode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs text-muted mb-1.5 font-medium">Имя героя</label>
                  <input
                    type="text"
                    placeholder="Имя персонажа..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="input-field"
                    required={mode === 'register'}
                    autoComplete="username"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-xs text-muted mb-1.5 font-medium">Email</label>
              <input
                type="email" placeholder="hero@example.com" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field" required autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-xs text-muted mb-1.5 font-medium">Пароль</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} placeholder="••••••••" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field" style={{ paddingRight: '2.5rem' }}
                  required minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-1">
              {loading
                ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : mode === 'login' ? 'Войти' : 'Создать персонажа'
              }
            </button>
          </form>
        </div>

        {/* Categories preview */}
        <div className="mt-7">
          <p className="text-xs text-muted text-center mb-3">4 характеристики для прокачки</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: '🧠', name: 'Разум',    color: '#2563eb', desc: 'Обучение, чтение, медитация' },
              { icon: '💪', name: 'Сила',     color: '#db2777', desc: 'Тренировки, спорт, тело' },
              { icon: '❤️', name: 'Здоровье', color: '#059669', desc: 'Сон, питание, восстановление' },
              { icon: '✨', name: 'Харизма',  color: '#d97706', desc: 'Общение, уверенность' },
            ].map((cat) => (
              <div
                key={cat.name}
                className="flex items-center gap-2.5 p-3 rounded-xl"
                style={{ background: 'var(--color-surface-1)', border: '1px solid var(--color-border)' }}
              >
                <span className="text-base">{cat.icon}</span>
                <div>
                  <p className="text-xs font-semibold" style={{ color: cat.color }}>{cat.name}</p>
                  <p className="text-[10px] text-muted leading-tight">{cat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
