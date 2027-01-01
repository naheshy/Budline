import { LOCATIONS, getLocation, listTrails } from '../data/locations'
import type { DemonPresence, PlayerState } from '../game/types'

interface Props {
  players: PlayerState[]
  currentId: string
  demon: DemonPresence | null
  reachable: string[]
  onMove: (locationId: string) => void
}

/** Карта троп: штампы клеток, сдвиг слоёв, фишки игроков. */
export function BoardMap({ players, currentId, demon, reachable, onMove }: Props) {
  const trails = listTrails()
  return (
    <div className="board-map" role="img" aria-label="Карта обета">
      <svg className="trails" viewBox="0 0 100 100" preserveAspectRatio="none">
        {trails.map(([a, b]) => {
          const from = getLocation(a)
          const to = getLocation(b)
          return (
            <line
              key={`${a}-${b}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
            />
          )
        })}
      </svg>
      {LOCATIONS.map((location) => {
        const here = players.filter((player) => player.locationId === location.id)
        const canGo = reachable.includes(location.id)
        const demonHere = demon?.locationId === location.id
        return (
          <button
            key={location.id}
            type="button"
            className={[
              'node',
              `kind-${location.kind}`,
              canGo ? 'is-reach' : '',
              demonHere ? 'has-demon' : '',
            ].join(' ')}
            style={{ left: `${location.x}%`, top: `${location.y}%` }}
            onClick={() => {
              if (canGo) onMove(location.id)
            }}
            disabled={!canGo}
          >
            <span className="node-stamp">{location.name}</span>
            {demonHere ? <span className="demon-pip">Бхайрава</span> : null}
            <span className="tokens">
              {here.map((player) => (
                <i
                  key={player.id}
                  className={player.id === currentId ? 'token is-now' : 'token'}
                  title={player.name}
                />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
