import { expect, test } from 'vitest'
import { isOfficialResult, parseThaiDate } from './feed'

test.each([
  [
    'สคพ.12 รายงานผลการตรวจวิเคราะห์ค่า สารหนู (As) ในตัวอย่างน้ำจาก แม่น้ำโขง ตำบลมุกดาหาร',
    true,
  ],
  [
    'Updated arsenic monitoring in Bokeo and Luang Prabang, Lao PDR, showed arsenic levels within standard limit in the Mekong River',
    true,
  ],
  [
    'สคพ.12 เข้าพบผู้ว่าราชการจังหวัดมุกดาหาร เพื่อรายงานสถานการณ์คุณภาพน้ำแม่น้ำโขง',
    false,
  ],
  ['ชี้แจงสถานการณ์คุณภาพน้ำแม่น้ำโขงกับรองผู้ว่าราชการจังหวัดอุบลราชธานี', false],
  ["MRC's New Joint Monitoring to Clarify Mekong Arsenic Levels", false],
])('%s is a result: %s', (title, expected) => {
  expect(isOfficialResult(title)).toBe(expected)
})

test.each([
  ['4 ธ.ค. 69', '2026-12-04'],
  ['26 พ.ย. 2569', '2026-11-26'],
])('reads %s as %s', (text, iso) => {
  expect(parseThaiDate(text)).toBe(iso)
})

test.each(['4 ธันวาคม 69', '4 ธ.ค. 690', '4 ธ.ค.'])('rejects %s', (text) => {
  expect(() => parseThaiDate(text)).toThrow()
})
