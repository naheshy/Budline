import { CLANS } from '../data/clans'
import type { ClanId, GameMode } from '../game/types'
import { haptic } from '../telegram/webapp'
import { RisoTitle } from './Riso'

interface Props {
  selected: ClanId | null
  mode: GameMode
  onSelect: (id: ClanId) => void
  onMode: (mode: GameMode) => void
  onStart: () => void
}

/** Экран 1: пять карточек кланов и кнопка начала обета. */
export function ClanSelect({
  selected,
  mode,
  onSelect,
  onMode,
  onStart,
}: Props) {
  return (
    <section className="screen clan-screen">
      <header className="hero">
        <p className="eyebrow">настольная игра · mini app</p>
        <RisoTitle text="Жёлтый обет" />
        <p className="lead">
          Выберите клан и выйдите на тропу. Чёрный прообраз Бхайравы явится
          картой — его вяжут печатями и запирают песней-мантрой.
        </p>
      </header>

      <div className="mode-row" role="group" aria-label="Режим партии">
        <button
          type="button"
          className={mode === 'ai' ? 'chip is-on' : 'chip'}
          onClick={() => {
            haptic('select')
            onMode('ai')
          }}
        >
          Против соперника
        </button>
        <button
          type="button"
          className={mode === 'hotseat' ? 'chip is-on' : 'chip'}
          onClick={() => {
            haptic('select')
            onMode('hotseat')
          }}
        >
          Вдвоём на одном экране
        </button>
      </div>

      <div className="clan-list">
        {CLANS.map((clan) => {
          const active = selected === clan.id
          return (
            <button
              key={clan.id}
              type="button"
              className={active ? 'clan-card is-on' : 'clan-card'}
              onClick={() => {
                haptic('select')
                onSelect(clan.id)
              }}
            >
              <span className="clan-mark" aria-hidden="true">
                {clan.name.slice(0, 1)}
              </span>
              <span className="clan-body">
                <span className="clan-name" data-text={clan.name}>
                  {clan.name}
                </span>
                <span className="clan-school">{clan.school}</span>
                <span className="clan-desc">{clan.description}</span>
                <span className="clan-mech">
                  <strong>{clan.mechanicTitle}.</strong> {clan.mechanicText}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="sticky-actions">
        <button
          type="button"
          className="btn primary"
          disabled={!selected}
          onClick={() => {
            haptic('medium')
            onStart()
          }}
        >
          Начать игру
        </button>
      </div>
    </section>
  )
}
