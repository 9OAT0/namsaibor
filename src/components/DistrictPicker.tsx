import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { districtAt, type DistrictBoundaries } from '~/water/locate'
import { findDistrict, ubonDistricts, type District } from '~/water/water'

declare module '@tanstack/react-router' {
  interface HistoryState {
    located?: boolean
  }
}

const ROUGH_METRES = 5000

const options = ubonDistricts.toSorted((a, b) => a.name.localeCompare(b.name, 'th'))

let answered = false

type Found =
  | { kind: 'here'; district: District }
  | { kind: 'nearby'; district: District }
  | { kind: 'outside' | 'denied' | 'failed' }

function currentPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 10_000,
      maximumAge: 5 * 60_000,
    }),
  )
}

async function locate(): Promise<Found> {
  try {
    const [{ coords }, boundaries] = await Promise.all([
      currentPosition(),
      import('~/water/ubon-districts.json'),
    ])
    const district = findDistrict(
      districtAt(
        { lat: coords.latitude, lng: coords.longitude },
        boundaries.default as unknown as DistrictBoundaries,
      ),
    )
    if (!district) return { kind: 'outside' }
    return { kind: coords.accuracy > ROUGH_METRES ? 'nearby' : 'here', district }
  } catch (error) {
    const denied =
      error instanceof GeolocationPositionError && error.code === error.PERMISSION_DENIED
    return { kind: denied ? 'denied' : 'failed' }
  }
}

function messageFor(found: Exclude<Found, { kind: 'here' }>) {
  switch (found.kind) {
    case 'nearby':
      return `น่าจะอยู่ในอำเภอ${found.district.name} ถ้าใช่ กดดูผล`
    case 'outside':
      return 'คุณอยู่นอกอุบลฯ เลือกอำเภอที่อยากดูได้เลย'
    case 'denied':
      return 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เลือกอำเภอเองได้เลย'
    case 'failed':
      return 'หาตำแหน่งไม่ได้ เลือกอำเภอเองได้เลย'
  }
}

export function DistrictPicker({ autoLocate }: { autoLocate: boolean }) {
  const navigate = useNavigate()
  const [districtId, setDistrictId] = useState('')
  const [message, setMessage] = useState('')
  const request = useRef(0)

  useEffect(() => {
    if (!autoLocate || answered) return
    const id = ++request.current
    setMessage('กำลังหาอำเภอที่คุณอยู่ ถ้าเครื่องถาม กดอนุญาต')
    locate().then((found) => {
      if (id !== request.current) return
      answered = true
      if (found.kind === 'here') {
        navigate({
          to: '/district/$districtId',
          params: { districtId: found.district.id },
          state: { located: true },
        })
        return
      }
      if (found.kind === 'nearby') setDistrictId(found.district.id)
      setMessage(messageFor(found))
    })
    return () => {
      request.current++
    }
  }, [autoLocate, navigate])

  function choose(id: string) {
    request.current++
    answered = true
    setDistrictId(id)
    setMessage('')
  }

  function open(event: FormEvent) {
    event.preventDefault()
    navigate({ to: '/district/$districtId', params: { districtId } })
  }

  return (
    <form onSubmit={open} className="max-w-md space-y-3">
      <div className="flex gap-2">
        <select
          required
          value={districtId}
          onChange={(event) => choose(event.target.value)}
          aria-label="เลือกอำเภอ"
          className="field min-w-0 flex-1"
        >
          <option value="" disabled>เลือกอำเภอของคุณ</option>
          {options.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <button className="min-h-12 rounded-sm bg-hat px-6 font-semibold whitespace-nowrap text-[#1b1e26]">
          ดูผล
        </button>
      </div>
      <p role="status" className="min-h-6">
        {message || 'เว็บนี้ไม่เก็บตำแหน่งของคุณ'}
      </p>
    </form>
  )
}
