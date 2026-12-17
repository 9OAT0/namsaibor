import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { LimitBar } from '~/components/DistrictSummary'
import { PageBand } from '~/components/River'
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
    <article>
      <PageBand>
        <Link
          to="/district/$districtId"
          params={{ districtId: district.id }}
          className="inline-block py-2 underline underline-offset-4"
        >
          กลับไป{district.name}
        </Link>
        <h1 className="text-4xl leading-tight">{station.name}</h1>
        <p className="text-lg">
          {station.river} · {district.name}
        </p>
      </PageBand>
      <div className="wrap max-w-3xl space-y-10 py-8">
        {station.samples.map((sample) => (
          <section key={sample.medium + sample.period} className="sheet space-y-1">
            <h2 className="text-2xl">{MEDIUM_LABEL[sample.medium]}</h2>
            <p className="text-muted">เก็บตัวอย่าง {sample.period}
              {sample.method && ` · ${sample.method}`}
            </p>
            <ul className="divide-y">
              {results
                .filter((r) => r.medium === sample.medium && r.period === sample.period)
                .map((result) => (
                  <li key={result.substance} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="shrink-0">
                        <h3 className="font-semibold">{SUBSTANCE_LABEL[result.substance]}</h3>
                        <StatusBadge status={verdict(result)} />
                      </div>
                      <div className="min-w-0 text-right">
                        <p className="text-lg font-semibold tabular-nums">{formatValue(result)}</p>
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
      </div>
    </article>
  )
}
