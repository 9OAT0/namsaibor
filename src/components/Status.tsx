import { STATUS_LABEL, type Status } from '~/water/water'

const COLOR: Record<Status, string> = {
  within: 'text-within',
  exceeds: 'text-exceeds',
  'no-data': 'text-nodata',
}

export const TINT: Record<Status, string> = {
  within: 'bg-within/12',
  exceeds: 'bg-exceeds/12',
  'no-data': 'bg-nodata/12',
}

export function StatusRing({ status }: { status: Status }) {
  return (
    <span className={`grid size-48 place-items-center rounded-full ${TINT[status]}`}>
      <span className={`grid size-36 place-items-center rounded-full ${TINT[status]}`}>
        <span className="grid size-24 place-items-center rounded-full bg-panel shadow-[0_8px_24px_-8px_rgb(15_53_87/0.35)] [&_svg]:size-11">
          <StatusIcon status={status} />
        </span>
      </span>
    </span>
  )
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

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${COLOR[status]} ${TINT[status]}`}
    >
      <svg viewBox="-10 -10 20 20" className="size-4" aria-hidden="true">
        <StatusShape status={status} />
      </svg>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function StatusLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {(['within', 'exceeds', 'no-data'] as const).map((status) => (
        <StatusBadge key={status} status={status} />
      ))}
    </p>
  )
}
