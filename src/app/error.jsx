"use client";

import { startTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SitePage } from "@/components/discover/chrome";
import { SystemPage } from "@/components/discover/system";
import { reportError } from "@/sentry/lazy";

/*
 * When a server-rendered page can't be made (the API is down or slow): a
 * friendly page that offers to try again, inside the site's frame. A page
 * already in the cache keeps being served from it meanwhile (ISR keeps the
 * last good copy), so this shows only for a page never made before.
 *
 * An error from the browser is sent to Sentry from here (React keeps errors a
 * boundary catches from window.onerror). One from the server carries a
 * digest and was already sent there, with its real stack (onRequestError).
 */
export default function ErrorPage({ error, reset }) {
  const router = useRouter();
  useEffect(() => {
    if (!error?.digest) reportError(error);
  }, [error]);
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return (
    <SitePage>
      {/* Figma W0.4b. No "we've been told" (error reporting may be off) and no status page (the site has none). */}
      <SystemPage code="500" title="Something broke on our side" text="This page couldn't load right now. It's not you — try again in a moment. Your tickets are safe." role="alert">
        <div className="sy-actions">
          <button type="button" className="sy-btn sy-btn--go" onClick={retry}>
            Try again
          </button>
          <Link href="/" className="sy-btn">
            Go home
          </Link>
        </div>
      </SystemPage>
    </SitePage>
  );
}
