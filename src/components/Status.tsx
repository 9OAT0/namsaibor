import { STATUS_LABEL, type Status } from '~/water/water'

const COLOR: Record<Status, string> = {
  within: 'text-within',
  watch: 'text-watch',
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
      {status === 'watch' && (
        <>
          <rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" className="fill-current" />
          <path d="M0-4.5V1M0 3v1.5" strokeWidth="2" className="stroke-panel" />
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
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${COLOR[status]}`}>
      <svg viewBox="-10 -10 20 20" className="size-5" aria-hidden="true">
        <StatusShape status={status} />
      </svg>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function StatusLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {(['within', 'watch', 'exceeds', 'no-data'] as const).map((status) => (
        <StatusBadge key={status} status={status} />
      ))}
    </p>
  )
}
