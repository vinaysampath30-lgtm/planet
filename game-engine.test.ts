import { describe, expect, it } from 'vitest'
import { actions, applyAction, createMap, scoreBoard } from '../src/game/engine'

describe('Last Habitat hex board engine', () => {
  it('creates the deterministic 7-column daily map', () => {
    const first = createMap()
    const second = createMap()

    expect(first).toEqual(second)
    expect(first).toHaveLength(35)
    expect(new Set(first.map((tile) => tile.col))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6]))
    expect(first.filter((tile) => tile.terrain === 'polluted')).toHaveLength(3)
    expect(first.filter((tile) => tile.terrain === 'damaged')).toHaveLength(6)
  })

  it('applies a valid restoration action with the correct resource costs', () => {
    const before = createMap()
    const result = applyAction(before, '0-2', 'forest', 100, 12)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.tiles.find((tile) => tile.id === '0-2')?.terrain).toBe('forest')
    expect(result.energy).toBe(84)
    expect(result.moves).toBe(11)
    expect(result.action).toEqual(actions.find((action) => action.id === 'forest'))
  })

  it('rejects invalid placements and leaves the board unchanged', () => {
    const before = createMap()
    const result = applyAction(before, '0-1', 'clear', 100, 12)

    expect(result).toMatchObject({ ok: false, reason: 'invalid-placement', energy: 100, moves: 12 })
    expect(result.tiles).toBe(before)
  })

  it('rejects actions when energy or moves are exhausted', () => {
    expect(applyAction(createMap(), '0-2', 'forest', 15, 12).reason).toBe('not-enough-energy')
    expect(applyAction(createMap(), '0-2', 'forest', 100, 0).reason).toBe('no-moves')
  })

  it('improves pollution control when polluted water is cleared', () => {
    const before = createMap()
    const initialScore = scoreBoard(before, 100, 12)
    const restored = applyAction(before, '0-4', 'clear', 100, 12)

    expect(restored.ok).toBe(true)
    if (!restored.ok) return
    const finalScore = scoreBoard(restored.tiles, restored.energy, restored.moves)
    expect(finalScore.pollutionControl).toBeGreaterThan(initialScore.pollutionControl)
    expect(restored.tiles.find((tile) => tile.id === '0-4')?.terrain).toBe('river')
  })

  it('keeps every score within the documented 1000-point budget', () => {
    const score = scoreBoard(createMap(), 100, 12)

    expect(score.total).toBeLessThanOrEqual(1000)
    expect(score.biodiversity).toBeLessThanOrEqual(350)
    expect(score.waterBalance).toBeLessThanOrEqual(250)
    expect(score.connectivity).toBeLessThanOrEqual(200)
    expect(score.pollutionControl).toBeLessThanOrEqual(120)
    expect(score.efficiency).toBeLessThanOrEqual(80)
  })
})

describe('restoration flow integration', () => {
  it('supports a multi-move recovery sequence on one board', () => {
    let tiles = createMap()
    let energy = 100
    let moves = 12

    for (const [tileId, actionId] of [['0-4', 'clear'], ['0-2', 'forest'], ['1-4', 'clear']] as const) {
      const result = applyAction(tiles, tileId, actionId, energy, moves)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      tiles = result.tiles
      energy = result.energy
      moves = result.moves
    }

    const score = scoreBoard(tiles, energy, moves)
    expect(tiles.filter((tile) => tile.terrain === 'polluted')).toHaveLength(1)
    expect(score.pollutionControl).toBeGreaterThan(0)
    expect(moves).toBe(9)
    expect(energy).toBe(48)
  })
})
