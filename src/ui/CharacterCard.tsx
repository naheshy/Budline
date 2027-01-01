import { useState } from 'react'
import { getCharacter } from '../data/characters'
import { canUseAbility } from '../game/abilities'
import type { GameAction, GameState, PlayerState } from '../game/types'
import { haptic } from '../telegram/webapp'
import { RisoPortrait } from './RisoPortrait'

/** Компактная карточка активного персонажа: раскрывается и даёт кнопку умения. */
export function CharacterCard({
  state,
  player,
  dispatch,
}: {
  state: GameState
  player: PlayerState
  dispatch: (action: GameAction) => void
}) {
  const [open, setOpen] = useState(false)
  const character = getCharacter(player.characterId)
  if (!character) {
    return null
  }
  const ready = !player.isAi && canUseAbility(state)

  return (
    <article className={open ? 'active-hero is-open' : 'active-hero'}>
      <button
        type="button"
        className="active-hero-toggle"
        onClick={() => {
          haptic('select')
          setOpen((value) => !value)
        }}
      >
        <RisoPortrait seed={character.portrait} clanId={character.clanId} size={48} />
        <span>
          <b>{character.name}</b>
          <em>{character.role}</em>
        </span>
        <span className="active-hero-more">{open ? 'Свернуть' : 'Карточка'}</span>
      </button>
      {open ? (
        <div className="active-hero-body">
          <p>{character.quote}</p>
          <p>
            мантра {character.stats.mantra} · печать {character.stats.seal} · путь{' '}
            {character.stats.path} · защита {character.stats.defense}
          </p>
          <p>
            <strong>{character.abilityName}.</strong> {character.abilityText}
          </p>
        </div>
      ) : null}
      <button
        type="button"
        className="btn saffron"
        disabled={!ready}
        onClick={() => {
          haptic('medium')
          dispatch({ type: 'USE_ABILITY' })
        }}
      >
        {player.abilityUsed ? 'Умение уже звучало' : character.abilityName}
      </button>
    </article>
  )
}
