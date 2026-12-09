import { DrinkingNote } from './DrinkingNote'
import { StatusIcon } from './Status'
import {
  MEDIA,
  MEDIUM_LABEL,
  STALE_LABEL,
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
      return `ไม่เกินเกณฑ์ทั้ง ${checks.length} สารที่ตรวจ`
    case 'exceeds':
      return medium === 'sediment'
        ? `${flagged.join(' ')}เกินมาตรฐานที่ปกป้องสัตว์หน้าดิน`
        : `${flagged.join(' ')}เกินเกณฑ์`
    case 'no-data':
      return 'ยังไม่พบผลตรวจ'
  }
}

function basis({ month, dated, method, fromNews, disputed }: Summary['checks'][number]) {
  return [
    dated === 'sampled'
      ? `เก็บตัวอย่าง ${formatMonth(month)}`
      : `ประกาศ ${formatMonth(month)} ไม่ระบุวันเก็บ`,
    method,
    fromNews && 'จากข่าว',
    disputed && 'อีกผลไม่เกินเกณฑ์',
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
            </div>
          </li>
        )
      })}
      <li className="py-4 text-muted">ปลาและน้ำประปา ยังไม่พบผลตรวจ</li>
      <li className="py-4"><DrinkingNote /></li>
    </ul>
  )
}
