import type { TelegramWebApp } from './types'

const PAPER = '#efe6d2'
const CINNABAR = '#c4332a'
const INK = '#1a1612'

/** true, только если страница открыта внутри Telegram. */
export function isTelegram(): boolean {
  return Boolean(window.Telegram?.WebApp)
}

export function getWebApp(): TelegramWebApp | null {
  return window.Telegram?.WebApp ?? null
}

/**
 * Поднимает Mini App. В обычном браузере ничего не делает —
 * разработка идёт без клиента Telegram.
 */
export function initTelegram(): TelegramWebApp | null {
  const tg = getWebApp()
  if (!tg) {
    document.documentElement.dataset.runtime = 'browser'
    return null
  }

  document.documentElement.dataset.runtime = 'telegram'
  tg.ready()
  tg.expand()
  tg.disableVerticalSwipes?.()
  tg.setHeaderColor?.(PAPER)
  tg.setBackgroundColor?.(PAPER)

  // Тему Telegram кладём в CSS-переменные, но палитра ризографа остаётся своей.
  const root = document.documentElement
  const theme = tg.themeParams ?? {}
  if (theme.bg_color) root.style.setProperty('--tg-theme-bg-color', theme.bg_color)
  if (theme.text_color) root.style.setProperty('--tg-theme-text-color', theme.text_color)
  if (theme.button_color) root.style.setProperty('--tg-theme-button-color', theme.button_color)
  root.style.setProperty('--tg-header', PAPER)
  root.style.setProperty('--tg-button', CINNABAR)
  root.style.setProperty('--tg-ink', INK)
  return tg
}

export function haptic(
  kind: 'select' | 'light' | 'medium' | 'success' | 'error' = 'light',
): void {
  const hapticApi = getWebApp()?.HapticFeedback
  if (!hapticApi) {
    return
  }
  if (kind === 'select') {
    hapticApi.selectionChanged()
    return
  }
  if (kind === 'success' || kind === 'error') {
    hapticApi.notificationOccurred(kind)
    return
  }
  hapticApi.impactOccurred(kind)
}

/** Главная кнопка Telegram. Вне клиента вызывающий код рисует свою кнопку. */
export function syncMainButton(options: {
  visible: boolean
  text: string
  enabled: boolean
  onClick: () => void
}): () => void {
  const button = getWebApp()?.MainButton
  if (!button) {
    return () => undefined
  }
  const handler = () => options.onClick()
  button.setText(options.text)
  button.setParams?.({
    text: options.text,
    color: CINNABAR,
    text_color: '#fff8ea',
    is_visible: options.visible,
    is_active: options.enabled,
  })
  if (options.visible) {
    button.show()
    if (options.enabled) button.enable()
    else button.disable()
  } else {
    button.hide()
  }
  button.onClick(handler)
  return () => {
    button.offClick(handler)
    button.hide()
  }
}

export function syncBackButton(options: {
  visible: boolean
  onClick: () => void
}): () => void {
  const button = getWebApp()?.BackButton
  if (!button) {
    return () => undefined
  }
  const handler = () => options.onClick()
  if (options.visible) button.show()
  else button.hide()
  button.onClick(handler)
  return () => {
    button.offClick(handler)
    button.hide()
  }
}
