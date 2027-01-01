import type { ClanId } from '../game/types'

const CLAN_INK: Record<ClanId, string> = {
  gelug: '#e0a01a',
  kagyu: '#c4332a',
  sakya: '#1a1612',
  nyingma: '#8c2f28',
  bon: '#3d4a32',
}

/** Рисованный ризо-портрет: шляпа, лицо и знак клана из простых фигур. */
export function RisoPortrait({
  seed,
  clanId,
  size = 72,
}: {
  seed: number
  clanId: ClanId
  size?: number
}) {
  const tilt = (seed % 7) - 3
  const eye = 28 + (seed % 5)
  const hat = 10 + (seed % 6)
  const mark = CLAN_INK[clanId]
  const smile = seed % 2 === 0

  return (
    <svg
      className="riso-portrait"
      width={size}
      height={size}
      viewBox="0 0 72 72"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="68" height="68" fill="#e0a01a" opacity="0.55" />
      <rect x="0" y="0" width="68" height="68" fill="#f6edd8" stroke="#1a1612" strokeWidth="2" />
      <circle cx="50" cy="18" r="10" fill="#c4332a" opacity="0.35" />
      <ellipse cx="36" cy="58" rx="20" ry="10" fill="#1a1612" />
      <circle cx="36" cy="38" r="16" fill="#f3d7b0" stroke="#1a1612" strokeWidth="2" />
      <path
        d={`M16 ${hat + 16} Q36 ${hat} 56 ${hat + 16} L52 ${hat + 22} Q36 ${hat + 8} 20 ${hat + 22} Z`}
        fill={mark}
        stroke="#1a1612"
        strokeWidth="1.5"
        transform={`rotate(${tilt} 36 20)`}
      />
      <circle cx={eye} cy="38" r="2.2" fill="#1a1612" />
      <circle cx={eye + 16} cy="38" r="2.2" fill="#1a1612" />
      <path
        d={smile ? 'M30 46 Q36 50 42 46' : 'M30 48 Q36 45 42 48'}
        fill="none"
        stroke="#1a1612"
        strokeWidth="1.6"
      />
      <rect x="8" y="8" width="10" height="10" fill="#c4332a" opacity="0.8" />
    </svg>
  )
}
