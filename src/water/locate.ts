import type { FeatureCollection, Polygon, Position } from 'geojson'

export type DistrictBoundaries = FeatureCollection<Polygon, { id: string }>

function crossings([x, y]: Position, ring: Position[]) {
  return ring.filter(([x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]
    return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1
  }).length
}

export function districtAt(
  { lat, lng }: { lat: number; lng: number },
  boundaries: DistrictBoundaries,
) {
  return boundaries.features.find(
    ({ geometry }) =>
      geometry.coordinates.reduce((sum, ring) => sum + crossings([lng, lat], ring), 0) % 2 === 1,
  )?.properties.id
}
