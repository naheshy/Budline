import type { ReactNode } from 'react'

/** Заголовок с типичным для ризографа сдвигом слоёв. */
export function RisoTitle({
  text,
  as: Tag = 'h1',
}: {
  text: string
  as?: 'h1' | 'h2' | 'p'
}) {
  return (
    <Tag className="riso-title" data-text={text}>
      {text}
    </Tag>
  )
}

export function PaperShell({ children }: { children: ReactNode }) {
  return (
    <div className="paper-shell">
      <div className="paper-grain" aria-hidden="true" />
      <div className="paper-halftone" aria-hidden="true" />
      {children}
    </div>
  )
}
