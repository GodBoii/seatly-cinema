import express from "express";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import {
  site,
  layout,
  valid,
  slotKey,
  extrasTotal,
  venueLabel,
  routesFor,
} from "./src/data.js";
process.chdir(import.meta.dirname);
const db = new DatabaseSync(process.env.DB_PATH || "reservations.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,owner TEXT,data TEXT);CREATE TABLE IF NOT EXISTS seats(slot TEXT, seat TEXT, ticket TEXT REFERENCES tickets(id) ON DELETE CASCADE,PRIMARY KEY(slot,seat))",
);
const app = express();
app.use("/api", express.json({ limit: "8kb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET" && !req.is("application/json"))
    return res.sendStatus(415);
  const owner = req.headers.cookie?.match(
    /(?:^|; *)seatly_cinema=([a-f0-9-]{36})(?:;|$)/,
  )?.[1];
  req.owner = owner || randomUUID();
  if (!owner)
    res.cookie("seatly_cinema", req.owner, {
      httpOnly: true,
      sameSite: "strict",
      maxAge: 31536000000,
    });
  next();
});
app.get("/api/tickets", (req, res) =>
  res.json(
    db
      .prepare("SELECT data FROM tickets WHERE owner=? ORDER BY rowid DESC")
      .all(req.owner)
      .map((r) => JSON.parse(r.data)),
  ),
);
app.get("/api/seats", (req, res) =>
  res.json(
    db
      .prepare("SELECT seat FROM seats WHERE slot=?")
      .all(String(req.query.slot))
      .map((r) => r.seat),
  ),
);
app.delete("/api/tickets/:id", (req, res) => {
  const { changes } = db
    .prepare("DELETE FROM tickets WHERE id=? AND owner=?")
    .run(req.params.id, req.owner);
  res.json({ cancelled: !!changes });
});
app.post("/api/tickets", (req, res) => {
  const {
    type,
    trip,
    time,
    date,
    name,
    seats,
    section = 0,
    snacks = [0, 0],
  } = req.body || {};
  const slot = { type, trip, time, date, section };
  if (
    !Array.isArray(snacks) ||
    snacks.length !== 2 ||
    snacks.some(
      (x) => !Number.isInteger(x) || x < 0 || x > (type === 7 ? 6 : 0),
    )
  )
    return res.sendStatus(400);
  if (
    !valid(slot) ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 70 ||
    !Array.isArray(seats) ||
    seats.length < 1 ||
    seats.length > 6
  )
    return res.sendStatus(400);
  const chosen = layout(type, trip, section).seats.filter(
    (s) => !s.blocked && seats.includes(s.id),
  );
  if (chosen.length !== seats.length) return res.sendStatus(400);
  const id = randomUUID(),
    ticket = {
      ...slot,
      ...(type === 2 && section > 0
        ? { operator: venueLabel(slot), route: routesFor(slot)[trip] }
        : {}),
      id,
      name: name.trim(),
      seats,
      snacks,
      total: extrasTotal(snacks) + chosen.reduce((n, s) => n + s.price, 0),
    };
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("INSERT INTO tickets VALUES(?,?,?)").run(
      id,
      req.owner,
      JSON.stringify(ticket),
    );
    const add = db.prepare("INSERT OR IGNORE INTO seats VALUES(?,?,?)");
    for (const seat of seats)
      if (!add.run(slotKey(slot), seat, id).changes) {
        db.exec("ROLLBACK");
        return res.sendStatus(409);
      }
    db.exec("COMMIT");
    res.json(ticket);
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
});
if (process.argv.includes("--dev")) {
  const { createServer } = await import("vite");
  app.use(
    (
      await createServer({
        server: {
          middlewareMode: true,
          fs: { deny: ["**/*.sqlite*", "**/.env*", "**/.git/**"] },
        },
        appType: "spa",
      })
    ).middlewares,
  );
} else app.use(express.static("dist"));
const port = Number(process.env.PORT || site.port);
const listener = app
  .listen(port, "127.0.0.1", () =>
    console.log(site.name + " ready on http://127.0.0.1:" + listener.address().port),
  )
  .on("error", (e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
