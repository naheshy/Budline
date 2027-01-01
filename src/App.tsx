import { useEffect, useReducer } from 'react'
import { getCharacter } from './data/characters'
import { nextAiAction } from './game/ai'
import { gameReducer } from './game/reducer'
import { clearGame, loadGame, saveGame } from './game/storage'
import type { GameAction } from './game/types'
import {
  haptic,
  initTelegram,
  isTelegram,
  syncBackButton,
  syncMainButton,
} from './telegram/webapp'
import { CharacterSelect } from './ui/CharacterSelect'
import { GameBoard } from './ui/GameBoard'
import { PaperShell, RisoTitle } from './ui/Riso'

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame)
  const inGame = state.screen === 'playing' || state.screen === 'gameOver'

  useEffect(() => {
    initTelegram()
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector('.screen')?.scrollTo(0, 0)
  }, [inGame])

  // Партия живёт только в браузере: каждый снимок кладём в localStorage.
  useEffect(() => {
    saveGame(state)
  }, [state])

  // Простая заглушка ИИ: сама закрывает события и завершает ход.
  useEffect(() => {
    if (state.screen !== 'playing') {
      return
    }
    const player = state.players[state.currentPlayerIndex]
    if (!player?.isAi) {
      return
    }
    const action = nextAiAction(state)
    if (!action) {
      return
    }
    const timer = window.setTimeout(() => dispatch(action), 550)
    return () => window.clearTimeout(timer)
  }, [state])

  const start = () => {
    dispatch({ type: 'START_GAME' })
    haptic('success')
  }

  const newGame = () => {
    clearGame()
    dispatch({ type: 'RESET' })
    haptic('select')
  }

  useEffect(() => {
    if (!isTelegram()) {
      return
    }
    if (!inGame) {
      return syncMainButton({
        visible: true,
        text: 'Начать игру',
        enabled: Boolean(state.pendingCharacterId),
        onClick: start,
      })
    }
    if (state.screen === 'playing' && !state.players[state.currentPlayerIndex]?.isAi) {
      return syncMainButton({
        visible: true,
        text: state.combat ? 'Запечатать' : 'Завершить ход',
        enabled: !state.pendingEvent && !state.omenNote,
        onClick: () => {
          if (state.combat) dispatch({ type: 'RESOLVE_COMBAT' })
          else if (!state.pendingEvent && !state.omenNote) dispatch({ type: 'END_TURN' })
        },
      })
    }
    return syncMainButton({
      visible: state.screen === 'gameOver',
      text: 'Новая игра',
      enabled: true,
      onClick: newGame,
    })
  }, [inGame, state])

  useEffect(() => {
    if (!isTelegram()) {
      return
    }
    return syncBackButton({
      visible: inGame || Boolean(state.combat),
      onClick: () => {
        if (state.combat) dispatch({ type: 'CANCEL_COMBAT' })
        else newGame()
      },
    })
  }, [inGame, state.combat])

  const send = (action: GameAction) => dispatch(action)
  const picked = getCharacter(state.pendingCharacterId)

  return (
    <PaperShell>
      {!inGame ? (
        <CharacterSelect
          selectedId={state.pendingCharacterId}
          mode={state.mode}
          onSelect={(character) =>
            dispatch({ type: 'HIGHLIGHT_CHARACTER', characterId: character.id })
          }
          onMode={(mode) => dispatch({ type: 'SET_MODE', mode })}
          onStart={start}
        />
      ) : state.players.length === 0 ? (
        <section className="screen">
          <RisoTitle text="Жёлтый обет" />
          {picked ? <p>{picked.name}</p> : null}
        </section>
      ) : (
        <GameBoard state={state} dispatch={send} onNewGame={newGame} />
      )}
    </PaperShell>
  )
}
