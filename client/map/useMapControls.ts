import { requiredAt } from '../../shared/requiredAt'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { overview, frame, transform, clamp, type Point, type Camera } from './camera'
import type { Island, Playing } from '../../shared/types'

export interface MapControls {
  islands: Island[]
  state: Playing
  choose: (id: number) => void
  route: (from: number, to: number) => void
  camera: Camera
  setCamera: (c: Camera) => void
  home: () => void
}

export function useMapControls({ islands, state, choose, route, camera, setCamera, home }: MapControls) {
  const map = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const [hover, setHover] = useState<number>()
  const [drag, setDrag] = useState<{ from: number; end: Point }>()
  const gesture = useRef<{ start: Point; from: number | null; moving: boolean } | null>(null)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const max = Math.max(3, (islands.length / 3) * 0.5)
  const compact = Math.min(size.width, size.height) * camera.zoom < islands.length * 23
  useLayoutEffect(() => {
    const element = map.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  function zoom(factor: number, at = { x: size.width / 2, y: size.height / 2 }) {
    setCamera(transform(camera, size, at, at, clamp(camera.zoom * factor, 1, max)))
  }
  useEffect(() => {
    const el = map.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      zoom(Math.exp(-clamp(e.deltaY, -100, 100) * 0.0025), {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
    }
    function key(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open]') ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.matches('input,textarea,select'))
      )
        return
      const step = 9 / camera.zoom
      switch (e.key.toLowerCase()) {
        case 'h':
          home()
          break
        case 'f':
          setCamera(overview)
          break
        case '+':
        case '=':
          zoom(1.3)
          break
        case '-':
          zoom(1 / 1.3)
          break
        case 'arrowup':
          setCamera(frame({ ...camera, y: camera.y - step }, camera.zoom))
          break
        case 'arrowdown':
          setCamera(frame({ ...camera, y: camera.y + step }, camera.zoom))
          break
        case 'arrowleft':
          setCamera(frame({ ...camera, x: camera.x - step }, camera.zoom))
          break
        case 'arrowright':
          setCamera(frame({ ...camera, x: camera.x + step }, camera.zoom))
          break
        default:
          return
      }
      e.preventDefault()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  })
  function point(e: PointerEvent) {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  function hit(x: number, y: number) {
    const id = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-base]')?.dataset['base']
    const index = Number(id)
    return islands[index] ? index : null
  }
  function down(e: PointerEvent) {
    if (e.button !== 0) return
    const p = point(e)
    pointers.current.set(e.pointerId, p)
    e.currentTarget.setPointerCapture(e.pointerId)
    if (pointers.current.size > 1) {
      gesture.current = null
      setDrag(undefined)
      return
    }
    gesture.current = { start: p, from: hit(e.clientX, e.clientY), moving: false }
  }
  function move(e: PointerEvent) {
    const touches = pointers.current
    const prev = touches.get(e.pointerId)
    if (!prev) return
    const p = point(e)
    const other = [...touches.values()].find((q) => q !== prev)
    touches.set(e.pointerId, p)
    const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
    if (other) {
      const middle = (a: Point) => ({ x: (a.x + other.x) / 2, y: (a.y + other.y) / 2 })
      const ratio = distance(other, p) / Math.max(1, distance(other, prev))
      setCamera(transform(camera, size, middle(prev), middle(p), clamp(camera.zoom * ratio, 1, max)))
      return
    }
    const g = gesture.current
    if (!g || (!g.moving && distance(g.start, p) < 6)) return
    g.moving = true
    if (g.from !== null && state.board[g.from]?.owner === state.me) {
      setHover(hit(e.clientX, e.clientY) ?? undefined)
      setDrag({
        from: g.from,
        end: {
          x: camera.x + ((p.x / size.width - 0.5) * 100) / camera.zoom,
          y: camera.y + ((p.y / size.height - 0.5) * 100) / camera.zoom,
        },
      })
    } else setCamera(transform(camera, size, prev, p, camera.zoom))
  }
  function end(e: PointerEvent) {
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    gesture.current = null
    setDrag(undefined)
    setHover(undefined)
    if (e.type !== 'pointerup' || !g) return
    const id = hit(e.clientX, e.clientY)
    if (!g.moving && id !== null) {
      if (compact) setCamera(frame(requiredAt(islands, id), Math.min(max, camera.zoom * 2)))
      choose(id)
    } else if (
      g.moving &&
      g.from !== null &&
      id !== null &&
      id !== g.from &&
      state.board[g.from]?.owner === state.me
    )
      route(g.from, id)
  }
  return { map, drag, hover, setHover, size, compact, zoom, down, move, end }
}
