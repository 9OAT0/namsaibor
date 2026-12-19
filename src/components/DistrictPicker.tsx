import { useNavigate } from '@tanstack/react-router'
import { useRef, useState, type FormEvent } from 'react'
import { districtAt, type DistrictBoundaries } from '~/water/locate'
import { findDistrict, ubonDistricts } from '~/water/water'

const ROUGH_METRES = 2000

const options = ubonDistricts.toSorted((a, b) => a.name.localeCompare(b.name, 'th'))

function currentPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 10_000,
      maximumAge: 5 * 60_000,
    }),
  )
}

async function locate(): Promise<{ districtId: string; message: string }> {
  try {
    const [{ coords }, boundaries] = await Promise.all([
      currentPosition(),
      import('~/water/ubon-districts.json'),
    ])
    const districtId = districtAt(
      { lat: coords.latitude, lng: coords.longitude },
      boundaries.default as unknown as DistrictBoundaries,
    )
    if (!districtId) {
      return { districtId: '', message: 'คุณอยู่นอกอุบลฯ เลือกอำเภอที่อยากดูได้เลย' }
    }
    const name = findDistrict(districtId)?.name
    return {
      districtId,
      message:
        coords.accuracy > ROUGH_METRES
          ? `น่าจะอยู่ในอำเภอ${name} แต่ตำแหน่งยังไม่แม่น ถ้าไม่ใช่ เลือกใหม่ได้`
          : `คุณอยู่ในอำเภอ${name} ถ้าไม่ใช่ เลือกใหม่ได้`,
    }
  } catch (error) {
    const denied =
      error instanceof GeolocationPositionError && error.code === error.PERMISSION_DENIED
    return {
      districtId: '',
      message: denied
        ? 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เลือกอำเภอเองได้เลย'
        : 'หาตำแหน่งไม่ได้ เลือกอำเภอเองได้เลย',
    }
  }
}

export function DistrictPicker() {
  const navigate = useNavigate()
  const [districtId, setDistrictId] = useState('')
  const [message, setMessage] = useState('')
  const [locating, setLocating] = useState(false)
  const request = useRef(0)

  function open(event: FormEvent) {
    event.preventDefault()
    navigate({ to: '/district/$districtId', params: { districtId } })
  }

  function choose(id: string) {
    request.current++
    setDistrictId(id)
    setMessage('')
    setLocating(false)
  }

  async function fillFromLocation() {
    const id = ++request.current
    setLocating(true)
    setMessage('กำลังหาตำแหน่ง')
    const found = await locate()
    if (id !== request.current) return
    setDistrictId(found.districtId)
    setMessage(found.message)
    setLocating(false)
  }

  return (
    <form onSubmit={open} className="max-w-md space-y-2">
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
      <button
        type="button"
        onClick={fillFromLocation}
        disabled={locating}
        className="min-h-11 cursor-pointer underline underline-offset-4"
      >
        ใช้ตำแหน่งปัจจุบันของฉัน
      </button>
      <p role="status" className="min-h-6">
        {message || <span className="text-sm">เว็บนี้ไม่เก็บตำแหน่งของคุณ</span>}
      </p>
    </form>
  )
}
