"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { loadScript } from "@/utils/loadScript";

/**
 * Cloudflare Turnstile before a sign-in code is mailed (owner, batch 19): managed, so it shows itself only when
 * Cloudflare wants a person to act. Only with NEXT_PUBLIC_TURNSTILE_SITE_KEY set; without it nothing is drawn and
 * no token is sent (the API skips its check when its own secret is unset).
 *
 * `onToken(token | null)` gets each fresh token (null when one expires); `reset()` asks for a new one after use.
 */
export const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "").trim();
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading = null;

const Turnstile = forwardRef(function Turnstile({ onToken, action = "login-code" }, ref) {
  const box = useRef(null);
  const widget = useRef(null);
  const said = useRef(onToken);
  said.current = onToken;

  useImperativeHandle(ref, () => ({
    reset: () => {
      if (widget.current !== null && window.turnstile) window.turnstile.reset(widget.current);
      said.current?.(null);
    },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return undefined;
    let alive = true;
    loading = loading || loadScript(SRC);
    loading.then((ok) => {
      if (!alive || !ok || !window.turnstile || !box.current) return;
      widget.current = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action,
        appearance: "interaction-only",
        size: "flexible",
        callback: (t) => said.current?.(t),
        "expired-callback": () => said.current?.(null),
        "error-callback": () => said.current?.(null),
      });
    });
    return () => {
      alive = false;
      if (widget.current !== null && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [action]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="ac-turnstile" />;
});

export default Turnstile;
