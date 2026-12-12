// Board, chart and roster IDs are dense array indices. Use this for established
// relationships only. Validate player input before treating it as a known ID.
export function requiredAt<T>(items: readonly T[], id: number): T {
  const item = items[id]
  if (item === undefined) throw new RangeError(`Missing entry ${id} in array of length ${items.length}`)
  return item
}
