// `npm test` (runs with TZ=Asia/Kolkata). Now is Monday 14 Dec 2026, 15:30.

import assert from "node:assert/strict"
import { test } from "node:test"

import { DEFAULT, canStep, describe, rangeSearch, readDay, readRange, spanOf } from "./range.ts"

const NOW = new Date(2026, 11, 14, 15, 30)
const at = (y, m, d, h = 0) => new Date(y, m - 1, d, h)
const span = (range) => {
  const { start, end, unit } = spanOf(range, NOW)
  return [start, end, unit]
}

test("the presets cover the right time", () => {
  assert.deepEqual(span({ preset: "today", step: 0 }), [at(2026, 12, 14), at(2026, 12, 15), "hour"])
  assert.deepEqual(span({ preset: "24h", step: 0 }), [at(2026, 12, 13, 16), at(2026, 12, 14, 16), "hour"])
  assert.deepEqual(span({ preset: "week", step: 0 }), [at(2026, 12, 14), at(2026, 12, 21), "day"])
  assert.deepEqual(span({ preset: "7d", step: 0 }), [at(2026, 12, 8), at(2026, 12, 15), "day"])
  assert.deepEqual(span({ preset: "30d", step: 0 }), [at(2026, 11, 15), at(2026, 12, 15), "day"])
  assert.deepEqual(span({ preset: "90d", step: 0 }), [at(2026, 9, 16), at(2026, 12, 15), "day"])
  assert.deepEqual(span({ preset: "month", step: 0 }), [at(2026, 12, 1), at(2027, 1, 1), "day"])
  assert.deepEqual(span({ preset: "year", step: 0 }), [at(2026, 1, 1), at(2027, 1, 1), "month"])
  assert.deepEqual(span({ preset: "6m", step: 0 }), [at(2026, 7, 1), at(2027, 1, 1), "month"])
  assert.deepEqual(span({ preset: "12m", step: 0 }), [at(2026, 1, 1), at(2027, 1, 1), "month"])
  assert.deepEqual(span({ preset: "all", step: 0 }), [null, at(2026, 12, 15), "month"])
})

test("weeks start on Monday, also on a Sunday", () => {
  const sunday = new Date(2026, 11, 20, 23, 0)
  assert.deepEqual(spanOf({ preset: "week", step: 0 }, sunday).start, at(2026, 12, 14))
})

test("← steps back one whole period", () => {
  assert.deepEqual(span({ preset: "today", step: -1 }), [at(2026, 12, 13), at(2026, 12, 14), "hour"])
  assert.deepEqual(span({ preset: "24h", step: -1 }), [at(2026, 12, 12, 16), at(2026, 12, 13, 16), "hour"])
  assert.deepEqual(span({ preset: "week", step: -2 }), [at(2026, 11, 30), at(2026, 12, 7), "day"])
  assert.deepEqual(span({ preset: "7d", step: -1 }), [at(2026, 12, 1), at(2026, 12, 8), "day"])
  assert.deepEqual(span({ preset: "month", step: -12 }), [at(2025, 12, 1), at(2026, 1, 1), "day"])
  assert.deepEqual(span({ preset: "year", step: -1 }), [at(2025, 1, 1), at(2026, 1, 1), "month"])
  assert.deepEqual(span({ preset: "6m", step: -1 }), [at(2026, 1, 1), at(2026, 7, 1), "month"])
})

test("a custom range keeps its length when stepping", () => {
  assert.deepEqual(span({ from: "2026-12-01", to: "2026-12-14", step: 0 }), [at(2026, 12, 1), at(2026, 12, 15), "day"])
  assert.deepEqual(span({ from: "2026-12-01", to: "2026-12-14", step: -1 }), [at(2026, 11, 17), at(2026, 12, 1), "day"])
  assert.deepEqual(span({ from: "2026-12-14", to: "2026-12-14", step: 0 }), [at(2026, 12, 14), at(2026, 12, 15), "hour"])
  assert.deepEqual(span({ from: "2026-01-01", to: "2026-12-14", step: 0 })[2], "month")
})

test("the address is read safely", () => {
  const read = (text) => readRange(new URLSearchParams(text))
  assert.deepEqual(read(""), DEFAULT)
  assert.deepEqual(read("range=30d"), { preset: "30d", step: 0 })
  assert.deepEqual(read("range=30d&step=-3"), { preset: "30d", step: -3 })
  assert.deepEqual(read("range=30d&step=4"), { preset: "30d", step: 0 }, "never into the future")
  assert.deepEqual(read("range=30d&step=-2.7"), { preset: "30d", step: -2 })
  assert.deepEqual(read("range=30d&step=-99999"), { preset: "30d", step: -1000 })
  assert.deepEqual(read("range=30d&step=abc"), { preset: "30d", step: 0 })
  assert.deepEqual(read("range=all&step=-2"), { preset: "all", step: 0 })
  assert.deepEqual(read("range=toString"), DEFAULT, "only real presets")
  assert.deepEqual(read("range=nope"), DEFAULT)
  assert.deepEqual(read("step=-1"), { preset: "7d", step: -1 }, "the default range, stepped")
  assert.deepEqual(read("range=nope&step=-2"), { preset: "7d", step: -2 })
  assert.deepEqual(read("from=2026-12-01&to=2026-12-14&step=-1"), { from: "2026-12-01", to: "2026-12-14", step: -1 })
  assert.deepEqual(read("from=2026-12-14&to=2026-12-01"), DEFAULT, "backwards")
  assert.deepEqual(read("from=2026-02-30&to=2026-03-01"), DEFAULT, "no 30 February")
  assert.deepEqual(read("from=2026-12-01&range=7d"), { preset: "7d", step: 0 }, "half a custom range")
})

test("days are read only when real", () => {
  assert.deepEqual(readDay("2028-02-29"), at(2028, 2, 29))
  assert.equal(readDay("2026-02-29"), null)
  assert.equal(readDay("2026-1-5"), null)
  assert.equal(readDay(null), null)
})

test("the address leaves out the default", () => {
  assert.equal(rangeSearch(DEFAULT), "")
  assert.equal(rangeSearch({ preset: "7d", step: -1 }), "step=-1")
  assert.equal(rangeSearch({ preset: "month", step: 0 }), "range=month")
  assert.equal(rangeSearch({ from: "2026-12-01", to: "2026-12-14", step: -2 }), "from=2026-12-01&to=2026-12-14&step=-2")
  for (const range of [DEFAULT, { preset: "7d", step: -3 }, { preset: "90d", step: -4 }, { preset: "all", step: 0 }, { from: "2026-11-02", to: "2026-11-09", step: 0 }]) {
    assert.deepEqual(readRange(new URLSearchParams(rangeSearch(range))), range, "reads back the same")
  }
})

test("the button says the menu's words, then the dates", () => {
  const say = (range) => describe(range, NOW)
  assert.equal(say({ preset: "7d", step: 0 }), "Last 7 days")
  assert.equal(say({ preset: "7d", step: -1 }), "1 – 7 Dec 2026")
  assert.equal(say({ preset: "30d", step: -1 }), "16 Oct – 14 Nov 2026")
  assert.equal(say({ preset: "today", step: -1 }), "Yesterday")
  assert.equal(say({ preset: "today", step: -2 }), "Sat 12 Dec")
  assert.equal(say({ preset: "24h", step: -1 }), "12 Dec, 16:00 – 13 Dec, 16:00")
  assert.equal(say({ preset: "month", step: -1 }), "November 2026")
  assert.equal(say({ preset: "year", step: -1 }), "2025")
  assert.equal(say({ preset: "6m", step: -1 }), "Jan – Jun 2026")
  assert.equal(say({ preset: "12m", step: -1 }), "Jan – Dec 2025")
  assert.equal(say({ preset: "12m", step: -2 }), "Jan – Dec 2024")
  assert.equal(describe({ preset: "6m", step: -1 }, new Date(2026, 2, 10)), "Apr – Sept 2025")
  assert.equal(describe({ preset: "12m", step: -1 }, new Date(2026, 2, 10)), "Apr 2024 – Mar 2025")
  assert.equal(say({ preset: "week", step: -3 }), "23 – 29 Nov 2026")
  assert.equal(say({ from: "2026-12-14", to: "2026-12-14", step: 0 }), "14 Dec 2026")
  assert.equal(say({ from: "2026-12-28", to: "2027-01-03", step: 0 }), "28 Dec 2026 – 3 Jan 2027")
})

test("all time can't step", () => {
  assert.equal(canStep({ preset: "all", step: 0 }), false)
  assert.equal(canStep({ preset: "7d", step: 0 }), true)
  assert.equal(canStep({ from: "2026-12-01", to: "2026-12-02", step: 0 }), true)
})
