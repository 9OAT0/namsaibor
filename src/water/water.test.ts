import { describe, expect, test } from 'vitest'
import {
  findDistrict,
  stationResults,
  summarize,
  valueNote,
  verdict,
  water,
  type District,
  type Result,
} from './water'

function district(id: string): District {
  const found = findDistrict(id)
  if (!found) throw new Error(`No district ${id}`)
  return found
}

function result(stationId: string, substance: Result['substance']): Result {
  const station = water.stations.find((s) => s.id === stationId)
  const found = station && stationResults(station).find((r) => r.substance === substance)
  if (!found) throw new Error(`No ${substance} at ${stationId}`)
  return found
}

describe('verdict', () => {
  const arsenic = result('mu02', 'arsenic')
  const sediment = result('nk01', 'arsenic')
  const sedimentResult = { ...sediment, medium: 'sediment' as const }

  test.each([
    [{ kind: 'not-detected' }, 'within'],
    [{ kind: 'below', text: '0.01', upper: 0.01 }, 'within'],
    [{ kind: 'measured', text: '0.010', upper: 0.01 }, 'within'],
    [{ kind: 'measured', text: '0.011', upper: 0.011 }, 'exceeds'],
    [{ kind: 'measured', text: '0.011–0.015', upper: 0.015 }, 'exceeds'],
    [{ kind: 'reported', verdict: 'exceeds' }, 'exceeds'],
  ] as const)('water %o is %s', (value, expected) => {
    expect(verdict({ ...arsenic, value })).toBe(expected)
  })

  test.each([
    [10, 'within'],
    [15, 'watch'],
    [32.9, 'watch'],
    [33, 'exceeds'],
  ] as const)('sediment %d mg/kg is %s', (upper, expected) => {
    const value = { kind: 'measured', text: String(upper), upper } as const
    expect(verdict({ ...sedimentResult, value })).toBe(expected)
  })
})

describe('summarize', () => {
  test('reports each substance with the month its result came from', () => {
    const summary = summarize(district('khong-chiam'), 'water')
    expect(summary.status).toBe('within')
    expect(summary.checks).toContainEqual(
      expect.objectContaining({ label: 'สารหนู', month: '2026-11', dated: 'sampled' }),
    )
    expect(summary.checks).toContainEqual(
      expect.objectContaining({ label: 'ตะกั่ว', month: '2026-08', dated: 'sampled' }),
    )
  })

  test('an older exceedance at one station is not hidden by a newer pass at another', () => {
    const older = result('mu02', 'arsenic')
    const original = older.value
    older.value = { kind: 'measured', text: '0.02', upper: 0.02 }
    try {
      expect(summarize(district('khong-chiam'), 'water').status).toBe('exceeds')
    } finally {
      older.value = original
    }
  })

  test('the worst latest result wins when sources disagree', () => {
    const summary = summarize(district('nong-khai'), 'water')
    expect(summary.status).toBe('exceeds')
    expect(summary.checks).toEqual([
      expect.objectContaining({ label: 'สารหนู', dated: 'reported', month: '2026-12' }),
    ])
  })

  test('districts without stations have no data', () => {
    expect(summarize(district('na-chaluai'), 'water').status).toBe('no-data')
  })
})

describe('data', () => {
  test('samples without a sampling month carry the date they were reported', () => {
    const undated = water.stations
      .flatMap((s) => s.samples)
      .filter((s) => s.dated === 'reported')
    expect(undated.length).toBeGreaterThan(0)
    for (const sample of undated) expect(sample.period).toMatch(/ไม่ระบุวัน/)
  })

  test('every Ubon district appears on the map data', () => {
    expect(water.districts.filter((d) => d.zone === 'ubon')).toHaveLength(25)
  })
})

test('a "below" value equal to the limit is flagged as uncertain', () => {
  expect(valueNote(result('nk01', 'arsenic'))).toMatch(/เกณฑ์พอดี/)
  expect(valueNote(result('mu02', 'lead'))).toBeUndefined()
})
