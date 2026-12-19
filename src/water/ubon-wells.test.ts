import { expect, test } from 'vitest'
import groundwater from './ubon-wells.json'
import { water } from './water'

test('every well belongs to a district page in Ubon', () => {
  const names = water.districts.filter((d) => d.zone === 'ubon').map((d) => d.name)
  expect(groundwater.wells.filter((well) => !names.includes(well.district))).toEqual([])
})
