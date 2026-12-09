import { DrinkingNote } from './DrinkingNote'
import { StatusIcon } from './Status'
import {
  MEDIA,
  MEDIUM_LABEL,
  STALE_LABEL,
  STATUS_LABEL,
  formatMonth,
  isStale,
  summarize,
  type District,
  type Medium,
} from '~/water/water'

type Summary = ReturnType<typeof summarize>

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

type Check = Summary['checks'][number]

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

export function DistrictSummary({ district }: { district: District }) {
  return (
    <ul className="divide-y">
      {MEDIA.map((medium) => {
        const summary = summarize(district, medium)
        const groups = Object.groupBy(summary.checks, basis)
        return (
          <li key={medium} className="flex gap-3 py-4">
            <span className="pt-1">
              <StatusIcon status={summary.status} />
            </span>
            <div>
              <p className="text-muted">{MEDIUM_LABEL[medium]}</p>
              <p className="text-lg font-bold">{sentence(summary, medium)}</p>
              {Object.entries(groups)
                .sort(([, a = []], [, b = []]) => b[0].month.localeCompare(a[0].month))
                .map(([text, checks = []]) => (
                  <p key={text} className="text-sm text-muted">
                    {checks.map((c) => c.label).join(' ')}: {text}
                    {isStale(checks[0].month) && (
                      <strong className="text-watch"> · {STALE_LABEL}</strong>
                    )}
                  </p>
                ))}
              {summary.checks.map((check) => {
                const kit = overruledKit(check)
                return (
                  kit && (
                    <p key={check.label} className="mt-1 text-sm font-semibold">
                      {check.label}: ชุดตรวจพกพาพบว่า{STATUS_LABEL[kit.status]}{' '}
                      แต่สถานะใช้ผลห้องปฏิบัติการ เพราะแม่นยำกว่า
                    </p>
                  )
                )
              })}
            </div>
          </li>
        )
      })}
      <li className="py-4 text-muted">ปลาและน้ำประปา ยังไม่พบผลตรวจ</li>
      <li className="py-4"><DrinkingNote /></li>
    </ul>
  )
}
