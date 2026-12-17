import { describe, expect, test } from 'vitest'
import {
  findDistrict,
  sampleSchema,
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
    [10.1, 'exceeds'],
    [30, 'exceeds'],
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

  test('a lab result decides over a portable kit, and the kit result is kept', () => {
    const summary = summarize(district('nong-khai'), 'water')
    expect(summary.status).toBe('within')
    expect(summary.checks).toEqual([
      expect.objectContaining({
        label: 'สารหนู',
        dated: 'reported',
        month: '2026-12',
        method: 'ห้องปฏิบัติการ',
        fromNews: true,
        other: { status: 'exceeds', method: 'ชุดตรวจพกพา' },
      }),
    ])
  })

  test('a portable kit decides when no lab result exists', () => {
    const lab = result('nong-khai', 'arsenic')
    const original = lab.method
    lab.method = 'ชุดตรวจพกพา'
    try {
      expect(summarize(district('nong-khai'), 'water').status).toBe('exceeds')
    } finally {
      lab.method = original
    }
  })

  test('Mekong sediment above the legal standard exceeds it', () => {
    expect(summarize(district('khong-chiam'), 'sediment').status).toBe('exceeds')
  })

  test('counts the stations behind the status', () => {
    const { tested, exceeding } = summarize(district('khong-chiam'), 'sediment')
    expect({ tested, exceeding }).toEqual({ tested: 1, exceeding: 1 })
    expect(summarize(district('khong-chiam'), 'water').exceeding).toBe(0)
  })

  test('districts without stations have no data', () => {
    expect(summarize(district('na-chaluai'), 'water').status).toBe('no-data')
  })
})

describe('data', () => {
  const sample = (values: Record<string, string>) => ({
    medium: 'water',
    month: '2026-11',
    period: 'พ.ย. 2569',
    source: 'epo12-water',
    values,
  })

  test.each([
    [{ arsenic: '<0.01' }, true],
    [{ arsenic: '<0.05' }, false],
    [{ cadmium: '<0.01' }, false],
    [{ manganese: '<0.10' }, true],
  ])('a detection limit of %o is accepted: %s', (values, accepted) => {
    expect(sampleSchema.safeParse(sample(values)).success).toBe(accepted)
  })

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
