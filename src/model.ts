export type Release = {
  id: string;
  title: string;
  by: string;
  type: "Film" | "Music";
  when: number;
  art: number;
  done: string[];
  live: boolean;
  notes: string;
};
export const steps = (type: Release["type"]) =>
  type === "Film"
    ? [
        "Final cut",
        "Poster & thumbnail",
        "Captions",
        "Credits & description",
        "Upload scheduled",
      ]
    : [
        "Master audio",
        "Cover art",
        "Credits & metadata",
        "Distribution delivery",
        "Promo clip",
      ];
export const pad = (v: number) => String(v).padStart(2, "0");
export function dateKey(d: Date) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}
export const timeKey = (d: Date) =>
  pad(d.getHours()) + ":" + pad(d.getMinutes());
export function status(r: Release, now: number) {
  if (r.live) return "Released";
  if (r.when <= now) return "Overdue";
  return [
    "Draft",
    "In progress",
    "In progress",
    "In progress",
    "In review",
    "Scheduled",
  ][r.done.length];
}
export function seed(now: Date): Release[] {
  const tracks: [
    string,
    string,
    Release["type"],
    number,
    number,
    number,
    string,
  ][] = [
    [
      "Event Horizon",
      "Asha Rao",
      "Film",
      2,
      19,
      5,
      "Check the public link after the premiere.",
    ],
    [
      "Blue Hour",
      "Nila Grey",
      "Music",
      4,
      10,
      4,
      "Cut a vertical teaser from the first chorus.",
    ],
    [
      "A Soft Place to Land",
      "Ira Sen",
      "Film",
      6,
      18,
      3,
      "Confirm the closing credit order.",
    ],
    [
      "Glasshouse",
      "Mira Lane",
      "Music",
      8,
      12,
      2,
      "Waiting for the final songwriter splits.",
    ],
    [
      "Last Ride Home",
      "Kai Ito",
      "Film",
      12,
      20,
      0,
      "Review the opening sequence with sound.",
    ],
    [
      "Second Skin",
      "Tara West",
      "Music",
      17,
      12,
      1,
      "Select a cover from the portrait shoot.",
    ],
    [
      "Phase Shift",
      "Lumen",
      "Music",
      -2,
      13,
      5,
      "Instrumental version archived.",
    ],
    [
      "Undertow",
      "Dev Roy",
      "Film",
      -5,
      11,
      5,
      "Festival cut and promo stills archived.",
    ],
    ["Red Wing", "Juno Vale", "Music", -9, 18, 5, "Radio edit delivered."],
    [
      "The Quiet Season",
      "Ana Das",
      "Film",
      -21,
      14,
      5,
      "Final credits approved.",
    ],
  ];
  return tracks.map(([title, by, type, offset, hour, n, notes], art) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    d.setHours(hour, 0, 0, 0);
    return {
      id: "demo-" + art,
      title,
      by,
      type,
      when: +d,
      art,
      done: steps(type).slice(0, n),
      notes,
      live: offset < 0,
    };
  });
}
export const states = [
  "Overdue",
  "Draft",
  "In progress",
  "In review",
  "Scheduled",
  "Released",
];
export const modes = ["All", "Upcoming", "Past"] as const;
export function select(
  items: Release[],
  now: number,
  mode: string,
  format: string,
  stage: string,
  query: string,
) {
  return items
    .filter(
      (r) =>
        (mode === "All" || (mode === "Past" ? r.when <= now : r.when > now)) &&
        (!format || r.type === format) &&
        (!stage || status(r, now) === stage) &&
        (r.title + " " + r.by)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const past = a.when <= now;
      const bPast = b.when <= now;
      if (past !== bPast) return past ? 1 : -1;
      return past ? b.when - a.when : a.when - b.when;
    });
}
export function handoff(r: Release, now: number) {
  const open = steps(r.type).filter((s) => !r.done.includes(s));
  return [
    r.title + " — " + r.by + " (" + r.type + ")",
    new Date(r.when).toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }) +
      " " +
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    status(r, now),
    open.length ? "Remaining • " + open.join(", ") : "Checklist complete",
    r.notes,
  ]
    .filter(Boolean)
    .join("\n");
}
export function calendarFile(items: Release[]) {
  const utc = (t: number) =>
    new Date(t).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const esc = (s: string) =>
    s
      .replaceAll("\\", "\\\\")
      .replace(/([,;])/g, "\\$1")
      .replace(/\r?\n|\r/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Aftercue//Release tracker//EN",
    ...items.flatMap((r) => [
      "BEGIN:VEVENT",
      "UID:" + r.id + "@aftercue.local",
      "DTSTAMP:" + utc(Date.now()),
      "DTSTART:" + utc(r.when),
      "SUMMARY:" + esc(r.title + " — " + r.by),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ]
    .map((line) => {
      let n = 0,
        out = "";
      for (const ch of line) {
        const bytes = new TextEncoder().encode(ch).length;
        if (n + bytes > 75) {
          out += "\r\n ";
          n = 1;
        }
        out += ch;
        n += bytes;
      }
      return out;
    })
    .join("\r\n");
}
