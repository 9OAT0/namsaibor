import { createFileRoute } from '@tanstack/react-router'
import { SourceLine } from '~/components/Source'
import { StatusBadge } from '~/components/Status'
import {
  SEDIMENT_PROTECTIVE,
  SEDIMENT_UNSAFE,
  SUBSTANCES,
  SUBSTANCE_LABEL,
  WATER_LIMIT,
  formatDate,
  water,
} from '~/water/water'

export const Route = createFileRoute('/about')({
  head: () => ({ meta: [{ title: 'เกี่ยวกับ | น้ำใสบ่' }] }),
  component: About,
})

function About() {
  return (
    <article className="wrap max-w-2xl space-y-8 py-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-bold">เกี่ยวกับน้ำใสบ่</h1>
        <p className="text-lg">
          เว็บทำเล่นที่รวมผลตรวจโลหะหนักในน้ำของอุบลฯ ไว้ที่เดียว
          ข้อมูลตรวจสอบล่าสุด {formatDate(water.checkedOn)}
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">วิธีอ่านผล</h2>
        <dl className="card space-y-3">
          <div>
            <dt><StatusBadge status="within" /></dt>
            <dd>ผลล่าสุดของทุกจุดที่มีข้อมูลไม่เกินเกณฑ์ ใช้ได้เฉพาะจุดและวันที่เก็บตัวอย่าง</dd>
          </div>
          <div>
            <dt><StatusBadge status="watch" /></dt>
            <dd>
              ใช้กับตะกอนดินที่มีสารหนูเกินค่าปกป้องสัตว์หน้าดิน {SEDIMENT_PROTECTIVE} มก./กก.
              แต่ยังไม่ถึงระดับไม่ปลอดภัย {SEDIMENT_UNSAFE} มก./กก.
            </dd>
          </div>
          <div>
            <dt><StatusBadge status="exceeds" /></dt>
            <dd>ผลล่าสุดของอย่างน้อยหนึ่งจุดเกินเกณฑ์</dd>
          </div>
          <div>
            <dt><StatusBadge status="no-data" /></dt>
            <dd>เรายังไม่พบผลตรวจ ไม่ได้แปลว่าปลอดภัย</dd>
          </div>
        </dl>
        <p>
          "ตรวจไม่พบ" รวมถึงค่าที่ต่ำจนเครื่องวัดไม่ได้ จึงไม่ได้แปลว่าเป็นศูนย์
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">เกณฑ์ในน้ำผิวดิน</h2>
        <table className="card w-full text-left tabular-nums">
          <tbody className="divide-y">
            {SUBSTANCES.map((s) => (
              <tr key={s}>
                <th scope="row" className="px-4 py-2 font-semibold">{SUBSTANCE_LABEL[s]}</th>
                <td className="px-4 py-2 text-right">ไม่เกิน {WATER_LIMIT[s]} มก./ล.</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-muted">
          ใช้กับแหล่งน้ำประเภทที่ 2–4 เกณฑ์แคดเมียมใช้ค่าสำหรับน้ำที่กระด้างไม่เกิน 100 มก./ล.
          ถ้ากระด้างกว่านั้น เกณฑ์คือ 0.05 มก./ล.
        </p>
        <SourceLine source={water.sources['std-surface']} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">เกณฑ์สารหนูในตะกอนดิน</h2>
        <table className="card w-full text-left tabular-nums">
          <tbody className="divide-y">
            <tr>
              <th scope="row" className="px-4 py-2 font-semibold">ปกป้องสัตว์หน้าดิน</th>
              <td className="px-4 py-2 text-right">ไม่เกิน {SEDIMENT_PROTECTIVE} มก./กก.</td>
            </tr>
            <tr>
              <th scope="row" className="px-4 py-2 font-semibold">ไม่ปลอดภัยต่อสัตว์หน้าดิน</th>
              <td className="px-4 py-2 text-right">ตั้งแต่ {SEDIMENT_UNSAFE} มก./กก.</td>
            </tr>
          </tbody>
        </table>
        <p className="text-sm text-muted">
          ค่า {SEDIMENT_PROTECTIVE} มก./กก. น้ำหนักแห้ง เป็นมาตรฐานตามประกาศ
          ค่านี้ใช้ปกป้องสัตว์หน้าดิน ไม่ใช่เกณฑ์สุขภาพคน และประกาศไม่ได้กำหนดค่าสารหนูเพื่อปกป้องคนผ่านห่วงโซ่อาหาร
        </p>
        <SourceLine source={water.sources['std-sediment']} />
        <p className="text-sm text-muted">
          ค่า {SEDIMENT_UNSAFE} มก./กก. ไม่อยู่ในประกาศ เป็นระดับที่ สคพ.12 ใช้ในรายงานตะกอนดิน
        </p>
        <SourceLine source={water.sources['epo12-sediment']} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">วิธีรวมผล</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            สถานะของอำเภอใช้ผลล่าสุดของแต่ละจุดและแต่ละสาร แล้วแสดงผลที่แย่ที่สุด
            จุดที่เกินเกณฑ์จึงไม่ถูกซ่อนด้วยผลใหม่ของจุดอื่น
          </li>
          <li>
            เมื่อผลขัดกัน เช่น ชุดตรวจพกพาเกินเกณฑ์แต่ผลห้องปฏิบัติการไม่เกิน
            เราแสดงทั้งสองผลพร้อมวิธีตรวจ และใช้ผลที่แย่กว่าเป็นสถานะรวม
            เพราะการบอกว่าไม่เกินทั้งที่เกินอันตรายกว่าการเตือนเกินจริง
            แม้ผลห้องปฏิบัติการจะเชื่อถือได้มากกว่า
          </li>
          <li>ผลที่ไม่ระบุวันเก็บตัวอย่าง ใช้เดือนที่ประกาศแทน และระบุไว้ข้างผล</li>
          <li>ค่า "ต่ำกว่า" ที่เท่ากับเกณฑ์พอดี นับว่าไม่เกินเกณฑ์</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">ข้อจำกัด</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>ผลตรวจในแม่น้ำใช้แทนน้ำประปา น้ำบาดาล หรือปลาไม่ได้</li>
          <li>รายงานไตรมาส 4/2569 บอกแค่รหัสจุด เราเทียบที่ตั้งจากรายงาน ส.ค. 2568</li>
          <li>สัญลักษณ์บนแผนที่บอกพื้นที่ ไม่ใช่พิกัดเก็บตัวอย่าง</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">ที่มา</h2>
        <ul className="space-y-2">
          {Object.entries(water.sources).map(([id, source]) => (
            <li key={id}><SourceLine source={source} /></li>
          ))}
        </ul>
      </section>
    </article>
  )
}
