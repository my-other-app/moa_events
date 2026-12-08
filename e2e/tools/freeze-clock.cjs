// Preload for the pixel dev server (NODE_OPTIONS=--require): the server's clock
// starts at Figma's "now" (PX_NOW, default Mon 14 Dec 2026 09:00 IST) and runs on.
const NOW = Date.parse(process.env.PX_NOW || "2026-12-14T09:00:00+05:30");
const Real = Date, start = Real.now(), shift = NOW - start;
const Frozen = new Proxy(Real, {
  construct(target, args, newTarget) {
    return Reflect.construct(target, args.length ? args : [Real.now() + shift], newTarget === Frozen ? target : newTarget);
  },
  apply() {
    return new Real(Real.now() + shift).toString();
  },
  get(target, key) {
    if (key === "now") return () => Real.now() + shift;
    return Reflect.get(target, key);
  },
});
globalThis.Date = Frozen;
