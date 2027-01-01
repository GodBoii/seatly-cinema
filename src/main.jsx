import { bookingPath, navigate, parseRoute, returnTo } from "./routes";
import React, {
  useEffect,
  useState,
  useMemo,
  useRef,
  lazy,
  Suspense,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Ticket,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  CircleHelp,
  X,
  Check,
  Printer,
  Box,
  Grid2X2,
  Eye,
  RotateCcw,
  Plus,
  Minus,
  Maximize,
  Minimize,
  Armchair,
  Move3D,
} from "lucide-react";
import {
  extras,
  extrasTotal,
  adjacent,
  site,
  services,
  routesFor,
  timesFor,
  stands,
  isArena,
  venueLabel,
  ticketDetails,
  day,
  slotKey,
  layout,
  money,
} from "./data";
import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import "./pages.css";
const Scene = lazy(() => import("./Scene"));
function Poster({ type }) {
  return (
    <span
      aria-hidden="true"
      className="poster"
      style={{
        backgroundPosition:
          (type % 2) * 100 + "% " + (Math.floor(type / 2) * 100) / 3 + "%",
      }}
    />
  );
}
function Page({ title, close, children, busy = false, wide = false }) {
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape" && !busy) close();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [busy, close]);
  return (
    <section
      className={"routePage" + (wide ? " fleetPage" : "")}
      aria-label={title}
    >
      <div className="pageHeading">
        <button
          className="round"
          aria-label="Back"
          disabled={busy}
          onClick={close}
        >
          <ArrowLeft />
        </button>
        <h1>{title}</h1>
      </div>
      {children}
    </section>
  );
}
async function api(path, method = "GET", body) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
const dateLabel = (date) =>
  new Date(date + "T12:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
function serviceTitle(t) {
  return services[t.type]?.[t.section || 0].name || site.name;
}
function Pass({ ticket: t, cancel }) {
  const [confirm, set] = useState(false);
  return (
    <article className="pass">
      <div className="art">
        <Poster type={t.type} />
      </div>
      <div className="row">
        <strong>{serviceTitle(t)}</strong>
        <small>DEMO · {t.id.slice(0, 8).toUpperCase()}</small>
      </div>
      <h3>{ticketDetails(t).route}</h3>
      {ticketDetails(t).operator}
      <p>
        {dateLabel(t.date)} · {t.time} IST
      </p>
      <div className="row">
        <b>
          {t.type === 1 && t.section === 1 ? "Preview only · " : ""}
          {t.seats.join(", ")}
        </b>
        <b>{money(t.total)}</b>
      </div>
      <p>{t.name}</p>
      {t.snacks?.map(
        (n, i) =>
          n > 0 && (
            <p key={i}>
              {n} × {extras[i].name}
            </p>
          ),
      )}
      <small>Sample reservation · Not valid for entry or travel</small>
      <div className="row actions">
        {confirm ? (
          <>
            <button onClick={() => set(false)}>Keep ticket</button>
            <button className="danger" onClick={() => cancel(t.id)}>
              Confirm cancellation
            </button>
          </>
        ) : (
          <>
            <button
              onClick={(e) => {
                let p = e.currentTarget.closest("article");
                p.classList.add("printing");
                window.print();
                p.classList.remove("printing");
              }}
            >
              <Printer size={16} />
              Print
            </button>
            <button onClick={() => set(true)}>Cancel ticket</button>
          </>
        )}
      </div>
    </article>
  );
}
function App() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [tickets, setTickets] = useState([]),
    [error, fail] = useState("");
  useEffect(() => {
    const sync = () => setRoute(parseRoute(location.hash));
    window.addEventListener("popstate", sync);
    window.addEventListener("seatly-route", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("seatly-route", sync);
    };
  }, []);
  const { page, type, section } = route;
  const booking = section !== undefined;

  const ticket =
    page === "ticket" ? tickets.find((t) => t.id === route.id) : null;

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      ({
        tickets: "My tickets",
        ticket: "Reservation confirmed",
        help: "How it works",
        review: "Review booking",
        details: "Booking details",
      }[page] ||
        services[type]?.[section]?.title ||
        site.name) + " · Seatly";
  }, [page, type, section]);
  async function refresh() {
    try {
      setTickets(await api("tickets"));
      fail("");
    } catch {
      fail("Could not reach the reservation server. Please retry.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  function openTickets() {
    refresh();
    navigate("/tickets");
  }
  async function cancel(id) {
    try {
      await api("tickets/" + id, "DELETE", {});
      await refresh();
      navigate("/tickets", { replace: true });
    } catch {
      fail("Cancellation failed. Check your connection.");
    }
  }
  return (
    <>
      <header className={page === "scene" ? "sceneHeader" : ""}>
        <button className="brand" onClick={() => navigate("/")}>
          <img src="/mark.svg" alt="" />
          {site.name}
        </button>
        <nav>
          <button
            className="helpButton"
            aria-label="Help"
            onClick={() => navigate("/help")}
          >
            <CircleHelp size={18} /> <span>How it works</span>
          </button>
          <button className="wallet" onClick={openTickets}>
            <Ticket size={19} />
            My tickets{tickets.length > 0 && <b>{tickets.length}</b>}
          </button>
        </nav>
      </header>
      {booking && (
        <Booking
          key={type + "-" + section}
          page={page}
          type={type}
          initialSection={section}
          done={(t) => {
            setTickets((old) => [t, ...old.filter((p) => p.id !== t.id)]);
            navigate("/tickets/" + t.id, { replace: true });
            refresh();
          }}
        />
      )}
      {!booking && (
        <Page
          title={
            page === "help"
              ? "How Seatly works"
              : page === "tickets"
                ? "My tickets"
                : ticket
                  ? "Reservation confirmed"
                  : "Ticket details"
          }
          close={() => returnTo()}
        >
          {page === "help" ? (
            <div className="help">
              <h3>Choose a trip or event</h3>
              <p>
                Open the fare at the bottom of the scene to choose a route or
                show, date and time. Times are in India Standard Time.
              </p>
              <h3>See the view</h3>
              <p>
                Drag to look around. Tap a seat to preview it, then add it to
                your booking. Use the map to compare rows or choose up to six
                seats.
              </p>
              <h3>Save a demo ticket</h3>
              <p>
                Reservations use sample schedules and shared local inventory. No
                payment is taken. Tickets are tied to this browser through a
                cookie. Print or cancel them in My tickets.
              </p>
            </div>
          ) : (
            <>
              {error && <p role="alert">{error}</p>}
              {page === "tickets" ? (
                tickets.length ? (
                  tickets.map((t) => (
                    <Pass key={t.id} ticket={t} cancel={cancel} />
                  ))
                ) : (
                  !error && (
                    <div className="empty">
                      <Ticket size={44} />
                      <h3>No tickets yet</h3>
                      <p>Reservations made in this browser will appear here.</p>
                      <button
                        className="primary"
                        onClick={() => {
                          navigate("/");
                        }}
                      >
                        Choose seats <ArrowRight />
                      </button>
                    </div>
                  )
                )
              ) : ticket ? (
                <Pass ticket={ticket} cancel={cancel} />
              ) : (
                <button className="primary" onClick={openTickets}>
                  View my tickets
                </button>
              )}
            </>
          )}
        </Page>
      )}
    </>
  );
}
function MapView({ model, inspect, selected, focus, busy, deck, type }) {
  const balcony = type === 7 && deck > 0;
  return (
    <div className="map">
      <strong>
        {type < 4 ? "Front" : ["Pitch", "Court", "Stage", "Screen"][type - 4]}
      </strong>
      <div
        className={balcony ? "boxMap" : undefined}
        style={{ "--n": model.cols + 1 }}
      >
        {balcony && (
          <>
            <b>Left</b>
            <b>Right</b>
          </>
        )}
        {model.seats
          .filter((s) => s.deck === deck)
          .map((s) => (
            <React.Fragment key={s.id}>
              {s.c === model.split && <span />}
              <button
                className={
                  (selected.includes(s.id)
                    ? "picked "
                    : s.premium
                      ? "premium "
                      : "") + (s === focus ? "current" : "")
                }
                style={
                  balcony
                    ? {
                        gridColumn: s.side === "Left" ? 1 : 2,
                        gridRow: 2 + (Math.abs(s.r) - 2) * 2 + s.c,
                      }
                    : undefined
                }
                aria-label={s.id + " " + s.tier + " " + money(s.price)}
                aria-pressed={selected.includes(s.id)}
                disabled={busy(s)}
                onClick={() => inspect(s)}
              >
                {s.id}
              </button>
            </React.Fragment>
          ))}
      </div>
    </div>
  );
}
function Booking({ page, type, done, initialSection }) {
  const path = bookingPath(initialSection);
  const saved = history.state?.draft;
  const draft =
    saved?.slot?.type === type &&
    (isArena(type) || saved.slot.section === initialSection)
      ? saved
      : null;
  const review = page === "review";
  function showStep(step) {
    skipOpening.current = true;
    setWide(false);
    onStandHover(-1);
    navigate(path + "/" + step, { draft: { slot, selected, deck } });
  }
  function resume() {
    if (
      history.state?.from === "#" + path ||
      (review && history.state?.from === "#" + path + "/details")
    )
      returnTo(path);
    else navigate(path, { replace: true, draft: { slot, selected, deck } });
  }
  const [slot, set] = useState(
      draft?.slot ?? {
        type,
        trip: 0,
        section: initialSection,
        date: day(1),
        time: timesFor({ type, section: initialSection })[0],
      },
    ),
    [selected, select] = useState(draft?.selected ?? []),
    [focus, look] = useState(null),
    [deck, level] = useState(draft?.deck ?? 0),
    [map, toggle] = useState(false),
    [taken, reserve] = useState([]),
    [sending, send] = useState(false),
    [error, fail] = useState(""),
    [full, expand] = useState(false),
    [noGL, fallback] = useState(false);
  const [wide, setWide] = useState(false),
    [hover, setHover] = useState(null);
  useEffect(() => {
    history.replaceState(
      { ...history.state, draft: { slot, selected, deck } },
      "",
    );
  }, [page, slot, selected, deck]);
  useEffect(() => {
    if (review && !selected.length && !sending)
      navigate(path, { replace: true });
  }, [review, selected.length, path, sending]);
  const skipOpening = useRef(page !== "scene" || !!draft?.selected?.length);
  const [standHover, onStandHover] = useState(-1);
  function chooseStand(section) {
    if (slot.section === section) {
      reset();
      return;
    }
    skipOpening.current = true;
    onStandHover(-1);
    change({ section });
  }
  const cam = useRef(null),
    key = slotKey(slot);
  const model = useMemo(
    () => layout(type, slot.trip, slot.section),
    [type, slot.trip, slot.section],
  );
  const busy = (s) => s.blocked || taken.includes(s.id);
  const startingPrice = Math.min(
    ...model.seats
      .filter((s) => type !== 7 || s.deck === deck)
      .map((s) => s.price),
  );
  const chosen = model.seats.filter((s) => selected.includes(s.id));
  const [quantity, count] = useState(2),
    [snacks, setSnacks] = useState([0, 0]);
  const total = chosen.reduce((v, s) => v + s.price, 0);
  function suggest() {
    const picks = adjacent(model.seats, model.split, quantity, busy, deck);
    if (!picks.length) {
      fail("No adjacent seats available. Try a smaller group or another time.");
      return;
    }
    select(picks.map((s) => s.id));
    inspect(picks[0]);
    return true;
  }
  function reset() {
    setHover(null);
    look(null);
    cam.current?.reset();
  }
  function change(patch) {
    set({ ...slot, ...patch });
    select([]);
    reset();
    fail("");
    reserve([]);
  }
  useEffect(() => {
    let live = true;
    async function update() {
      try {
        let data = await api("seats?slot=" + encodeURIComponent(key));
        if (live) {
          reserve(data);
          fail((msg) => (msg.startsWith("Offline") ? "" : msg));
        }
      } catch {
        if (live) fail("Offline. Reconnecting to the reservation server…");
      }
    }
    update();
    const interval = setInterval(update, 6000);
    return () => {
      live = false;
      clearInterval(interval);
    };
  }, [key]);
  useEffect(() => {
    if (taken.some((x) => selected.includes(x))) {
      select(selected.filter((x) => !taken.includes(x)));
      if (review) resume();
      fail("Another booking took a seat. Please check your selection.");
    }
  }, [taken]);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape" && page === "scene") {
        if (full) expand(false);
        else reset();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [full, page]);
  function inspect(s) {
    if (!busy(s)) {
      look(s);
      fail("");
    }
  }
  function add() {
    select(
      selected.includes(focus.id)
        ? selected.filter((x) => x !== focus.id)
        : [...selected, focus.id],
    );
    reset();
  }
  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    send(true);
    try {
      const ticket = await api("tickets", "POST", {
        ...slot,
        seats: selected,
        snacks,
        name: new FormData(e.target).get("name"),
      });
      reserve([...taken, ...selected]);
      select([]);
      reset();
      done(ticket);
    } catch (e) {
      resume();
      if (e.message === "409") {
        reserve(
          await api("seats?slot=" + encodeURIComponent(key)).catch(() => taken),
        );
        fail("A seat was just taken. Please choose again.");
      } else
        fail(
          e.message === "400"
            ? "Check the date, departure time and name."
            : "Unable to confirm. Check My tickets before retrying.",
        );
    } finally {
      send(false);
    }
  }
  const added = focus && selected.includes(focus.id);
  function nextSeat(offset) {
    const available = model.seats.filter((s) => !busy(s) && s.deck === deck);
    if (available.length)
      inspect(
        available[
          (available.indexOf(focus) + offset + available.length) %
            available.length
        ],
      );
  }
  const availableColor = model.publicBus
    ? model.service.colour
    : model.local
      ? "#6591b2"
      : [
          "#21477a",
          "#13647b",
          "#294c77",
          "#1c5e89",
          "#bf2436",
          "#1662b4",
          "#6e42a5",
          "#9e152d",
        ][type];
  return (
    <main
      className={
        "booking " +
        page +
        "Page" +
        (full && page === "scene" ? " cleanView" : "")
      }
    >
      <div className="toolbar">
        <h2>{serviceTitle(slot)}</h2>
        <span>{venueLabel(slot)}</span>
      </div>
      <div className="work">
        <section
          className={"viewer " + (full && page === "scene" ? "full" : "")}
        >
          {page !== "scene" ? null : !map ? (
            <Suspense fallback={<p>Preparing 3D…</p>}>
              <Scene
                key={type}
                {...{
                  model,
                  type,
                  deck,
                  focus,
                  selected,
                  taken,
                  inspect,
                  cam,
                  setWide,
                  setHover,
                  chooseStand,
                  onStandHover,
                  skipOpening,
                }}
                unavailable={() => {
                  fallback(true);
                  toggle(true);
                }}
              />
            </Suspense>
          ) : (
            <MapView
              {...{ model, type, deck, focus, selected, busy, inspect }}
            />
          )}
          <div className="tools">
            <div className="switch">
              <button
                disabled={noGL}
                aria-pressed={!map}
                className={!map ? "on" : ""}
                onClick={() => toggle(false)}
              >
                <Box />
                3D
              </button>
              <button
                aria-pressed={map}
                className={map ? "on" : ""}
                onClick={() => {
                  setHover(null);
                  setWide(false);
                  toggle(true);
                }}
              >
                <Grid2X2 />
                Map
              </button>
            </div>
            {type === 7 && (
              <select
                aria-label="Cinema level"
                className="cinemaLevel"
                value={deck}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (next) count((q) => Math.min(2, q));
                  setHover(null);
                  look(null);
                  fail("");
                  level(next);
                }}
              >
                <option value={0}>Main floor</option>
                <option value={1}>Lower balcony</option>
                <option value={2}>Upper balcony</option>
              </select>
            )}
            {model.bed && (
              <div className="switch">
                {["Lower", "Upper"].map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={i === deck}
                    className={i === deck ? "on" : ""}
                    onClick={() => {
                      level(i);
                      reset();
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
            <button
              className="round"
              aria-label="Toggle fullscreen"
              onClick={() => expand(!full)}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          </div>
          {!map && !focus && (
            <button
              className={"exterior " + (wide ? "emphasis" : "")}
              onClick={() => (wide ? reset() : cam.current?.exterior())}
            >
              {wide ? <Armchair size={16} /> : <Eye size={16} />}
              {wide ? "Choose seats" : type < 4 ? "Exterior" : "Full venue"}
            </button>
          )}
          {!map && (
            <div className="zoom">
              <button
                aria-label="Zoom in"
                onClick={() => cam.current?.zoom(0.8)}
              >
                <Plus />
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => cam.current?.zoom(1.25)}
              >
                <Minus />
              </button>
              <button aria-label="Reset view" onClick={reset}>
                <RotateCcw />
              </button>
            </div>
          )}
          {focus && !map && (
            <div className="compare">
              <button onClick={() => nextSeat(-1)} aria-label="Previous seat">
                <ArrowLeft size={17} />
              </button>
              <span>Compare seats</span>
              <button onClick={() => nextSeat(1)} aria-label="Next seat">
                <ArrowRight size={17} />
              </button>
            </div>
          )}
          {focus ? (
            <div className="detail" key={focus.id}>
              <button aria-label="Back to overview" onClick={reset}>
                <ArrowLeft />
              </button>
              <div>
                <b>
                  {focus.id} · {focus.tier}
                </b>
                <small>
                  {focus.side} · {money(focus.price)}
                </small>
              </div>
              {map && !noGL && (
                <button
                  aria-label="Preview in 3D"
                  onClick={() => toggle(false)}
                >
                  <Eye />
                  View
                </button>
              )}
              <button
                className="primary"
                disabled={busy(focus) || (!added && selected.length >= 6)}
                onClick={add}
              >
                {added
                  ? "Remove"
                  : busy(focus)
                    ? "Taken"
                    : selected.length >= 6
                      ? "Limit 6"
                      : "Add seat"}
              </button>
            </div>
          ) : (
            <div className="hint">
              {map ? <Armchair /> : <Move3D />}
              {wide
                ? isArena(type)
                  ? standHover >= 0
                    ? stands[standHover] + " stand · Select to enter"
                    : "Choose a stand · Drag to orbit"
                  : "Drag to orbit · Scroll to zoom"
                : hover && !map
                  ? hover.id + " · " + hover.tier + " · " + money(hover.price)
                  : noGL
                    ? "3D unavailable · Select on map"
                    : map
                      ? "Select a seat to see details"
                      : type === 7 && deck
                        ? "Tap a balcony seat on either side to preview"
                        : "Drag to rotate · Tap a seat to preview"}
            </div>
          )}
        </section>
        <div className="journeyBar">
          <button
            className="journeyLink"
            onClick={() => showStep("details")}
            aria-label="Booking details"
          >
            <b>{routesFor(slot)[slot.trip]}</b>
            <span>
              {dateLabel(slot.date)} · {slot.time} IST{" "}
              <ArrowUpRight size={14} />
            </span>
          </button>
          {isArena(type) && (
            <div className="standSwitch" aria-label="Stand">
              {stands.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={slot.section === i}
                  onClick={() => {
                    chooseStand(i);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {!chosen.length && (
            <button className="fastPick" onClick={suggest}>
              <Armchair size={17} /> Quick pick
            </button>
          )}
          <button
            className="bookingAction"
            onClick={() => showStep("details")}
            title="Trip, time and seats"
          >
            {total
              ? chosen.length +
                (chosen.length === 1 ? " seat · " : " seats · ") +
                money(total)
              : "From " + money(startingPrice)}
            <ArrowRight size={17} />
          </button>
        </div>
        {error && page === "scene" && (
          <p role="alert" className="sceneError">
            {error}
          </p>
        )}
      </div>
      {page === "details" && (
        <Page title={type < 4 ? "Your trip" : "Your event"} close={resume}>
          <aside>
            <div className="row">
              <b>{venueLabel(slot)}</b>
              <button onClick={resume}>
                View seats <ArrowRight size={15} />
              </button>
            </div>
            {model.local && (
              <small>
                Mumbai Local · Seat numbers are simulated for the preview.
              </small>
            )}
            <label>
              {type < 4 ? "Route" : "Event"}
              <select
                value={slot.trip}
                onChange={(e) => change({ trip: +e.target.value })}
              >
                {routesFor(slot).map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {isArena(type) && (
              <div className="stand">
                Stand
                <div className="sections" style={{ "--index": slot.section }}>
                  {stands.map((v, i) => (
                    <button
                      key={i}
                      aria-pressed={slot.section === i}
                      onClick={() => {
                        chooseStand(i);
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="dates">
              <label>
                Date
                <input
                  type="date"
                  value={slot.date}
                  min={day()}
                  max={day(90)}
                  onChange={(e) => change({ date: e.target.value })}
                />
              </label>
              <label>
                Time (IST)
                <select
                  value={slot.time}
                  onChange={(e) => change({ time: e.target.value })}
                >
                  {timesFor(slot).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="legend">
              <i style={{ background: map ? "#3363a0" : availableColor }} />
              Available
              <i />
              Selected
              <i />
              Taken
            </div>
            <div className="row">
              <b>Seats ({selected.length}/6)</b>
              <button
                disabled={!selected.length}
                onClick={() => {
                  select([]);
                  reset();
                }}
              >
                Clear
              </button>
            </div>
            {!chosen.length && (
              <div className="quick">
                <select
                  value={quantity}
                  onChange={(e) => count(+e.target.value)}
                  aria-label="Adjacent seat count"
                >
                  {Array.from(
                    {
                      length:
                        type === 7 && deck
                          ? 2
                          : Math.min(6, model.cols - model.split),
                    },
                    (_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1} {i ? "seats" : "seat"}
                      </option>
                    ),
                  )}
                </select>
                <button
                  onClick={() => {
                    if (suggest()) resume();
                  }}
                >
                  <Armchair size={16} />
                  Quick pick
                </button>
              </div>
            )}
            <div className="list" aria-live="polite">
              {chosen.length ? (
                chosen.map((s) => (
                  <button
                    key={s.id}
                    aria-label={"Remove seat " + s.id}
                    onClick={() => {
                      select(selected.filter((x) => s.id !== x));
                      reset();
                    }}
                  >
                    {s.id} <X size={14} />
                  </button>
                ))
              ) : (
                <small>Choose a seat in 3D or on the map.</small>
              )}
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <span>{total ? "Total" : "From"}</span>
              <h2>{money(total || startingPrice)}</h2>
            </div>
            <button
              className="primary"
              disabled={
                !total ||
                !slot.date ||
                Date.parse(slot.date + "T" + slot.time + ":00+05:30") <=
                  Date.now()
              }
              onClick={() => {
                setSnacks([0, 0]);
                showStep("review");
              }}
            >
              Review booking <ArrowRight />
            </button>
            <small>
              {!slot.date ||
              Date.parse(slot.date + "T" + slot.time + ":00+05:30") <=
                Date.now()
                ? "Choose a future date and time."
                : "Demo inventory · No payment required"}
            </small>
          </aside>
        </Page>
      )}
      {review && (
        <Page title="Review booking" busy={sending} close={resume}>
          <form onSubmit={submit}>
            <h3>{routesFor(slot)[slot.trip]}</h3>
            {venueLabel(slot)}
            <p>
              {dateLabel(slot.date)} · {slot.time} IST
            </p>
            {chosen.map((s) => (
              <p key={s.id} className="row">
                {s.id} · {s.tier}
                <b>{money(s.price)}</b>
              </p>
            ))}
            {type === 7 && (
              <div className="snacks">
                <b>Snacks · optional</b>
                {extras.map((extra, i) => (
                  <div className="row" key={i}>
                    <span>
                      {extra.name} · {money(extra.price)}
                    </span>
                    <select
                      aria-label={extra.name}
                      value={snacks[i]}
                      onChange={(e) =>
                        setSnacks(
                          snacks.map((n, j) => (j === i ? +e.target.value : n)),
                        )
                      }
                    >
                      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
            <label>
              Ticket holder
              <input
                required
                pattern=".*\S.*"
                name="name"
                autoComplete="name"
                placeholder="Full name"
                maxLength={70}
              />
            </label>
            <p className="row">
              Total <b>{money(total + extrasTotal(snacks))}</b>
            </p>
            <p>
              This demo reserves local seats only. No charge or travel
              entitlement.
            </p>
            <button className="primary" aria-busy={sending} disabled={sending}>
              {sending ? (
                "Reserving…"
              ) : (
                <>
                  Confirm reservation <Check />
                </>
              )}
            </button>
          </form>
        </Page>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
