import { createFileRoute } from '@tanstack/react-router'
import { PageBand } from '~/components/River'
import { SourceLine } from '~/components/Source'
import { StatusBadge } from '~/components/Status'
import {
  SEDIMENT_LIMIT,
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

const REPORT_URL = `https://github.com/9OAT0/namsaibor/issues/new?${new URLSearchParams({
  title: 'แจ้งข้อมูลผิด: ',
  body: 'อำเภอหรือหน้าที่ผิด:\n\nข้อมูลที่ถูกต้อง:\n\nลิงก์แหล่งที่มา:\n',
})}`

function About() {
  return (
    <article>
      <PageBand>
        <h1 className="text-5xl leading-tight">เกี่ยวกับน้ำใสบ่</h1>
        <p className="text-lg">
          เว็บทำเล่นที่รวมผลตรวจโลหะหนักในน้ำของอุบลฯ ไว้ที่เดียว
          ข้อมูลตรวจสอบล่าสุด {formatDate(water.checkedOn)}
        </p>
      </PageBand>
      <div className="wrap max-w-3xl space-y-10 py-8">
        <section className="space-y-3">
          <h2 className="text-2xl">วิธีอ่านผล</h2>
          <dl className="sheet space-y-3">
            <div>
              <dt><StatusBadge status="within" /></dt>
              <dd>ผลล่าสุดของทุกจุดที่มีข้อมูลไม่เกินเกณฑ์ ใช้ได้เฉพาะจุดและวันที่เก็บตัวอย่าง</dd>
            </div>
            <div>
              <dt><StatusBadge status="exceeds" /></dt>
              <dd>
                ผลล่าสุดของอย่างน้อยหนึ่งจุดเกินเกณฑ์ สำหรับตะกอนดินหมายถึงเกินมาตรฐานที่ปกป้องสัตว์หน้าดิน
              </dd>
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
          <h2 className="text-2xl">เกณฑ์ในน้ำผิวดิน</h2>
          <table className="w-full border-y-2 border-ink text-left tabular-nums">
            <tbody className="divide-y">
              {SUBSTANCES.map((s) => (
                <tr key={s}>
                  <th scope="row" className="py-2 font-medium">{SUBSTANCE_LABEL[s]}</th>
                  <td className="py-2 text-right">ไม่เกิน {WATER_LIMIT[s]} มก./ล.</td>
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
          <h2 className="text-2xl">เกณฑ์สารหนูในตะกอนดิน</h2>
          <table className="w-full border-y-2 border-ink text-left tabular-nums">
            <tbody>
              <tr>
                <th scope="row" className="py-2 font-medium">ปกป้องสัตว์หน้าดิน</th>
                <td className="py-2 text-right">ไม่เกิน {SEDIMENT_LIMIT} มก./กก. น้ำหนักแห้ง</td>
              </tr>
            </tbody>
          </table>
          <p className="text-sm text-muted">
            เป็นมาตรฐานเดียวสำหรับสารหนูในตะกอนตามประกาศ ใช้ปกป้องสัตว์หน้าดิน ไม่ใช่เกณฑ์สุขภาพคน
            และประกาศไม่ได้กำหนดค่าสารหนูเพื่อปกป้องคนผ่านห่วงโซ่อาหาร
          </p>
          <SourceLine source={water.sources['std-sediment']} />
          <p className="text-sm text-muted">
            รายงานของ สคพ.12 ยังอ้างระดับไม่ปลอดภัยต่อสัตว์หน้าดิน 33 มก./กก.
            ค่านี้ไม่อยู่ในประกาศ เว็บนี้จึงไม่ใช้ตัดสินผล
          </p>
          <SourceLine source={water.sources['epo12-sediment']} />
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl">วิธีรวมผล</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              สถานะของอำเภอใช้ผลล่าสุดของแต่ละจุดและแต่ละสาร แล้วแสดงผลที่แย่ที่สุด
              จุดที่เกินเกณฑ์จึงไม่ถูกซ่อนด้วยผลใหม่ของจุดอื่น
            </li>
            <li>
              ถ้าในอำเภอมีผลห้องปฏิบัติการ สถานะใช้ผลนั้น เพราะแม่นยำกว่าชุดตรวจพกพา
              ถ้าชุดตรวจพกพาให้ผลต่างออกไป เราแสดงไว้ใต้สถานะเสมอ
              ถ้ามีแต่ผลชุดตรวจพกพา สถานะใช้ผลนั้น
            </li>
            <li>ผลที่ไม่ระบุวันเก็บตัวอย่าง ใช้เดือนที่ประกาศแทน และระบุไว้ข้างผล</li>
            <li>ค่า "ต่ำกว่า" ที่เท่ากับเกณฑ์พอดี นับว่าไม่เกินเกณฑ์</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl">ข้อจำกัด</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>ผลตรวจในแม่น้ำใช้แทนน้ำประปา น้ำบาดาล หรือปลาไม่ได้</li>
            <li>รายงานไตรมาส 4/2569 บอกแค่รหัสจุด เราเทียบที่ตั้งจากรายงาน ส.ค. 2568</li>
            <li>สัญลักษณ์บนแผนที่บอกพื้นที่ ไม่ใช่พิกัดเก็บตัวอย่าง</li>
          </ul>
        </section>

        <section id="report" className="space-y-3">
          <h2 className="text-2xl">แจ้งข้อมูลผิด</h2>
          <div className="space-y-2">
            <p>ถ้าเจอตัวเลข วันที่ หรือจุดตรวจที่ผิด แจ้งได้พร้อมลิงก์แหล่งที่มา</p>
            <a href={REPORT_URL} target="_blank" rel="noreferrer" className="link inline-block py-1">
              แจ้งผ่าน GitHub Issues
            </a>
            <p className="text-sm text-muted">
              ต้องมีบัญชี GitHub และทุกคนอ่านข้อความได้ อย่าใส่ข้อมูลส่วนตัว
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl">ที่มา</h2>
          <ul className="sheet space-y-2">
            {Object.entries(water.sources).map(([id, source]) => (
              <li key={id}><SourceLine source={source} /></li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  )
}
