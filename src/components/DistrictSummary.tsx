import { DrinkingNote } from './DrinkingNote'
import { StatusBadge, StatusIcon } from './Status'
import {
  MEDIA,
  MEDIUM_LABEL,
  STALE_LABEL,
  STATUS_LABEL,
  formatLimit,
  formatMonth,
  formatValue,
  isStale,
  limitOf,
  summarize,
  type District,
  type Medium,
  type Result,
} from '~/water/water'

type Summary = ReturnType<typeof summarize>
type Check = Summary['checks'][number]

function sentence({ status, checks, flagged }: Summary, medium: Medium) {
  switch (status) {
    case 'within':
      return checks.length === 1
        ? `${checks[0].label}ไม่เกินเกณฑ์`
        : `ไม่เกินเกณฑ์ทั้ง ${checks.length} สารที่ตรวจ`
    case 'exceeds':
      return medium === 'sediment'
        ? `${flagged.join(' ')}เกินมาตรฐานที่ปกป้องสัตว์หน้าดิน`
        : `${flagged.join(' ')}เกินเกณฑ์`
    case 'no-data':
      return 'ยังไม่พบผลตรวจ'
  }
}

function overruledKit({ method, other }: Check) {
  return method !== 'ชุดตรวจพกพา' && other?.method === 'ชุดตรวจพกพา' ? other : undefined
}

function basis(check: Check) {
  const { month, dated, method, fromNews, other } = check
  return [
    dated === 'sampled'
      ? `เก็บตัวอย่าง ${formatMonth(month)}`
      : `ประกาศ ${formatMonth(month)} ไม่ระบุวันเก็บ`,
    method,
    fromNews && 'จากข่าว',
    other && !overruledKit(check) && `อีกจุด${STATUS_LABEL[other.status]}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

const BAR_MAX = 1.5

export function LimitBar({ result, status }: { result: Result; status: Check['status'] }) {
  if (result.value.kind !== 'measured') return null
  const share = result.value.upper / limitOf(result.medium, result.substance)
  return (
    <span className="relative mt-2 block h-1.5 rounded-full bg-line" aria-hidden="true">
      <span
        className={`absolute inset-y-0 left-0 rounded-full ${status === 'exceeds' ? 'bg-exceeds' : 'bg-within'}`}
        style={{ width: `${(Math.min(share, BAR_MAX) / BAR_MAX) * 100}%` }}
      />
      <span
        className="absolute -inset-y-1 w-0.5 rounded-full bg-ink"
        style={{ left: `${(1 / BAR_MAX) * 100}%` }}
      />
    </span>
  )
}

function SubstanceRow({ check }: { check: Check }) {
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{check.label}</p>
          <p className="text-sm text-muted">
            {basis(check)}
            {isStale(check.month) && <strong className="text-watch"> · {STALE_LABEL}</strong>}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold tabular-nums">{formatValue(check.result)}</p>
          <p className="text-xs text-muted">{formatLimit(check.result)}</p>
        </div>
      </div>
      <LimitBar result={check.result} status={check.status} />
    </li>
  )
}

function MediumCard({ district, medium }: { district: District; medium: Medium }) {
  const summary = summarize(district, medium)
  return (
    <section className="card">
      <header className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface [&_svg]:size-7">
          <StatusIcon status={summary.status} />
        </span>
        <div>
          <p className="text-sm text-muted">{MEDIUM_LABEL[medium]}</p>
          <p className="text-lg leading-snug font-bold">{sentence(summary, medium)}</p>
        </div>
      </header>
      {summary.checks.length > 0 && (
        <ul className="mt-2 divide-y">
          {summary.checks.map((check) => (
            <SubstanceRow key={check.label} check={check} />
          ))}
        </ul>
      )}
      {summary.checks.map((check) => {
        const kit = overruledKit(check)
        return (
          kit && (
            <p key={check.label} className="mt-2 rounded-2xl bg-surface px-3 py-2 text-sm font-semibold">
              {check.label}: ชุดตรวจพกพาพบว่า{STATUS_LABEL[kit.status]}{' '}
              แต่สถานะใช้ผลห้องปฏิบัติการ เพราะแม่นยำกว่า
            </p>
          )
        )
      })}
    </section>
  )
}

export function DistrictSummary({ district }: { district: District }) {
  return (
    <div className="space-y-4">
      {MEDIA.map((medium) => (
        <MediumCard key={medium} district={district} medium={medium} />
      ))}
      <section className="card flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface [&_svg]:size-7">
          <StatusIcon status="no-data" />
        </span>
        <div>
          <p className="text-sm text-muted">ปลาและน้ำประปา</p>
          <p className="text-lg font-bold">ยังไม่พบผลตรวจ</p>
        </div>
      </section>
      <DrinkingNote />
    </div>
  )
}

export function DistrictHero({ district }: { district: District }) {
  const { status } = summarize(district, 'water')
  const ring = {
    within: 'bg-within/15',
    exceeds: 'bg-exceeds/15',
    'no-data': 'bg-nodata/15',
  }[status]
  return (
    <div className="flex flex-col items-center gap-3 py-2 text-center">
      <span className={`grid size-44 place-items-center rounded-full ${ring}`}>
        <span className={`grid size-32 place-items-center rounded-full ${ring}`}>
          <span className="grid size-20 place-items-center rounded-full bg-panel shadow-sm [&_svg]:size-10">
            <StatusIcon status={status} />
          </span>
        </span>
      </span>
      <p className="text-sm text-muted">น้ำในแม่น้ำ</p>
      <StatusBadge status={status} />
    </div>
  )
}
