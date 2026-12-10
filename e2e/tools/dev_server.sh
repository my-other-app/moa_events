#!/bin/bash
# The pixel dev server: Figma's clock, sign-in shown (a dummy Google client id), port 3005.
E=$(cd "$(dirname "$0")/../.." && pwd); cd "$E" || exit 1
export PATH=/opt/homebrew/bin:$PATH NEXT_TELEMETRY_DISABLED=1
# Figma's footer draws LinkedIn · Instagram · X: placeholders until the owner gives the accounts (§6.4 Q16).
export NEXT_PUBLIC_SOCIAL_LINKEDIN=${NEXT_PUBLIC_SOCIAL_LINKEDIN:-https://www.linkedin.com/} NEXT_PUBLIC_SOCIAL_INSTAGRAM=${NEXT_PUBLIC_SOCIAL_INSTAGRAM:-https://www.instagram.com/} NEXT_PUBLIC_SOCIAL_X=${NEXT_PUBLIC_SOCIAL_X:-https://x.com/}
# Figma's footer always has "Topics": don't let a slow API answer drop it from a capture.
export PX_TOPICS=1
export NEXT_PUBLIC_GOOGLE_CLIENT_ID=${NEXT_PUBLIC_GOOGLE_CLIENT_ID:-pixel-preview.apps.googleusercontent.com}
# Turnstile is not in any frame: never drawn in a capture.
export NEXT_PUBLIC_TURNSTILE_SITE_KEY=
NODE_OPTIONS="--require $E/e2e/tools/freeze-clock.cjs" exec npx next dev -p ${PX_PORT:-3005}
