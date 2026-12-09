import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { LimitBar } from '~/components/DistrictSummary'
import { NotFound } from '~/components/NotFound'
import { SourceLine } from '~/components/Source'
import { StatusBadge } from '~/components/Status'
import {
  MEDIUM_LABEL,
  SUBSTANCE_LABEL,
  findDistrict,
  formatLimit,
  formatValue,
  stationResults,
  valueNote,
  verdict,
  water,
} from '~/water/water'

export const Route = createFileRoute('/site/$siteId')({
  beforeLoad: ({ params }) => {
    if (!water.stations.some((s) => s.id === params.siteId)) throw notFound()
  },
  head: ({ params }) => {
    const station = water.stations.find((s) => s.id === params.siteId)
    return { meta: [{ title: `${station?.name ?? 'ไม่พบจุดตรวจ'} | น้ำใสบ่` }] }
  },
  component: SitePage,
  notFoundComponent: () => <NotFound>ไม่พบจุดตรวจนี้</NotFound>,
})

function SitePage() {
  const { siteId } = Route.useParams()
  const station = water.stations.find((s) => s.id === siteId)
  const district = findDistrict(station?.district)
  if (!station || !district) return null
  const results = stationResults(station)

  return (
    <article className="wrap max-w-2xl space-y-6 py-6">
      <header className="space-y-1">
        <Link
          to="/district/$districtId"
          params={{ districtId: district.id }}
          className="link inline-block py-2 text-sm"
        >
          กลับไป{district.name}
        </Link>
        <h1 className="text-3xl font-semibold">{station.name}</h1>
        <p className="text-lg text-muted">
          {station.river} · {district.name}
        </p>
      </header>
      {station.samples.map((sample) => (
        <section key={sample.medium + sample.period} className="card space-y-1">
          <h2 className="text-xl font-semibold">{MEDIUM_LABEL[sample.medium]}</h2>
          <p className="text-muted">เก็บตัวอย่าง {sample.period}
            {sample.method && ` · ${sample.method}`}
          </p>
          <ul className="divide-y">
            {results
              .filter((r) => r.medium === sample.medium && r.period === sample.period)
              .map((result) => (
                <li key={result.substance} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-medium">{SUBSTANCE_LABEL[result.substance]}</h3>
                      <StatusBadge status={verdict(result)} />
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-medium tabular-nums">{formatValue(result)}</p>
                      <p className="text-xs text-muted">{formatLimit(result)}</p>
                    </div>
                  </div>
                  <LimitBar result={result} status={verdict(result)} />
                  {valueNote(result) && <p className="mt-2 text-sm">{valueNote(result)}</p>}
                </li>
              ))}
          </ul>
          <SourceLine source={water.sources[sample.source]} />
        </section>
      ))}
    </article>
  )
}
