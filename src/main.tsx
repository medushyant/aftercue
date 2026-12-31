import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  CalendarPlus,
  ListMusic,
  Search,
  Plus,
  ChevronRight,
  ChevronLeft,
  Clapperboard,
  Music2,
  ArrowUpRight,
  SlidersHorizontal,
  X,
  Trash2,
  Copy,
  Download,
  Pencil,
  Clock3,
  Radio,
  CheckCircle2,
  Info,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/space-grotesk";
import "./style.css";
import {
  dateKey,
  timeKey,
  seed,
  steps,
  select,
  status,
  states,
  modes,
  handoff,
  pad,
  calendarFile,
  type Release,
} from "./model";
const KEY = "aftercue-v1";
const fmt = (ms: number, options: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleDateString("en-US", options);
const day = (t: number) =>
  fmt(t, { month: "short", day: "numeric", year: "numeric" });
const zone = Intl.DateTimeFormat()
  .resolvedOptions()
  .timeZone.replace("Asia/Calcutta", "Asia/Kolkata");
const nowMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
function artStyle(art: number) {
  if (!art)
    return {
      backgroundImage: "url(./eclipse.webp)",
      backgroundPosition: "70% 58%",
    };
  const i = art - 1;
  return {
    backgroundImage: "url(./art.webp)",
    backgroundSize: "302% 302%",
    backgroundPosition:
      [0.2, 50, 99.8][i % 3] + "% " + [0.2, 50, 99.8][Math.floor(i / 3)] + "%",
  };
}
function Cover({ art }: { art: number }) {
  return <span className="cover" style={artStyle(art)} />;
}
function Badge({ r, now }: { r: Release; now: number }) {
  const s = status(r, now);
  return (
    <span className="badge" data-status={s}>
      <i />
      {s}
    </span>
  );
}
function Type({ r }: { r: Release }) {
  return (
    <span className="medium">
      {r.type === "Film" ? <Clapperboard /> : <Music2 />}
      {r.type}
    </span>
  );
}
function Countdown({ seconds }: { seconds: number }) {
  return (
    <div role="timer" className="countdown" aria-label="Time until release">
      {[
        Math.floor(seconds / 86400),
        Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60,
        seconds % 60,
      ].map((v, i) => (
        <span key={i}>
          <b>{pad(v)}</b>
          <small>{["Days", "Hrs", "Min", "Sec"][i]}</small>
        </span>
      ))}
    </div>
  );
}
function saveCalendar(items: Release[]) {
  const url = URL.createObjectURL(
    new Blob([calendarFile(items)], { type: "text/calendar;charset=utf-8" }),
  );
  const el = document.createElement("a");
  el.href = url;
  el.download = "aftercue.ics";
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
type Panel = { r: Release; newItem?: boolean; editing?: boolean };
function App() {
  const [now, setNow] = useState(Date.now),
    [warning, warn] = useState(false);
  const [items, setItems] = useState<Release[]>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch {}
    return seed(new Date());
  });
  const [mode, setMode] = useState("All"),
    [format, setFormat] = useState(""),
    [stage, setStage] = useState(""),
    [query, setQuery] = useState(""),
    [filters, showFilters] = useState(false),
    [calendar, showCalendar] = useState(false),
    [month, setMonth] = useState(() => nowMonth(new Date())),
    [panel, open] = useState<Panel | null>(null),
    [notice, notify] = useState(""),
    [deleted, undo] = useState<Release | null>(null);
  const search = useRef<HTMLInputElement>(null),
    filterPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      warn(true);
    }
  }, [items]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (filterPanel.current?.contains(document.activeElement))
          filterPanel.current.querySelector("button")?.focus();
        showFilters(false);
      }
      if (
        !document.querySelector("dialog") &&
        document.activeElement !== search.current &&
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    function outside(e: MouseEvent) {
      if (!filterPanel.current?.contains(e.target as Node)) showFilters(false);
    }
    document.addEventListener("keydown", keys);
    document.addEventListener("mousedown", outside);
    return () => {
      clearInterval(timer);
      document.removeEventListener("keydown", keys);
      document.removeEventListener("mousedown", outside);
    };
  }, []);
  useEffect(() => {
    if (notice && !deleted) {
      const id = setTimeout(() => {
        notify("");
        undo(null);
      }, 6500);
      return () => clearTimeout(id);
    }
  }, [notice, deleted]);
  const all = select(items, now, "All", format, stage, query),
    up = all.filter((r) => r.when > now),
    next = select(items, now, "Upcoming", "", "", "")[0],
    list = select(items, now, mode, format, stage, query);
  const clear = () => {
    focusFirst("All", "", "", "");
    setMode("All");
    setFormat("");
    setStage("");
    setQuery("");
  };
  function add(date?: Date) {
    const d = date ? new Date(date) : new Date();
    if (!date) d.setDate(d.getDate() + 1);
    d.setHours(18, 0, 0, 0);
    open({
      newItem: true,
      editing: true,
      r: {
        id: crypto.randomUUID(),
        title: "",
        by: "",
        type: "Film",
        notes: "",
        art: 1,
        done: [],
        when: +d,
        live: false,
      },
    });
  }
  const active = Number(!!stage) + Number(!!format);
  const monthStart = (month.getDay() + 6) % 7;
  const dates = Array.from(
    {
      length:
        Math.ceil(
          (monthStart +
            new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) /
            7,
        ) * 7,
    },
    (_, i) =>
      new Date(month.getFullYear(), month.getMonth(), i + 1 - monthStart),
  );
  function focusFirst(m = mode, f = format, t = stage, q = query) {
    if (!calendar) return;
    const first = select(items, now, m, f, t, q)[0];
    if (first) setMonth(nowMonth(new Date(first.when)));
  }
  function view(c: boolean) {
    showCalendar(c);
    setMonth(nowMonth(new Date(list[0]?.when ?? now)));
    window.scrollTo(0, 0);
  }
  const empty = (
    <div className="empty">
      <Search size={26} />
      <h3>{items.length ? "No matching releases" : "Your slate is clear"}</h3>
      <button onClick={() => (items.length ? clear() : add())}>
        {items.length ? "Clear filters" : "Add a release"}
      </button>
    </div>
  );
  function row(r: Release) {
    return (
      <button className="row" key={r.id} onClick={() => open({ r })}>
        <span className="name">
          <Cover art={r.art} />
          <span>
            <strong>{r.title}</strong>
            <small>
              {r.by}
              <span className="phoneformat"> · {r.type}</span>
            </small>
          </span>
        </span>
        <Type r={r} />
        <span className="date">
          {day(r.when)} <small>{timeKey(new Date(r.when))}</small>
        </span>
        <span
          className="progress"
          aria-label={r.done.length + " of 5 tasks done"}
        >
          {steps(r.type).map((s) => (
            <i className={r.done.includes(s) ? "filled" : ""} key={s} />
          ))}
          <small>{r.done.length}/5</small>
        </span>
        <Badge r={r} now={now} />
        <ChevronRight />
      </button>
    );
  }
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => view(false)}>
            <img src="./mark.svg" alt="" />
            Aftercue
          </button>
          <nav>
            {["Releases", "Calendar"].map((label, i) => (
              <button
                key={label}
                aria-pressed={calendar === !!i}
                onClick={() => view(!!i)}
              >
                {i ? <CalendarDays /> : <ListMusic />}
                {label}
              </button>
            ))}
          </nav>
          <span className="zone">
            <Clock3 />
            {zone.replaceAll("_", " ")}
          </span>
          <button className="primary" onClick={() => add()}>
            <Plus />
            New release
          </button>
        </div>
      </header>
      <main className="wrap">
        {warning && (
          <p role="alert">
            Storage unavailable. Changes last only until you reload.
          </p>
        )}
        {!calendar && next && (
          <section
            className={"feature " + (next.art ? "alt" : "")}
            style={!next.art ? artStyle(0) : {}}
          >
            {next.art > 0 && (
              <div className="poster">
                <Cover art={next.art} />
              </div>
            )}
            <div className="featureText">
              <span className="kicker">
                <Radio />
                Up next
              </span>
              <h1>{next.title}</h1>
              <div className="metadata">
                <Type r={next} />
                <em />
                <span>{next.by}</span>
                <em />
                <span className="slot">
                  {day(next.when)} · {timeKey(new Date(next.when))}
                </span>
              </div>
              <button className="open" onClick={() => open({ r: next })}>
                View release <ArrowUpRight />
              </button>
            </div>
            <Countdown seconds={Math.ceil((next.when - now) / 1000)} />
          </section>
        )}
        <div className="title">
          <h2>
            {calendar ? "Calendar" : "Releases"}
            <span aria-live="polite" aria-atomic="true">
              {list.length}
              <span className="sr"> matching releases</span>
            </span>
          </h2>
          <div className="actions">
            <div className="search">
              <Search />
              <input
                ref={search}
                placeholder="Search releases"
                aria-label="Search releases or creators"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  focusFirst(mode, format, stage, e.target.value);
                }}
              />
              {query ? (
                <button
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery("");
                    focusFirst(mode, format, stage, "");
                    search.current?.focus();
                  }}
                >
                  <X />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </div>
            <div ref={filterPanel} className="filter">
              <button
                className="outline"
                aria-label={active ? "Filters " + active : "Filters"}
                title="Filter by format and status"
                aria-expanded={filters}
                onClick={() => showFilters(!filters)}
              >
                <SlidersHorizontal />
                <span>Filters</span>
                {active || ""}
              </button>
              {filters && (
                <div className="menu">
                  <label>
                    Format
                    <select
                      value={format}
                      onChange={(e) => {
                        setFormat(e.target.value);
                        focusFirst(mode, e.target.value);
                      }}
                    >
                      <option value="">All formats</option>
                      <option>Film</option>
                      <option>Music</option>
                    </select>
                  </label>
                  <label>
                    Status
                    <select
                      value={stage}
                      onChange={(e) => {
                        setStage(e.target.value);
                        focusFirst(mode, format, e.target.value);
                      }}
                    >
                      <option value="">All statuses</option>
                      {states.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <div className="between">
                    <button onClick={clear}>Reset</button>
                    <button
                      className="primary"
                      onClick={() => {
                        showFilters(false);
                        filterPanel.current?.querySelector("button")?.focus();
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              className="outline"
              aria-label="Export filtered releases to calendar"
              title="Export filtered releases (.ics)"
              disabled={!list.length}
              onClick={() => saveCalendar(list)}
            >
              <Download />
            </button>
          </div>
        </div>
        <div className="tabs">
          {modes.map((s, i) => (
            <button
              key={s}
              aria-pressed={s === mode}
              onClick={() => {
                setMode(s);
                focusFirst(s);
              }}
            >
              {s}
              <span>{[all.length, up.length, all.length - up.length][i]}</span>
            </button>
          ))}
          {active > 0 && (
            <button
              className="reset"
              aria-label="Clear format and status"
              onClick={() => {
                setStage("");
                setFormat("");
                focusFirst(mode, "", "");
              }}
            >
              {[format, stage].filter(Boolean).join(" · ")} <X />
            </button>
          )}
        </div>
        {!calendar ? (
          list.length ? (
            <section className="list">
              <div className="row labels">
                {[
                  "Release",
                  "Format",
                  "Release date",
                  "Checklist",
                  "Status",
                ].map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
              {list.map(row)}
            </section>
          ) : (
            empty
          )
        ) : (
          <section className="calendar">
            <div className="between">
              <h3>{fmt(+month, { month: "long", year: "numeric" })}</h3>
              <button onClick={() => setMonth(nowMonth(new Date()))}>
                Today
              </button>
              {[-1, 1].map((i) => (
                <button
                  className="outline"
                  key={i}
                  aria-label={i === 1 ? "Next month" : "Previous month"}
                  onClick={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() + i, 1),
                    )
                  }
                >
                  {i === 1 ? <ChevronRight /> : <ChevronLeft />}
                </button>
              ))}
            </div>
            <div className="grid">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((s) => (
                <small key={s}>{s}</small>
              ))}
              {dates.map((d) => (
                <div
                  key={+d}
                  className={d.getMonth() === month.getMonth() ? "" : "dim"}
                >
                  <button
                    aria-label={"Add on " + day(+d)}
                    className={
                      dateKey(d) === dateKey(new Date(now)) ? "today" : ""
                    }
                    onClick={() => add(d)}
                  >
                    {d.getDate()}
                  </button>
                  {list
                    .filter((r) => dateKey(new Date(r.when)) === dateKey(d))
                    .map((r) => (
                      <button
                        className="event"
                        key={r.id}
                        title={r.title}
                        onClick={() => open({ r })}
                      >
                        <Cover art={r.art} />
                        <strong>{r.title}</strong>
                      </button>
                    ))}
                </div>
              ))}
            </div>
            {list
              .filter(
                (r) =>
                  r.when >= +month &&
                  r.when <
                    +new Date(month.getFullYear(), month.getMonth() + 1, 1),
              )
              .sort((a, b) => a.when - b.when)
              .map(row)}
            {!list.some(
              (r) => nowMonth(new Date(r.when)).getTime() === +month,
            ) && <p className="empty">No matching releases this month.</p>}
          </section>
        )}
        <footer>
          <span>
            <Info /> {warning ? "Session only" : "Saved on this device"} ·
            Sample studio
          </span>
          <span>Times in {zone}</span>
        </footer>
      </main>
      {panel && (
        <Editor
          key={panel.r.id}
          panel={panel}
          items={items}
          now={now}
          close={() => open(null)}
          save={(r) => {
            setItems([r, ...items.filter((x) => x.id !== r.id)]);
            open(null);
            if (panel.newItem) clear();
            if (calendar) setMonth(nowMonth(new Date(r.when)));
            notify(panel.newItem ? "Release added" : "Changes saved");
            undo(null);
          }}
          remove={() => {
            setItems(items.filter((x) => x.id !== panel.r.id));
            open(null);
            undo(panel.r);
            notify("Release removed");
          }}
        />
      )}
      {notice && (
        <div className="toast" role="status">
          <CheckCircle2 />
          {notice}
          {deleted && (
            <button
              onClick={() => {
                setItems([...items, deleted]);
                undo(null);
                notify("Release restored");
              }}
            >
              Undo
            </button>
          )}
          {deleted && (
            <button
              aria-label="Dismiss"
              onClick={() => {
                undo(null);
                notify("");
              }}
            >
              <X />
            </button>
          )}
        </div>
      )}
    </>
  );
}
function Editor({
  panel,
  items,
  now,
  close,
  save,
  remove,
}: {
  panel: Panel;
  items: Release[];
  now: number;
  close: () => void;
  save: (r: Release) => void;
  remove: () => void;
}) {
  const [r, set] = useState(panel.r),
    [editing, edit] = useState(panel.editing),
    [copy, copied] = useState("Copy handoff"),
    [confirm, ask] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
      else
        document
          .querySelector<HTMLButtonElement>("header .primary")
          ?.focus({ preventScroll: true });
    };
  }, []);
  const d = new Date(r.when),
    [date, setDate] = useState(dateKey(d)),
    [time, setTime] = useState(timeKey(d));
  const when = +new Date(date + "T" + time),
    valid =
      !!r.title.trim() &&
      !!r.by.trim() &&
      Number.isFinite(when) &&
      date === dateKey(new Date(when)) &&
      time === timeKey(new Date(when)) &&
      date.length === 10;
  const clash = items.find(
    (x) => x.id !== r.id && Math.abs(x.when - when) < 3600000,
  );
  const checklists = useRef<Record<string, string[]>>({});
  const patch = (change: Partial<Release>) => {
    set({ ...r, ...change });
    copied("Copy handoff");
  };
  const changed = JSON.stringify(r) !== JSON.stringify(panel.r);
  return (
    <dialog
      ref={dialog}
      aria-label={
        panel.newItem
          ? "New release"
          : editing
            ? "Edit release"
            : "Release details"
      }
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current && !editing && !changed) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid && !confirm)
            save({
              ...r,
              when,
              title: r.title.trim(),
              by: r.by.trim(),
              live: r.live && when <= now,
            });
        }}
      >
        <div className="between">
          <h3>
            {panel.newItem
              ? "New release"
              : editing
                ? "Edit release"
                : "Release details"}
          </h3>
          {!editing && (
            <button type="button" onClick={() => edit(true)}>
              <Pencil />
              Edit
            </button>
          )}
          <button
            className="close"
            aria-label="Close"
            type="button"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {editing ? (
          <>
            <label>
              Title
              <input
                required
                maxLength={80}
                placeholder="Release title"
                value={r.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </label>
            <label>
              Artist or director
              <input
                required
                maxLength={50}
                value={r.by}
                placeholder="Creator name"
                onChange={(e) => patch({ by: e.target.value })}
              />
            </label>
            <label>
              Format
              <select
                value={r.type}
                onChange={(e) => {
                  checklists.current[r.type] = r.done;
                  patch({
                    type: e.target.value as Release["type"],
                    done: checklists.current[e.target.value] ?? [],
                  });
                }}
              >
                <option>Film</option>
                <option>Music</option>
              </select>
            </label>
            {panel.r.type !== r.type && panel.r.done.length > 0 && (
              <small>
                Each format has its own checklist. Switch back before saving to
                restore your checks.
              </small>
            )}
            <div className="split">
              <label>
                Release date
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                Time
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>
            <small role="status" className={clash ? "clash" : ""}>
              {zone} {clash && " · Within an hour of " + clash.title}
            </small>
            {when <= now && !r.live && (
              <small className="clash">
                This time has passed. Confirm publication below or save as
                overdue.
              </small>
            )}
            <label>Artwork</label>
            <div className="gallery">
              {Array.from({ length: 10 }, (_, i) => (
                <button
                  type="button"
                  key={i}
                  aria-label={"Cover " + (i + 1)}
                  aria-pressed={r.art === i}
                  onClick={() => patch({ art: i })}
                >
                  <Cover art={i} />
                </button>
              ))}
            </div>
            <label>
              Production notes
              <textarea
                rows={2}
                maxLength={800}
                value={r.notes}
                onChange={(e) => patch({ notes: e.target.value })}
              />
            </label>
          </>
        ) : (
          <>
            <div className="summary">
              <Cover art={r.art} />
              <div>
                <Badge r={r} now={now} />
                <h2>{r.title}</h2>
                <small>
                  {r.by} · {r.type}
                </small>
              </div>
            </div>
            <p>
              <CalendarDays />
              {day(r.when)} · {time} · {zone}
            </p>
            {r.notes && <blockquote>{r.notes}</blockquote>}
          </>
        )}
        <div className="between">
          <strong>Launch checklist</strong>
          <small>{r.done.length} of 5</small>
        </div>
        <div className="checks">
          {steps(r.type).map((s) => (
            <label key={s}>
              <input
                type="checkbox"
                checked={r.done.includes(s)}
                onChange={(e) =>
                  patch({
                    done: e.target.checked
                      ? [...r.done, s]
                      : r.done.filter((x) => x !== s),
                  })
                }
              />
              {s}
            </label>
          ))}
        </div>
        {when <= now && (
          <label className="published">
            <input
              type="checkbox"
              checked={r.live}
              onChange={(e) => patch({ live: e.target.checked })}
            />
            Confirmed published
          </label>
        )}
        {!editing && (
          <div className="utils">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(handoff(r, now));
                  copied("Copied");
                } catch {
                  copied("Select text below");
                }
              }}
            >
              <Copy />
              {copy}
            </button>
            <button type="button" onClick={() => saveCalendar([r])}>
              <CalendarPlus />
              Calendar
            </button>
          </div>
        )}
        {copy === "Select text below" && (
          <textarea readOnly value={handoff(r, now)} />
        )}
        <div className="foot">
          {confirm && <strong>Delete?</strong>}
          {!panel.newItem && !confirm && (
            <button
              type="button"
              aria-label="Delete release"
              className="danger"
              onClick={() => ask(true)}
            >
              <Trash2 />
            </button>
          )}
          {confirm ? (
            <>
              <button type="button" onClick={() => ask(false)}>
                Keep
              </button>
              <button type="button" className="danger" onClick={remove}>
                Delete release
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={close}>
                {changed || editing ? "Cancel" : "Close"}
              </button>
              {(editing || changed) && (
                <button className="primary" disabled={!valid}>
                  {panel.newItem ? "Create release" : "Save changes"}
                </button>
              )}
            </>
          )}
        </div>
      </form>
    </dialog>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
