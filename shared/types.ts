export interface Island {
  name: string
  x: number
  y: number
  type: 'Port' | 'Mill' | 'Beacon'
  points: number
  growth: number
  links: number[]
}
export interface Captain {
  name: string
  bot?: boolean
}
export interface Player extends Captain {
  score: number
}
export interface Base {
  owner: number
  crew: number
}
export interface Order {
  from: number
  to: number
  crew: number
  gift?: boolean
}
export interface Flight extends Omit<Order, 'gift'> {
  owner: number
  sender: number
  arrival: number
}
export interface Message {
  from: number
  to: number
  text: string
}

interface Timeline {
  players: Player[]
  tick: number
  flights: Flight[]
  news: { tick: number; text: string }[]
  messages: Message[]
}
export interface Game extends Timeline {
  islands: Island[]
  board: Base[]
}
export interface View extends Timeline {
  connected: number[]
  board: { owner: number; crew: number | null }[]
}

export interface Seat {
  code: string
  token: string
}
export interface Waiting extends Seat {
  me: number
  minutes: number
  ms: number
  players: Captain[]
}
export type Playing = Omit<Waiting, 'players'> & View & { elapsed: number }
export type Snapshot = Waiting | Playing
export interface Commands {
  create: { name: string; minutes: number; practice?: boolean }
  join: { name: string; code: string }
  start: { bots: boolean }
  poll: Record<string, never>
  leave: Record<string, never>
  launch: Order & { expectedOwner: number }
  chat: Omit<Message, 'from'>
}
