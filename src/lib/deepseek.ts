import type { UserCategoryStats, TaskCompletion, Category } from '../types'
import { getRankTitle } from './xp'

const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY as string
const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/v1'

interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

async function chat(messages: DeepSeekMessage[]): Promise<string> {
  if (!DEEPSEEK_API_KEY) {
    throw new Error('DeepSeek API key не настроен. Добавь VITE_DEEPSEEK_API_KEY в .env')
  }

  const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`DeepSeek API ошибка: ${err}`)
  }

  const data = await response.json()
  return data.choices[0].message.content as string
}

export interface AnalyticsInput {
  stats: UserCategoryStats[]
  categories: Category[]
  completions: TaskCompletion[]
  username: string
}

export async function generateWeeklyInsight(input: AnalyticsInput): Promise<string> {
  const { stats, categories, completions, username } = input

  const statsText = stats
    .map((s) => {
      const cat = categories.find((c) => c.id === s.category_id)
      return `${cat?.name ?? s.category_id}: Уровень ${s.level}, XP ${s.current_xp}, Серия ${s.streak_days} дней`
    })
    .join('\n')

  const completionsByDay = completions.reduce(
    (acc, c) => {
      const day = new Date(c.completed_at).toLocaleDateString('ru-RU', { weekday: 'long' })
      acc[day] = (acc[day] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const activityText = Object.entries(completionsByDay)
    .map(([day, count]) => `${day}: ${count} задач`)
    .join(', ')

  const totalXpEarned = completions.reduce((sum, c) => sum + c.xp_gained, 0)
  const overallLevel = Math.floor(stats.reduce((sum, s) => sum + s.level, 0) / (stats.length || 1))
  const rank = getRankTitle(overallLevel)

  const messages: DeepSeekMessage[] = [
    {
      role: 'system',
      content: `Ты — личный AI-тренер и наставник в приложении саморазвития "Level Up".
Твоя задача — давать персонализированный, мотивирующий и конкретный анализ прогресса.
Пиши на русском языке. Будь кратким, конкретным и вдохновляющим.
Используй RPG-метафоры (уровни, прокачка, квесты). Структурируй ответ с эмодзи.`,
    },
    {
      role: 'user',
      content: `Проанализируй мой прогресс за последние 7 дней:

Персонаж: ${username} (${rank}, уровень ${overallLevel})

Статистика по категориям:
${statsText}

Активность по дням:
${activityText || 'Нет данных'}

Всего XP заработано за неделю: ${totalXpEarned}
Всего выполнено задач: ${completions.length}

Дай:
1. 📊 Краткий анализ прогресса (2-3 предложения)
2. 💪 Главное достижение недели
3. ⚠️ Слабое место которое нужно прокачать
4. 🎯 3 конкретных совета на следующую неделю
5. 💬 Мотивирующее напутствие`,
    },
  ]

  return chat(messages)
}

export async function generateTaskRecommendation(
  stats: UserCategoryStats[],
  categories: Category[],
  username: string
): Promise<string> {
  const weakestCategory = [...stats].sort((a, b) => a.level - b.level)[0]
  const catName = categories.find((c) => c.id === weakestCategory?.category_id)?.name ?? 'Неизвестно'

  const messages: DeepSeekMessage[] = [
    {
      role: 'system',
      content: 'Ты AI-тренер в приложении саморазвития. Давай конкретные, выполнимые рекомендации. Пиши кратко, на русском, с эмодзи.',
    },
    {
      role: 'user',
      content: `Герой ${username} хочет совет. Самая слабая категория: ${catName} (уровень ${weakestCategory?.level ?? 1}).

Дай 3 конкретных задачи которые помогут прокачать эту категорию на этой неделе. Для каждой задачи укажи:
- Название
- Почему это поможет
- Сколько примерно делать (время/повторения)

Будь конкретным и реалистичным.`,
    },
  ]

  return chat(messages)
}

export async function generateAchievementComment(
  achievement: string,
  categoryName: string,
  newLevel: number
): Promise<string> {
  const messages: DeepSeekMessage[] = [
    {
      role: 'system',
      content: 'Ты восторженный наставник в RPG игре саморазвития. Кратко и пафосно поздравляй с достижениями. 1-2 предложения максимум. Используй эмодзи.',
    },
    {
      role: 'user',
      content: `Игрок достиг уровня ${newLevel} в категории "${categoryName}" после: ${achievement}. Поздравь их!`,
    },
  ]

  return chat(messages)
}
