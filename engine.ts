export type Terrain = 'forest' | 'river' | 'grassland' | 'mountain' | 'polluted' | 'empty' | 'damaged'

export type Tile = {
  id: string
  row: number
  col: number
  terrain: Terrain
}

export type ActionDefinition = {
  id: string
  label: string
  sub: string
  icon: string
  cost: number
  allowed: Terrain[]
  result: Terrain
}

export type Score = {
  biodiversity: number
  waterBalance: number
  connectivity: number
  pollutionControl: number
  efficiency: number
  total: number
  health: number
}

export const challenge = {
  date: 'DEC 04, 2026',
  id: 'LH-2026-338',
  theme: 'Rainforest Recovery',
  difficulty: 'Balanced',
  modifier: 'Monsoon season · rivers amplify nearby habitat',
  streak: 7,
  time: '11:42:08',
}

export const terrainInfo: Record<Terrain, { label: string; icon: string; description: string; className: string }> = {
  forest: { label: 'Forest', icon: '♣', description: 'A thriving canopy that raises biodiversity.', className: 'forest' },
  river: { label: 'River', icon: '≈', description: 'Clean water that supports every nearby habitat.', className: 'river' },
  grassland: { label: 'Grassland', icon: '✳', description: 'Open habitat where wildlife can move and feed.', className: 'grassland' },
  mountain: { label: 'Mountain', icon: '⌃', description: 'A stable anchor for connected ecosystems.', className: 'mountain' },
  polluted: { label: 'Polluted Water', icon: '×', description: 'Toxic runoff is reducing the ecosystem’s health.', className: 'polluted' },
  empty: { label: 'Empty Land', icon: '·', description: 'A blank canvas waiting for a thoughtful choice.', className: 'empty' },
  damaged: { label: 'Damaged Habitat', icon: '!', description: 'A fragile patch that can recover with care.', className: 'damaged' },
}

export const actions: ActionDefinition[] = [
  { id: 'forest', label: 'Reforest', sub: 'Plant a native canopy', icon: '♣', cost: 16, allowed: ['empty', 'damaged', 'grassland'], result: 'forest' },
  { id: 'river', label: 'Reconnect river', sub: 'Restore clean water', icon: '≈', cost: 20, allowed: ['polluted', 'empty', 'damaged'], result: 'river' },
  { id: 'grassland', label: 'Seed grassland', sub: 'Open wildlife corridor', icon: '✳', cost: 12, allowed: ['empty', 'damaged'], result: 'grassland' },
  { id: 'clear', label: 'Clear pollution', sub: 'Filter toxic runoff', icon: '◇', cost: 18, allowed: ['polluted'], result: 'river' },
  { id: 'protect', label: 'Protect habitat', sub: 'Create a quiet refuge', icon: '⌂', cost: 10, allowed: ['forest', 'grassland', 'damaged'], result: 'forest' },
]

const initialLayout: Terrain[][] = [
  ['mountain', 'forest', 'damaged', 'grassland', 'polluted', 'river', 'mountain'],
  ['forest', 'empty', 'damaged', 'river', 'polluted', 'grassland', 'forest'],
  ['grassland', 'damaged', 'forest', 'river', 'empty', 'damaged', 'grassland'],
  ['mountain', 'river', 'polluted', 'empty', 'forest', 'damaged', 'mountain'],
  ['forest', 'grassland', 'damaged', 'river', 'empty', 'grassland', 'forest'],
]

export const createMap = (): Tile[] => initialLayout.flatMap((row, rowIndex) => row.map((terrain, col) => ({ id: `${rowIndex}-${col}`, row: rowIndex, col, terrain })))

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function applyAction(tiles: Tile[], tileId: string, actionId: string, energy: number, moves: number) {
  const tile = tiles.find((candidate) => candidate.id === tileId)
  const action = actions.find((candidate) => candidate.id === actionId)
  if (!tile) return { ok: false as const, reason: 'tile-not-found' as const, tiles, energy, moves }
  if (!action) return { ok: false as const, reason: 'action-not-found' as const, tiles, energy, moves }
  if (!action.allowed.includes(tile.terrain)) return { ok: false as const, reason: 'invalid-placement' as const, tiles, energy, moves }
  if (moves <= 0) return { ok: false as const, reason: 'no-moves' as const, tiles, energy, moves }
  if (energy < action.cost) return { ok: false as const, reason: 'not-enough-energy' as const, tiles, energy, moves }

  return {
    ok: true as const,
    reason: 'restored' as const,
    tiles: tiles.map((candidate) => candidate.id === tileId ? { ...candidate, terrain: action.result } : candidate),
    energy: energy - action.cost,
    moves: moves - 1,
    action,
  }
}

export function scoreBoard(tiles: Tile[], energy: number, moves: number): Score {
  const count = (terrain: Terrain) => tiles.filter((tile) => tile.terrain === terrain).length
  const forest = count('forest')
  const grassland = count('grassland')
  const river = count('river')
  const polluted = count('polluted')
  const damaged = count('damaged')

  let connectedPairs = 0
  tiles.forEach((tile) => {
    const right = tiles.find((candidate) => candidate.row === tile.row && candidate.col === tile.col + 1)
    const below = tiles.find((candidate) => candidate.row === tile.row + 1 && candidate.col === tile.col)
    const viable = (terrain: Terrain) => terrain === 'forest' || terrain === 'grassland' || terrain === 'river'
    if (right && viable(tile.terrain) && viable(right.terrain)) connectedPairs += 1
    if (below && viable(tile.terrain) && viable(below.terrain)) connectedPairs += 1
  })

  const biodiversity = clamp(54 + forest * 24 + grassland * 10 - damaged * 4, 0, 350)
  const waterBalance = clamp(river * 31 + (river >= 5 ? 42 : 0) - polluted * 18, 0, 250)
  const connectivity = clamp(connectedPairs * 10, 0, 200)
  const pollutionControl = clamp(120 - polluted * 32, 0, 120)
  const efficiency = clamp(Math.round(energy * 0.46 + moves * 3.1), 0, 80)
  const total = biodiversity + waterBalance + connectivity + pollutionControl + efficiency

  return {
    biodiversity,
    waterBalance,
    connectivity,
    pollutionControl,
    efficiency,
    total: clamp(total, 0, 1000),
    health: clamp(Math.round(total / 10), 0, 100),
  }
}

export const gradeFor = (score: number) => score >= 860 ? 'A+' : score >= 720 ? 'A' : score >= 580 ? 'B' : score >= 430 ? 'C' : 'D'
