import type { Source } from '~/water/water'

const KIND_LABEL: Record<Source['kind'], string> = {
  official: 'ทางการ',
  news: 'ข่าว',
}

export function SourceTag({ kind }: { kind: Source['kind'] }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-xs font-semibold ${kind === 'official' ? 'border-mun text-mun-text' : 'border-khong text-khong-text'}`}
    >
      {KIND_LABEL[kind]}
    </span>
  )
}

export function SourceLine({ source }: { source: Source }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm">
      <SourceTag kind={source.kind} />
      <a href={source.url} target="_blank" rel="noreferrer" className="link py-1">
        {source.publisher}
      </a>
      {source.published && <span className="text-muted">เผยแพร่ {source.published}</span>}
      {source.note && <span className="text-muted">{source.note}</span>}
    </p>
  )
}
