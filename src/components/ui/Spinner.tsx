export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'w-4 h-4 border-2', md: 'w-8 h-8 border-2', lg: 'w-12 h-12 border-[3px]' }
  return (
    <div
      className={`${sizes[size]} rounded-full animate-spin`}
      style={{ borderColor: 'var(--color-border-md)', borderTopColor: 'var(--color-accent)' }}
    />
  )
}

export function FullPageSpinner() {
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'var(--color-bg)' }}>
      <div className="text-center space-y-4">
        <Spinner size="lg" />
        <p className="text-sm text-muted animate-pulse">Загрузка...</p>
      </div>
    </div>
  )
}
