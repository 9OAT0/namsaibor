import { DrinkingNote } from './DrinkingNote'
import { StatusIcon } from './Status'
import { MEDIA, MEDIUM_LABEL, STALE_LABEL, formatMonth, isStale, summarize, type District } from '~/water/water'

function sentence({ status, checks, flagged }: ReturnType<typeof summarize>) {
  switch (status) {
    case 'within':
      return `ไม่เกินเกณฑ์ทั้ง ${checks.length} สารที่ตรวจ`
    case 'watch':
      return `${flagged.join(' ')}ควรเฝ้าระวัง`
    case 'exceeds':
      return `${flagged.join(' ')}เกินเกณฑ์`
    case 'no-data':
      return 'ยังไม่พบผลตรวจ'
  }
}

export function DistrictSummary({ district }: { district: District }) {
  return (
    <ul className="divide-y">
      {MEDIA.map((medium) => {
        const summary = summarize(district, medium)
        const groups = Object.groupBy(summary.checks, (c) => `${c.month} ${c.dated}`)
        return (
          <li key={medium} className="flex gap-3 py-4">
            <span className="pt-1">
              <StatusIcon status={summary.status} />
            </span>
            <div>
              <p className="text-muted">{MEDIUM_LABEL[medium]}</p>
              <p className="text-lg font-bold">{sentence(summary)}</p>
              {Object.entries(groups)
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([key, checks = []]) => {
                  const { month, dated } = checks[0]
                  return (
                    <p key={key} className="text-sm text-muted">
                      {dated === 'sampled'
                        ? `เก็บตัวอย่าง ${formatMonth(month)}`
                        : `ประกาศ ${formatMonth(month)} ไม่ระบุวันเก็บ`}
                      :{' '}
                      {checks.map((c) => c.label).join(' ')}
                      {isStale(month) && <strong className="text-watch"> · {STALE_LABEL}</strong>}
                    </p>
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
