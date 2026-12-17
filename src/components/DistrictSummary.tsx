import type { ReactNode } from 'react'
import { StatusIcon } from './Status'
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
  type Status,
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
    <span className="relative mt-2 block h-2 bg-line" aria-hidden="true">
      <span
        className={`absolute inset-y-0 left-0 ${status === 'exceeds' ? 'bg-exceeds' : 'bg-within'}`}
        style={{ width: `${(Math.min(share, BAR_MAX) / BAR_MAX) * 100}%` }}
      />
      <span
        className="absolute -inset-y-1 w-0.5 bg-ink"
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
        <div className="max-w-[60%] shrink-0 text-right">
          <p className="text-lg font-semibold tabular-nums">{formatValue(check.result)}</p>
          <p className="text-xs text-muted">{formatLimit(check.result)}</p>
        </div>
      </div>
      <LimitBar result={check.result} status={check.status} />
    </li>
  )
}

function dateLabel({ checks }: Summary) {
  if (checks.every((check) => check.dated === 'sampled')) return 'เก็บตัวอย่าง'
  if (checks.every((check) => check.dated === 'reported')) return 'ประกาศ'
  return 'เก็บหรือประกาศ'
}

function note(medium: Medium, status: Status) {
  if (medium === 'water' && status !== 'no-data') {
    return (
      <>
        <strong>{status === 'within' ? 'ไม่ได้แปลว่าดื่มได้' : 'ผลนี้ไม่ใช่ผลของน้ำดื่ม'}</strong>{' '}
        การต้มไม่กำจัดสารหนู
      </>
    )
  }
  if (medium === 'sediment' && status === 'exceeds') {
    return 'สัตว์หน้าดินคือสัตว์ที่อยู่ก้นแม่น้ำ เช่น หอย ผลนี้บอกไม่ได้ว่าปลากินได้หรือไม่'
  }
}

function AnswerRow({
  status,
  label,
  answer,
  summary,
  children,
  countStations,
}: {
  status: Status
  label: string
  answer: string
  summary?: Summary
  children?: ReactNode
  countStations?: boolean
}) {
  const months = summary?.checks.map((check) => check.month).sort() ?? []
  const [first, last] = [months[0], months[months.length - 1]]
  return (
    <li className="flex items-start gap-3 py-3 sm:py-4">
      <span className="mt-1 [&_svg]:size-8">
        <StatusIcon status={status} />
      </span>
      <div>
        <p className="text-muted">{label}</p>
        <p className="font-display text-2xl leading-snug font-medium">{answer}</p>
        {children && <p>{children}</p>}
        {summary && first && (
          <p className="text-sm text-muted">
            {countStations &&
              (summary.exceeding > 0
                ? `เกินใน ${summary.exceeding} จาก ${summary.tested} จุดที่ตรวจ · `
                : `ตรวจ ${summary.tested} จุด · `)}
            {dateLabel(summary)} {[...new Set([first, last])].map(formatMonth).join(' ถึง ')}
            {isStale(first) && (
              <strong className="text-watch">
                {' '}· {isStale(last) ? STALE_LABEL : `บางผล${STALE_LABEL}`}
              </strong>
            )}
          </p>
        )}
      </div>
    </li>
  )
}

function Details({ medium, summary }: { medium: Medium; summary: Summary }) {
  return (
    <section>
      <h3 className="font-display text-2xl font-medium">{MEDIUM_LABEL[medium]}</h3>
      <ul className="mt-3 divide-y border-t-2 border-t-ink">
        {summary.checks.map((check) => (
          <SubstanceRow key={check.label} check={check} />
        ))}
      </ul>
      {summary.checks.map((check) => {
        const kit = overruledKit(check)
        return (
          kit && (
            <p key={check.label} className="border-t py-3 text-sm font-semibold">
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
  const summaries = MEDIA.map((medium) => ({ medium, summary: summarize(district, medium) }))
  const known = summaries.filter(({ summary }) => summary.checks.length > 0)
  if (known.length === 0) {
    return (
      <section className="sheet flex items-start gap-3">
        <span className="mt-1 [&_svg]:size-8">
          <StatusIcon status="no-data" />
        </span>
        <div>
          <p className="font-display text-2xl font-medium">ยังไม่พบผลตรวจของอำเภอนี้</p>
          <p>ทั้งน้ำในแม่น้ำ ตะกอนดิน ปลา และน้ำประปา ไม่ได้แปลว่าปลอดภัย</p>
        </div>
      </section>
    )
  }
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        {district.zone === 'upstream' && (
          <p>
            <strong>พื้นที่นี้อยู่นอกอุบลฯ</strong> ใช้ดูสถานการณ์เหนือน้ำ ไม่ใช่ผลของอำเภอในอุบลฯ
          </p>
        )}
        <ul className="divide-y border-y-2 border-y-ink">
          {summaries.map(({ medium, summary }) => (
            <AnswerRow
              key={medium}
              status={summary.status}
              label={MEDIUM_LABEL[medium]}
              answer={sentence(summary, medium)}
              summary={summary}
              countStations={district.zone === 'ubon'}
            >
              {note(medium, summary.status)}
            </AnswerRow>
          ))}
          <AnswerRow status="no-data" label="ปลาและน้ำประปา" answer="ยังไม่พบผลตรวจ" />
        </ul>
      </section>
      {known.map(({ medium, summary }) => (
        <Details key={medium} medium={medium} summary={summary} />
      ))}
    </div>
  )
}
