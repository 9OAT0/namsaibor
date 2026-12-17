import type { ReactNode } from 'react'

const WIDE = 'M760-10C700 60 820 110 770 180S640 270 700 340 760 440 650 540'
const TALL = 'M-10 440C40 400 90 470 150 440S250 380 300 420 370 450 410 400'
const CURRENTS = [34, 78, 132, 200, 290]

function Currents({ path, tall, side }: { path: string; tall?: boolean; side: 1 | -1 }) {
  return CURRENTS.map((gap, i) => {
    const shift = side * (tall ? gap * 0.45 : gap)
    return (
      <path
        key={gap}
        d={path}
        transform={tall ? `translate(0 ${shift})` : `translate(${shift} 0)`}
        strokeWidth={i % 2 ? 1.5 : 3}
        strokeDasharray={['160 34', '90 60', '220 80', '60 90', '130 120'][i]}
        vectorEffect="non-scaling-stroke"
        className={`fill-none ${side === 1 ? 'stroke-pun-dark' : 'stroke-kram-light'}`}
      />
    )
  })
}

function Boat() {
  return (
    <svg viewBox="0 0 60 220" className="absolute right-[12%] bottom-10 hidden h-44 rotate-[24deg] lg:block">
      <path d="M36 6C58 70 56 160 36 214 22 160 20 70 36 6Z" className="fill-pun-dark" />
      <path d="M30 2C50 66 48 156 30 210 12 156 10 66 30 2Z" className="fill-boat" />
      <path d="M30 22C42 74 41 146 30 190 19 146 18 74 30 22Z" className="fill-boat-inner" />
      <path d="M21 70H39M20 106H40M22 142H38" strokeWidth="4" className="stroke-boat" />
      <circle cx="30" cy="164" r="13" className="fill-hat" />
      <path d="M30 164 41 157A13 13 0 0 1 35 176Z" className="fill-hat-shade" />
    </svg>
  )
}

export function RiverArt() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-kram" aria-hidden="true">
      <svg viewBox="0 0 1200 520" preserveAspectRatio="xMinYMid slice" className="hidden size-full lg:block">
        <Currents path={WIDE} side={-1} />
        <path d={`${WIDE}L1210 540V-10Z`} transform="translate(-16 0)" className="fill-mix" />
        <path d={`${WIDE}L1210 540V-10Z`} className="fill-pun" />
        <Currents path={WIDE} side={1} />
      </svg>
      <svg viewBox="0 0 400 560" preserveAspectRatio="none" className="size-full lg:hidden">
        <path d={`${TALL}V570H-10Z`} transform="translate(0 -7)" className="fill-mix" />
        <path d={`${TALL}V570H-10Z`} className="fill-pun" />
        <Currents path={TALL} tall side={1} />
      </svg>
      <Boat />
    </div>
  )
}

export function PageBand({ children }: { children: ReactNode }) {
  return (
    <header className="relative isolate overflow-hidden bg-kram pt-2 pb-11 text-white sm:pt-5 sm:pb-14">
      <div className="wrap max-w-3xl space-y-1">{children}</div>
      <svg
        viewBox="0 0 1200 40"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -bottom-px -z-10 h-9 w-full"
        aria-hidden="true"
      >
        <path d="M0 14C160-6 300 34 480 18S820-4 960 16 1120 26 1200 8V40H0Z" className="fill-mix" />
        <path d="M0 22C160 2 300 40 480 26S820 4 960 24 1120 32 1200 16V40H0Z" className="fill-pun" />
      </svg>
    </header>
  )
}
