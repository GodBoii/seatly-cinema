import site from "../site.js";
export { site };
export const trips = { [site.type]: site.trips };
export const schedules = { [site.type]: site.schedule };
export const services = { [site.type]: site.services };

export function day(add = 0) {
  const d = new Date(Date.now() + 19800000 + 86400000 * add);
  return d.toISOString().slice(0, 10);
}
// Older tickets predate the MSRTC fleet and stored only a route index.
export function ticketDetails(ticket) {
  if (ticket.type === 2 && ticket.section === 1 && !ticket.operator) {
    return {
      operator: "Karnataka Sarige",
      route: ["Bengaluru → Mysuru", "Mysuru → Hassan", "Bengaluru → Tumakuru"][
        ticket.trip
      ],
    };
  }
  return {
    operator: ticket.operator ?? venueLabel(ticket),
    route: ticket.route ?? routesFor(ticket)[ticket.trip],
  };
}
export const serviceFor = ({ type, section = 0 }) => services[type]?.[section];
export const routesFor = (slot) => serviceFor(slot)?.routes || trips[slot.type];
export const timesFor = (slot) =>
  serviceFor(slot)?.times || schedules[slot.type];
export const stands = ["South", "East", "North", "West"];
export const isArena = (t) => t === 4 || t === 5;
export function venueLabel({ type, section = 0 }) {
  return (
    (type === 2 && section > 0
      ? "MSRTC · " + services[2][section].title
      : type === 3 && section > 0
        ? services[type][section].title
        : section === 1 && services[type]
          ? services[type][1].title
          : site.place) +
    (isArena(type) ? " · " + stands[section] + " stand" : "")
  );
}
export const slotKey = ({ type, trip, date, time, section = 0 }) =>
  [type, trip, date, time].join("/") +
  (section ? "/" + (type === 2 ? services[2][section].model : section) : "");
export function valid({ type, trip, date, time, section = 0 }) {
  return (
    (section === 0 ||
      (Number.isInteger(section) &&
        section > 0 &&
        !!services[type]?.[section]) ||
      (isArena(type) &&
        Number.isInteger(section) &&
        section >= 1 &&
        section < 4)) &&
    type === site.type &&
    Number.isInteger(trip) &&
    typeof date === "string" &&
    routesFor({ type, section })?.[trip] &&
    timesFor({ type, section }).includes(time) &&
    date >= day() &&
    date <= day(90) &&
    new Date(date + "T" + time + ":00+05:30").getTime() > Date.now() &&
    new Date(date + "T12:00Z").toISOString().startsWith(date)
  );
}
// The two bays beside the screen are ornamental. Each remaining box seats two.
export const balconyLevels = [3.34, 5.86];
export const boxCenter = (bay) => -8.5 + bay * 2.8;
function balconySeats(price) {
  const seats = [];
  for (const [level, height] of balconyLevels.entries()) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const bay = 2 + Math.floor(i / 2);
        const z = boxCenter(bay) + (i % 2 ? 0.56 : -0.56);
        const x = side * 5.55;
        seats.push({
          id: `B${level + 1}${side < 0 ? "L" : "R"}${i + 1}`,
          deck: level + 1,
          r: side * bay,
          c: i % 2,
          x,
          y: height - 0.3,
          z,
          yaw: Math.atan2(x, z + 11),
          price,
          premium: true,
          blocked: false,
          tier: level ? "Upper balcony" : "Lower balcony",
          side: side < 0 ? "Left" : "Right",
        });
      }
    }
  }
  return seats;
}
export function layout(t, trip = 0, section = 0) {
  const local = t === 1 && section === 1,
    publicBus = t === 2 && section > 0;
  const service = serviceFor({ type: t, section });
  const cols =
      t === 3
        ? service.cols
        : local
          ? 6
          : publicBus
            ? service.cols
            : [6, 4, 3, 6, 16, 14, 14, 10][t],
    rows =
      t === 3
        ? service.rows
        : local
          ? 10
          : publicBus
            ? 11
            : [14, 12, 6, 10, 10, 9, 10, 8][t];
  const sports = t >= 4,
    bed = t === 2 && !publicBus,
    split = publicBus ? 2 : bed ? 1 : cols / 2;
  const seats = [];
  for (let deck = 0; deck <= (bed ? 1 : 0); deck++)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const letter = String.fromCharCode(65 + (sports ? r : c));
        const id =
          (bed ? (deck ? "U" : "L") : "") +
          (sports ? letter + (c + 1) : r + 1 + letter);
        const premium =
          local || publicBus
            ? false
            : sports
              ? r >= 3 && r <= 5
              : bed
                ? !deck
                : r < 2;
        const tier = local
          ? "Second class"
          : publicBus
            ? service.tier
            : bed
              ? deck
                ? "Upper berth"
                : "Lower berth"
              : premium
                ? [
                    "Business",
                    "Executive",
                    "",
                    "Club",
                    "Club",
                    "Courtside view",
                    "Gold",
                    "Recliner",
                  ][t]
                : [
                    "Economy",
                    "Chair car",
                    "",
                    "Standard",
                    "General",
                    "Lower bowl",
                    "Silver",
                    "Classic",
                  ][t];
        const price = local
          ? [20, 15, 15][trip]
          : publicBus
            ? service.prices[trip]
            : Math.round(
                ([4250, 650, 950, service?.fare, 1200, 900, 1800, 280][t] *
                  (premium ? 1.55 : 1) *
                  (1 + trip * 0.12) *
                  (t !== 3 && section % 2 ? 0.8 : 1)) /
                  10,
              ) * 10;
        const gap =
          (c < split ? -1 : 1) *
          (sports
            ? 0.46
            : t === 0
              ? 0.26
              : local
                ? 0.246
                : t === 1
                  ? 0.28
                  : 0.35);
        const dx = publicBus
            ? cols === 5
              ? 0.399
              : 0.478
            : local
              ? 0.447
              : [0.513, 0.62, 0.76, 0.67, 0.72, 0.72, 0.74, 0.96][t],
          dz = publicBus
            ? 0.814
            : [0.87, 1.22, 1.98, 1.12, 1, 1, 1.06, 1.42][t];
        const x = publicBus
          ? c < 2
            ? -1.164 + (c + 0.5) * dx
            : 1.164 - (cols - c - 0.5) * dx
          : bed
            ? [-0.908, 0.286, 0.893][c]
            : (c - (cols - 1) / 2) * dx + gap;
        const y = sports ? r * (t === 7 ? 0.29 : 0.42) : deck * 1.15;
        const z = local
          ? [-6.23, -3.5, 0, 3.5, 6.23][Math.floor(r / 2)] +
            (r % 2 ? 0.657 : -0.657)
          : (r - (rows - 1) / 2) * dz;
        seats.push({
          id,
          r,
          c,
          x,
          y,
          z,
          price,
          tier,
          deck,
          premium,
          side: sports
            ? "Row " + letter
            : c === 0 || c === cols - 1
              ? "Window"
              : c === split - 1 || c === split
                ? "Aisle"
                : "Middle",
          blocked:
            (r * 31 + c * 7 + deck * 31 + t + trip + section * 5) % 13 === 3,
        });
      }
  if (t === 7) seats.push(...balconySeats(seats.find((s) => s.premium).price));
  const distance =
    t === 4
      ? section % 2
        ? 63
        : 43
      : t === 5
        ? section % 2
          ? 25
          : 17
        : t === 6
          ? 16
          : 0;
  return {
    seats,
    rows,
    cols,
    split,
    section,
    distance,
    local,
    publicBus,
    bed,
    trip,
    service,
  };
}
export const money = (n) => "₹" + n.toLocaleString("en-IN");
export const extras = [
  { name: "Salted popcorn", price: 180 },
  { name: "Cold drink", price: 110 },
];
export function extrasTotal(items) {
  return extras.reduce((n, item, i) => n + items[i] * item.price, 0);
}
export function adjacent(seats, split, count, busy, deck) {
  const options = [];
  for (let i = 0; i <= seats.length - count; i++) {
    const group = seats.slice(i, i + count);
    const start = group[0];
    if (
      group.every(
        (s) =>
          s.r === start.r &&
          s.deck === deck &&
          !busy(s) &&
          s.c < split === start.c < split,
      )
    ) {
      const score =
        Math.abs(group.reduce((sum, s) => sum + s.x, 0) / count) +
        Math.abs(start.z) * 0.43;
      options.push({ group, score });
    }
  }
  return options.sort((a, b) => a.score - b.score)[0]?.group || [];
}
