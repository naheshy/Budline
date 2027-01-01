/** Узкий слепок официального Telegram.WebApp — только то, что нужно каркасу. */
export interface TelegramThemeParams {
  bg_color?: string
  text_color?: string
  hint_color?: string
  button_color?: string
  button_text_color?: string
  secondary_bg_color?: string
  header_bg_color?: string
}

export interface TelegramMainButton {
  setText(text: string): void
  show(): void
  hide(): void
  enable(): void
  disable(): void
  onClick(handler: () => void): void
  offClick(handler: () => void): void
  setParams?(params: {
    text?: string
    color?: string
    text_color?: string
    is_visible?: boolean
    is_active?: boolean
  }): void
}

export interface TelegramBackButton {
  show(): void
  hide(): void
  onClick(handler: () => void): void
  offClick(handler: () => void): void
}

export interface TelegramHaptic {
  impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void
  notificationOccurred(type: 'error' | 'success' | 'warning'): void
  selectionChanged(): void
}

export interface TelegramWebApp {
  ready(): void
  expand(): void
  disableVerticalSwipes?(): void
  setHeaderColor?(color: string): void
  setBackgroundColor?(color: string): void
  themeParams: TelegramThemeParams
  colorScheme?: 'light' | 'dark'
  MainButton: TelegramMainButton
  BackButton: TelegramBackButton
  HapticFeedback: TelegramHaptic
  isExpanded?: boolean
  platform?: string
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp
    }
  }
}

export {}
