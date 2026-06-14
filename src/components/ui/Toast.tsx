import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { CheckCircle, AlertCircle, Info, Zap } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info' | 'xp'

interface ToastItem {
  id: string
  message: string
  type: ToastType
}

let toastListeners: ((toast: ToastItem) => void)[] = []

export function showToast(message: string, type: ToastType = 'info') {
  const id = Math.random().toString(36).slice(2)
  toastListeners.forEach((fn) => fn({ id, message, type }))
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    const handler = (toast: ToastItem) => {
      setToasts((prev) => [...prev, toast])
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toast.id)), 3500)
    }
    toastListeners.push(handler)
    return () => { toastListeners = toastListeners.filter((fn) => fn !== handler) }
  }, [])

  const icons = {
    success: <CheckCircle size={15} style={{ color: '#059669' }} />,
    error:   <AlertCircle size={15} style={{ color: '#dc2626' }} />,
    info:    <Info        size={15} style={{ color: '#2563eb' }} />,
    xp:      <Zap         size={15} style={{ color: '#f59e0b' }} />,
  }

  return (
    <div
      className="fixed top-4 right-4 z-[100] space-y-2 pointer-events-none"
      style={{ width: '18rem' }}
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.93 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.93 }}
            className="pointer-events-auto px-4 py-3 flex items-center gap-2.5 rounded-xl"
            style={{
              background: 'var(--color-surface-1)',
              border: '1px solid var(--color-border)',
              boxShadow: '0 4px 16px rgba(28,25,23,0.1)',
            }}
          >
            {icons[toast.type]}
            <span className="text-sm" style={{ color: 'var(--color-text)' }}>{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
