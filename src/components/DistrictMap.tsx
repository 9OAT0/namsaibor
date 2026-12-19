import { useNavigate } from '@tanstack/react-router'
import type { FeatureCollection } from 'geojson'
import type * as Leaflet from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { SedimentIcon, StatusIcon } from './Status'
import {
  STATUS_LABEL,
  summarize,
  type District,
  type Medium,
  type Status,
  type Zone,
} from '~/water/water'

const BOUNDS: Record<Zone, Leaflet.LatLngBoundsLiteral> = {
  ubon: [[14.2, 104.35], [16.1, 105.65]],
  upstream: [[15.9, 101.5], [18.5, 105.2]],
}

const STATUSES: Status[] = ['within', 'exceeds', 'no-data']

type Place = 'below' | 'right' | 'left' | 'none'

const PRIORITY: Record<Status, number> = { exceeds: 0, within: 1, 'no-data': 2 }

function overlaps(a: DOMRect, b: DOMRect) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

function inside(inner: DOMRect, outer: DOMRect) {
  return (
    inner.left >= outer.left &&
    inner.right <= outer.right &&
    inner.top >= outer.top &&
    inner.bottom <= outer.bottom
  )
}

function declutter(frame: HTMLElement, pins: HTMLElement[]) {
  const bounds = frame.getBoundingClientRect()
  const taken = pins.flatMap((pin) => {
    const icon = pin.querySelector(':scope > svg')
    return icon ? [icon.getBoundingClientRect()] : []
  })
  for (const pin of pins) {
    const name = pin.querySelector<HTMLElement>('.name')
    if (!name) continue
    const places: Place[] = pin.classList.contains('marked') ? ['below', 'right', 'left'] : ['below']
    const fits = places.find((place) => {
      pin.dataset.place = place
      const box = name.getBoundingClientRect()
      return inside(box, bounds) && !taken.some((other) => overlaps(box, other))
    })
    pin.dataset.place = fits ?? 'none'
    if (fits) taken.push(name.getBoundingClientRect())
  }
}

type Loaded = {
  L: typeof Leaflet
  map: Leaflet.Map
  boundaries: FeatureCollection
}

export function DistrictMap({
  zone,
  districts,
  medium,
  selectedId,
}: {
  zone: Zone
  districts: District[]
  medium: Medium
  selectedId?: string
}) {
  const navigate = useNavigate()
  const container = useRef<HTMLDivElement>(null)
  const icons = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState<Loaded>()

  useEffect(() => {
    let map: Leaflet.Map | undefined
    let cancelled = false
    async function load() {
      const [leaflet, geo] = await Promise.all([
        import('leaflet'),
        import('~/water/ubon-districts.json'),
      ])
      if (cancelled || !container.current) return
      const L = leaflet.default
      map = L.map(container.current, { scrollWheelZoom: false, zoomSnap: 0.1 })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | <a href="https://www.openstreetmap.org/fixthemap">แจ้งแผนที่ผิด</a>',
      }).addTo(map)
      setLoaded({ L, map, boundaries: geo.default as unknown as FeatureCollection })
    }
    load()
    return () => {
      cancelled = true
      map?.remove()
      setLoaded(undefined)
    }
  }, [])

  useEffect(() => {
    loaded?.map.fitBounds(BOUNDS[zone], { padding: [8, 8] })
  }, [loaded, zone])

  useEffect(() => {
    if (!loaded) return
    const { L, map, boundaries } = loaded
    const layer = L.layerGroup().addTo(map)
    const byId = new Map(districts.map((d) => [d.id, d]))
    const select = (district: string) =>
      navigate({
        to: '/',
        search: { zone, medium, district },
        resetScroll: false,
      })

    if (zone === 'ubon') {
      L.geoJSON(boundaries, {
        style: (feature) => {
          const district = byId.get(feature?.properties.id)
          const status = district
            ? summarize(district, medium).status
            : 'no-data'
          const on = district?.id === selectedId
          return {
            color: on ? 'var(--color-ink)' : 'var(--color-panel)',
            weight: on ? 4 : 2,
            fillColor: `var(--color-${status === 'no-data' ? 'nodata' : status})`,
            fillOpacity: status === 'no-data' ? 0.22 : 0.45,
          }
        },
        onEachFeature: (feature, shape) => {
          const district = byId.get(feature.properties.id)
          if (!district) return
          shape.on('click', () => select(district.id))        },
      }).addTo(layer)
    }

    const pins: { pin: HTMLElement; rank: number }[] = []
    for (const district of districts) {
      const { status } = summarize(district, medium)
      const pin = document.createElement('div')
      const icon = icons.current?.querySelector(`[data-status="${status}"] svg`)
      const plain = zone === 'ubon' && (status === 'within' || status === 'no-data')
      if (icon && !plain) {
        pin.append(icon.cloneNode(true))
        pin.classList.add('marked')
      }
      const name = document.createElement('span')
      name.className = 'name'
      name.append(district.name)
      pin.append(name)
      const sediment = summarize(district, 'sediment').status
      const alert = medium === 'water' && sediment === 'exceeds'
      const alertIcon = icons.current?.querySelector('[data-sediment] svg')
      if (alert && alertIcon) name.append(alertIcon.cloneNode(true))
      pins.push({ pin, rank: district.id === selectedId ? -1 : PRIORITY[status] })
      const marker = L.marker(district.point, {
        icon: L.divIcon({ html: pin, className: `map-pin ${status}`, iconSize: [0, 0] }),
      })
        .on('click', () => select(district.id))
        .addTo(layer)
      marker
        .getElement()
        ?.setAttribute('aria-label', `${district.name}: ${STATUS_LABEL[status]}${alert ? ' ตะกอนดินเกินมาตรฐาน' : ''}`)
    }

    const ordered = pins.toSorted((a, b) => a.rank - b.rank).map(({ pin }) => pin)
    const frame = map.getContainer()
    const place = () => declutter(frame, ordered)
    place()
    map.on('moveend resize', place)

    return () => {
      map.off('moveend resize', place)
      layer.remove()
    }
  }, [loaded, zone, districts, medium, selectedId, navigate])

  return (
    <>
      <div ref={icons} hidden>
        {STATUSES.map((status) => (
          <span key={status} data-status={status}>
            <StatusIcon status={status} />
          </span>
        ))}
        <span data-sediment>
          <SedimentIcon />
        </span>
      </div>
      <div
        ref={container}
        role="region"
        aria-label="แผนที่ผลตรวจ"
        className="isolate h-[34rem] bg-land! md:h-[40rem]"
      />
    </>
  )
}
