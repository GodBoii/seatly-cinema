import { site } from "./data.js";

const type = site.type;
const fleet = site.services;
const base = "/" + site.name.toLowerCase();
export const categoryPath = () => base;
export function bookingPath(section = 0) {
  const item = fleet?.[section];
  const slug = item?.model || item?.title.toLowerCase().replaceAll(" ", "-");
  return slug ? base + "/" + slug : base;
}

export function parseRoute(hash) {
  const path = hash.replace(/^#/, "") || "/";
  if (path === "/help" || path === "/tickets") return { page: path.slice(1) };
  if (/^\/tickets\/[a-z0-9-]+$/i.test(path))
    return { page: "ticket", id: path.split("/")[2] };
  const parts = path.split("/");
  const home = { page: "scene", type, section: 0 };
  if ("/" + parts[1] !== base) return home;
  if (fleet && parts.length === 2) return { page: "fleet", type };
  const section = fleet
    ? fleet.findIndex((_, i) => bookingPath(i) === base + "/" + parts[2])
    : 0;
  if (section < 0) return home;
  const step = parts[fleet ? 3 : 2];
  return {
    page: ["details", "review"].includes(step) ? step : "scene",
    type,
    section,
  };
}

// Hash paths work from a static build, including a refreshed deep link.
export function navigate(path, { replace = false, ...state } = {}) {
  const hash = path === "/" ? "" : "#" + path;
  if (location.hash === hash && !replace) return;
  const from = replace
    ? history.state?.from
    : location.hash || "#" + bookingPath();
  history[replace ? "replaceState" : "pushState"](
    { ...state, from },
    "",
    hash || location.pathname,
  );
  window.dispatchEvent(new Event("seatly-route"));
}
export function returnTo(fallback = "/") {
  if (history.state?.from) history.back();
  else navigate(fallback, { replace: true });
}
