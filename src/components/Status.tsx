import { STATUS_LABEL, type Status } from '~/water/water'

const COLOR: Record<Status, string> = {
  within: 'text-within',
  exceeds: 'text-exceeds',
  'no-data': 'text-nodata',
}

export function StatusShape({ status, x = 0, y = 0 }: { status: Status; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className={COLOR[status]}>
      {status === 'within' && (
        <>
          <circle r="8" className="fill-current" />
          <path d="M-3.5 0-1 3 4-3" strokeWidth="2" className="fill-none stroke-panel" />
        </>
      )}
      {status === 'exceeds' && <path d="M0-9 9 7H-9Z" className="fill-current" />}
      {status === 'no-data' && (
        <circle r="5" strokeWidth="2" className="fill-panel stroke-current" />
      )}
    </g>
  )
}

export function StatusIcon({ status }: { status: Status }) {
  return (
    <svg
      viewBox="-10 -10 20 20"
      className="inline size-5 shrink-0"
      role="img"
      aria-label={STATUS_LABEL[status]}
    >
      <StatusShape status={status} />
    </svg>
  )
}

export function SedimentIcon() {
  return (
    <svg viewBox="-10 -10 20 20" className="inline size-5 shrink-0" role="img" aria-label="ตะกอนดินเกินมาตรฐาน">
      <path d="M0-9 9 0 0 9-9 0Z" strokeWidth="1.5" className="fill-sediment stroke-panel" />
    </svg>
  )
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${COLOR[status]}`}>
      <svg viewBox="-10 -10 20 20" className="size-4" aria-hidden="true">
        <StatusShape status={status} />
      </svg>
      {STATUS_LABEL[status]}
    </span>
  )
}
