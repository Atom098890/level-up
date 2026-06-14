import type { Category } from '../../types'

interface CategoryBadgeProps {
  category: Category
  size?: 'sm' | 'md'
}

export function CategoryBadge({ category, size = 'md' }: CategoryBadgeProps) {
  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1'
  return (
    <span
      className={`tag font-medium ${sizeClasses}`}
      style={{
        color: category.color,
        backgroundColor: `${category.color}18`,
        border: `1px solid ${category.color}30`,
      }}
    >
      <span>{category.icon}</span>
      <span>{category.name}</span>
    </span>
  )
}
