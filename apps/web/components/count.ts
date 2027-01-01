export type CountedEvent = "visit" | "tap" | "copy-install" | "copy-ai";

/** Adds one to a daily total. Only on the live site, and not for automated browsers. */
export function count(event: CountedEvent) {
  if (location.hostname !== "uix.theatom.lk" || navigator.webdriver) return;
  navigator.sendBeacon?.(`/api/count?event=${event}`);
}
