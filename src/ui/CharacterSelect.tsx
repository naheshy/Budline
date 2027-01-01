import { useState } from 'react'
import { charactersOf } from '../data/characters'
import { CLANS } from '../data/clans'
import type { CharacterDefinition, ClanId, GameMode } from '../game/types'
import { haptic } from '../telegram/webapp'
import { RisoPortrait } from './RisoPortrait'
import { RisoTitle } from './Riso'

interface Props {
  selectedId: string | null
  mode: GameMode
  onSelect: (character: CharacterDefinition) => void
  onMode: (mode: GameMode) => void
  onStart: () => void
}

/** Первый экран: персонажи, сгруппированные по линиям передачи. */
export function CharacterSelect({
  selectedId,
  mode,
  onSelect,
  onMode,
  onStart,
}: Props) {
  const [lineage, setLineage] = useState<ClanId | 'all'>('all')
  const groups = CLANS.filter((clan) => lineage === 'all' || clan.id === lineage)

  return (
    <section className="screen clan-screen character-screen">
      <header className="hero">
        <p className="eyebrow">настольная игра · mini app</p>
        <RisoTitle text="Жёлтый обет" />
        <p className="lead">
          Выберите персонажа. Линия сама задаст клан и его правило. Чёрный
          прообраз Бхайравы явится картой — его вяжут печатями и запирают
          песней-мантрой.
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

      <div className="lineage-tabs" role="tablist" aria-label="Линии передачи">
        <button
          type="button"
          className={lineage === 'all' ? 'chip is-on' : 'chip'}
          onClick={() => {
            haptic('select')
            setLineage('all')
          }}
        >
          Все · 15
        </button>
        {CLANS.map((clan) => {
          const count = charactersOf(clan.id).length
          return (
            <button
              key={clan.id}
              type="button"
              className={lineage === clan.id ? 'chip is-on' : 'chip'}
              onClick={() => {
                haptic('select')
                setLineage(clan.id)
              }}
            >
              {clan.name} · {count}
            </button>
          )
        })}
      </div>

      <div className="clan-list">
        {groups.map((clan) => {
          const roster = charactersOf(clan.id)
          return (
            <section key={clan.id} className="lineage-block">
              <header className="lineage-head">
                <span className="clan-name" data-text={clan.name}>
                  {clan.name}
                </span>
                <span className="lineage-count">{roster.length} персонажа</span>
                <span className="clan-school">{clan.school}</span>
                <span className="clan-mech">
                  <strong>{clan.mechanicTitle}.</strong> {clan.mechanicText}
                </span>
              </header>
              {roster.map((character) => {
                const active = selectedId === character.id
                return (
                  <button
                    key={character.id}
                    type="button"
                    className={active ? 'hero-card is-on' : 'hero-card'}
                    onClick={() => {
                      haptic('select')
                      onSelect(character)
                    }}
                  >
                    <RisoPortrait seed={character.portrait} clanId={character.clanId} />
                    <span className="hero-body">
                      <span className="hero-name" data-text={character.name}>
                        {character.name}
                      </span>
                      <span className="hero-role">{character.role}</span>
                      <span className="hero-quote">{character.quote}</span>
                      <span className="hero-stats">
                        мантра {character.stats.mantra} · печать {character.stats.seal} ·
                        путь {character.stats.path} · защита {character.stats.defense}
                      </span>
                      <span className="hero-ability">
                        <strong>{character.abilityName}.</strong> {character.abilityText}
                      </span>
                    </span>
                  </button>
                )
              })}
            </section>
          )
        })}
      </div>

      <div className="sticky-actions">
        <button
          type="button"
          className="btn primary"
          disabled={!selectedId}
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
