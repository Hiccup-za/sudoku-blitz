import { loadTheme, resolveTheme, saveTheme, type ThemePreference } from './game/persist'
import { browserStore } from './game/storage'

export function applyTheme(preference: ThemePreference): 'light' | 'dark' {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const resolved = resolveTheme(preference, prefersDark)
  document.documentElement.dataset.theme = resolved
  document.documentElement.dataset.themePref = preference
  document.documentElement.style.colorScheme = resolved
  return resolved
}

export function initTheme(): ThemePreference {
  const preference = loadTheme(browserStore())
  applyTheme(preference)
  return preference
}

export function persistTheme(preference: ThemePreference): void {
  saveTheme(browserStore(), preference)
  applyTheme(preference)
}

export function watchSystemTheme(getPreference: () => ThemePreference): () => void {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    if (getPreference() === 'system') applyTheme('system')
  }
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
