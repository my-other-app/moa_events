// Preload for the pixel dev server (NODE_OPTIONS=--require): the server's clock
// starts at Figma's "now" (PX_NOW, default Mon 14 Dec 2026 09:00 IST) and runs on.
const NOW = Date.parse(process.env.PX_NOW || "2026-12-14T09:00:00+05:30");
const Real = Date, start = Real.now(), shift = NOW - start;
class Frozen extends Real {
  constructor(...a) { if (a.length === 0) super(Real.now() + shift); else super(...a); }
  static now() { return Real.now() + shift; }
}
globalThis.Date = Frozen;
