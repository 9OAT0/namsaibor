import { expect, test } from 'vitest'
import { districtAt, type DistrictBoundaries } from './locate'
import rawBoundaries from './ubon-districts.json'
import { ubonDistricts } from './water'

const boundaries = rawBoundaries as unknown as DistrictBoundaries

test('finds the district around each map label', () => {
  const found = ubonDistricts.map((d) => [d.id, districtAt(d.point, boundaries)])
  expect(found).toEqual(ubonDistricts.map((d) => [d.id, d.id]))
})

test.each([
  ['Bangkok', { lat: 13.7563, lng: 100.5018 }],
  ['Pakse in Laos', { lat: 15.12, lng: 105.8 }],
  ['Si Sa Ket town', { lat: 15.1186, lng: 104.322 }],
])('%s is outside Ubon', (_, point) => {
  expect(districtAt(point, boundaries)).toBeUndefined()
})
