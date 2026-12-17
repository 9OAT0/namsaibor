import { z } from 'zod'
import rawWater from './water.json'

export const SUBSTANCES = ['arsenic', 'lead', 'mercury', 'cadmium', 'manganese'] as const
export const MEDIA = ['water', 'sediment'] as const
export const ZONES = ['ubon', 'upstream'] as const

export type Substance = (typeof SUBSTANCES)[number]
export type Medium = (typeof MEDIA)[number]
export type Zone = (typeof ZONES)[number]
type Verdict = 'within' | 'exceeds'
export type Status = Verdict | 'no-data'

export const SUBSTANCE_LABEL: Record<Substance, string> = {
  arsenic: 'สารหนู',
  lead: 'ตะกั่ว',
  mercury: 'ปรอท',
  cadmium: 'แคดเมียม',
  manganese: 'แมงกานีส',
}

export const MEDIUM_LABEL: Record<Medium, string> = {
  water: 'น้ำในแม่น้ำ',
  sediment: 'ตะกอนดิน',
}

export const STATUS_LABEL: Record<Status, string> = {
  within: 'ไม่เกินเกณฑ์',
  exceeds: 'เกินเกณฑ์',
  'no-data': 'ยังไม่มีข้อมูล',
}

export const WATER_LIMIT: Record<Substance, number> = {
  arsenic: 0.01,
  lead: 0.05,
  mercury: 0.002,
  cadmium: 0.005,
  manganese: 1,
}

export const SEDIMENT_LIMIT = 10

export function limitOf(medium: Medium, substance: Substance) {
  return medium === 'water' ? WATER_LIMIT[substance] : SEDIMENT_LIMIT
}

type Value =
  | { kind: 'not-detected' }
  | { kind: 'reported'; verdict: 'within' | 'exceeds' }
  | { kind: 'below'; text: string; upper: number }
  | { kind: 'measured'; text: string; upper: number }

const valueSchema = z.string().transform((text, ctx): Value => {
  if (text === 'ND') return { kind: 'not-detected' }
  if (text === 'within' || text === 'exceeds') {
    return { kind: 'reported', verdict: text }
  }
  const match = /^(<)?(?:\d+(?:\.\d+)?–)?(\d+(?:\.\d+)?)$/.exec(text)
  if (!match) {
    ctx.addIssue({ code: 'custom', message: `Unreadable value: ${text}` })
    return z.NEVER
  }
  return {
    kind: match[1] ? 'below' : 'measured',
    text: match[1] ? text.slice(1) : text,
    upper: Number(match[2]),
  }
})

const sampleBase = {
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  reported: z.iso.date().optional(),
  period: z.string(),
  source: z.string(),
  method: z.enum(['ห้องปฏิบัติการ', 'ชุดตรวจพกพา']).optional(),
}

export const sampleSchema = z.discriminatedUnion('medium', [
  z.object({
    ...sampleBase,
    medium: z.literal('water'),
    values: z.partialRecord(z.enum(SUBSTANCES), valueSchema),
  }),
  z.object({
    ...sampleBase,
    medium: z.literal('sediment'),
    values: z.strictObject({ arsenic: valueSchema }),
  }),
]).transform((sample, ctx) => {
  const month = sample.month ?? sample.reported?.slice(0, 7)
  if (!month) {
    ctx.addIssue({ code: 'custom', message: `Sample needs month or reported: ${sample.period}` })
    return z.NEVER
  }
  const values = Object.entries(sample.values) as [Substance, Value][]
  for (const [substance, value] of values) {
    if (value.kind === 'below' && value.upper > limitOf(sample.medium, substance)) {
      ctx.addIssue({
        code: 'custom',
        message: `Detection limit <${value.text} is above the ${substance} standard, so it cannot be judged: ${sample.period}`,
      })
    }
  }
  return { ...sample, month, dated: sample.month ? ('sampled' as const) : ('reported' as const) }
})

const waterSchema = z
  .object({
    checkedOn: z.iso.date(),
    sources: z.record(
      z.string(),
      z.object({
        publisher: z.string(),
        published: z.string().optional(),
        note: z.string().optional(),
        kind: z.enum(['official', 'news']),
        url: z.url(),
      }),
    ),
    districts: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        zone: z.enum(ZONES),
        point: z.object({ lat: z.number(), lng: z.number() }),
      }),
    ),
    stations: z.array(
      z.object({
        id: z.string(),
        district: z.string(),
        river: z.string(),
        name: z.string(),
        samples: z.array(sampleSchema),
      }),
    ),
    events: z.array(
      z.object({
        date: z.string(),
        place: z.string(),
        title: z.string(),
        detail: z.string(),
        source: z.string(),
        pending: z.boolean().default(false),
      }),
    ),
  })
  .superRefine((data, ctx) => {
    const districts = new Set(data.districts.map((d) => d.id))
    for (const { district } of data.stations) {
      if (!districts.has(district)) {
        ctx.addIssue({ code: 'custom', message: `Unknown district: ${district}` })
      }
    }
    const samples = data.stations.flatMap((s) => s.samples)
    for (const { source } of [...data.events, ...samples]) {
      if (!Object.hasOwn(data.sources, source)) {
        ctx.addIssue({ code: 'custom', message: `Unknown source: ${source}` })
      }
    }
  })

export const water = waterSchema.parse(rawWater)

export type District = (typeof water.districts)[number]
export type Station = (typeof water.stations)[number]
export type Source = (typeof water.sources)[string]

const results = water.stations
  .flatMap((station) =>
    station.samples.flatMap(({ values, ...sample }) =>
      SUBSTANCES.flatMap((substance) => {
        const value: Value | undefined = (
          values as Partial<Record<Substance, Value>>
        )[substance]
        return value ? [{ ...sample, station, substance, value }] : []
      }),
    ),
  )
  .sort((a, b) => b.month.localeCompare(a.month))

export type Result = (typeof results)[number]

export const ubonDistricts = water.districts.filter((d) => d.zone === 'ubon')

export function findDistrict(id: string | undefined) {
  return water.districts.find((d) => d.id === id)
}

export function districtStations(district: District) {
  return water.stations.filter((s) => s.district === district.id)
}

export function stationResults(station: Station) {
  return results.filter((r) => r.station === station)
}

export function verdict({ value, medium, substance }: Result): Verdict {
  if (value.kind === 'not-detected') return 'within'
  if (value.kind === 'reported') return value.verdict
  return value.upper > limitOf(medium, substance) ? 'exceeds' : 'within'
}

function worst(statuses: Status[]): Status {
  return (
    (['exceeds', 'within'] as const).find((s) => statuses.includes(s)) ??
    'no-data'
  )
}

function latestResults(station: Station, medium: Medium) {
  const matching = stationResults(station).filter((r) => r.medium === medium)
  return matching.filter(
    (r) => r.month === matching.find((m) => m.substance === r.substance)?.month,
  )
}

export function stationStatus(station: Station, medium: Medium): Status {
  return worst(latestResults(station, medium).map(verdict))
}

export function summarize(district: District, medium: Medium) {
  const latest = districtStations(district)
    .flatMap((station) => latestResults(station, medium))
    .sort((a, b) => b.month.localeCompare(a.month))
  const tested = new Set<Station>()
  const exceeding = new Set<Station>()
  const checks = SUBSTANCES.flatMap((substance) => {
    const matching = latest.filter((r) => r.substance === substance)
    const confirmed = matching.filter((r) => r.method !== 'ชุดตรวจพกพา')
    const deciding = confirmed.length > 0 ? confirmed : matching
    for (const r of deciding) {
      tested.add(r.station)
      if (verdict(r) === 'exceeds') exceeding.add(r.station)
    }
    const worstStatus = worst(deciding.map(verdict))
    const basis = deciding.find((r) => verdict(r) === worstStatus)
    const other = matching.find((r) => verdict(r) !== worstStatus)
    return basis
      ? [
          {
            label: SUBSTANCE_LABEL[substance],
            result: basis,
            status: worstStatus,
            month: basis.month,
            dated: basis.dated,
            method: basis.method,
            fromNews: water.sources[basis.source].kind === 'news',
            other: other && { status: verdict(other), method: other.method },
          },
        ]
      : []
  })
  const status = worst(checks.map((c) => c.status))
  return {
    status,
    checks,
    flagged: checks.filter((c) => c.status === status).map((c) => c.label),
    tested: tested.size,
    exceeding: exceeding.size,
  }
}

export const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

export function formatMonth(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return `${MONTHS[number - 1]} ${year + 543}`
}

export function formatDate(date: string): string {
  return `${Number(date.slice(8))} ${formatMonth(date.slice(0, 7))}`
}

export function isSummarized(url: string): boolean {
  return Object.values(water.sources).some((s) => s.url === url)
}

const STALE_MONTHS = 3

export const STALE_LABEL = `เก่าเกิน ${STALE_MONTHS} เดือน`

export function isStale(month: string): boolean {
  const [year, number] = month.split('-').map(Number)
  const now = new Date()
  return (now.getFullYear() - year) * 12 + now.getMonth() + 1 - number > STALE_MONTHS
}

export function valueNote({ value, medium, substance }: Result): string | undefined {
  if (value.kind === 'not-detected') return 'ต่ำจนเครื่องวัดไม่ได้ ไม่ได้แปลว่าเป็นศูนย์'
  if (value.kind === 'below' && value.upper >= limitOf(medium, substance)) {
    return `${value.text} คือเกณฑ์พอดี จึงบอกไม่ได้ว่าค่าจริงห่างเกณฑ์แค่ไหน`
  }
}

export function formatValue({ value, medium }: Result): string {
  const unit = medium === 'water' ? 'มก./ล.' : 'มก./กก.'
  switch (value.kind) {
    case 'not-detected':
      return 'ตรวจไม่พบ'
    case 'reported':
      return 'แหล่งข่าวไม่ได้ระบุตัวเลข'
    case 'below':
      return `ต่ำกว่า ${value.text} ${unit}`
    case 'measured':
      return `${value.text} ${unit}`
  }
}

export function formatLimit({ medium, substance }: Result): string {
  return medium === 'water'
    ? `เกณฑ์ไม่เกิน ${WATER_LIMIT[substance]} มก./ล.`
    : `มาตรฐานปกป้องสัตว์หน้าดิน ไม่เกิน ${SEDIMENT_LIMIT} มก./กก.`
}
