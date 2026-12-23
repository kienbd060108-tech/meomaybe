import type { Widget } from '../lib/gen/Widget'
import { call } from '../lib/api'
import { habit, pomodoroStep, todos, toggleDay } from '../faces/kit/facts'

/** Runs the `data-act="verb n"` a pressed drawing carries. */
export function press(e: Event, w: Widget, set: (p: Record<string, any>) => void) {
  const [verb, arg] = (e.target as Element).closest('[data-act]')?.getAttribute('data-act')?.split(' ') ?? []
  if (verb === 'media') void call('media_key', { do: arg }).catch(() => {})
  else if (verb === 'todo') set({ items: todos(w).map((t, i) => i === +arg ? { ...t, done: !t.done } : { ...t }) })
  else if (verb === 'habit') set(toggleDay(w, habit(w, 28).days[27 - +arg].key))
  else if (verb === 'pomodoro') set(pomodoroStep(w.props))
}
