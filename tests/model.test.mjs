import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  select,
  status,
  steps,
  handoff,
  calendarFile,
  dateKey,
} from "../src/model.ts";
const now = +new Date(2026, 11, 31, 23, 59);
const items = seed(new Date(now)),
  [film, music] = items;
test("Local dates cross the year boundary", () => {
  assert.equal(dateKey(new Date(film.when)), "2027-01-02");
  assert.equal(new Date(film.when).getHours(), 19);
});
test("Past is newest first, upcoming is soonest first. Input is untouched", () => {
  const input = items.slice().reverse(),
    before = structuredClone(input);
  const result = (m) => select(input, now, m, "", "", "");
  assert.deepEqual(result("All"), items);
  assert.deepEqual(result("Upcoming"), items.slice(0, 6));
  assert.deepEqual(result("Past"), items.slice(6));
  assert.deepEqual(input, before);
});
test("At the exact deadline a scheduled release needs confirmation", () => {
  assert.equal(status(film, film.when - 1), "Scheduled");
  assert.equal(status(film, film.when), "Overdue");
  assert.equal(status({ ...film, live: true }, film.when), "Released");
  assert.equal(select(items, film.when, "Past", "", "Overdue", "")[0], film);
});
test("Checklist changes are reversible", () => {
  for (const [i, value] of [
    "Draft",
    "In progress",
    "In progress",
    "In progress",
    "In review",
    "Scheduled",
  ].entries())
    assert.equal(status({ ...film, done: film.done.slice(0, i) }, now), value);
});
test("Combined filters include creator and respect format", () => {
  assert.deepEqual(
    select(items, now, "Upcoming", "Music", "In review", " NILA "),
    [music],
  );
  assert.deepEqual(
    select(items, now, "Upcoming", "Film", "In review", "blue"),
    [],
  );
});
test("Handoff only mentions unfinished tasks from this format", () => {
  const text = handoff(music, now);
  assert.match(text, /Promo clip/);
  assert.ok(text.includes(music.notes));
  for (const s of [...music.done, ...steps("Film")])
    assert.ok(!text.includes(s));
  assert.match(handoff(film, now), /Checklist complete/);
});
test("Calendar export folds Unicode without splitting characters and escapes newlines", () => {
  const title = "🌙".repeat(40) + ",;\nEND:VEVENT";
  const data = calendarFile([
    { ...film, title, when: Date.UTC(2027, 0, 2, 15, 30) },
    music,
  ]);
  assert.ok(data.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  assert.equal(data.split("\r\nEND:VEVENT\r\n").length, 3);
  assert.ok(
    data
      .replaceAll("\r\n ", "")
      .includes("🌙".repeat(40) + "\\,\\;\\nEND:VEVENT"),
  );
  assert.match(data, /DTSTART:20270102T153000Z/);
  assert.ok(data.endsWith("END:VCALENDAR\r\n"));
});
