import { memo, useEffect, useRef, type CSSProperties } from 'react'
import { Anchor, Wind, RadioTower } from 'lucide-react'
import type { Point } from './camera'
import type { Island } from '../../shared/types'
import { color } from '../ui/color'
import { terrain } from './terrain'

export function symbol(type: Island['type']) {
  return type === 'Port' ? <Anchor /> : type === 'Mill' ? <Wind /> : <RadioTower />
}
export const position = (p: Point, team = -1) =>
  ({ left: p.x + '%', top: p.y + '%', '--team': color(team) }) as CSSProperties
export const Relief = memo(function Relief({
  points,
  cover = false,
}: {
  points: readonly Point[]
  cover?: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) terrain(canvas.current, points, cover)
  }, [points, cover])
  return (
    <>
      <canvas className="terrain" ref={canvas} />
      <div className="grid" />
    </>
  )
})
