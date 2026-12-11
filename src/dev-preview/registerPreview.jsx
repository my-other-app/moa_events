"use client";

import { useState } from "react";
import { AuthContext } from "@/auth/context";
import Register from "@/components/register/register";
import Ticket from "@/components/ticket";
import TicketTransfer from "@/components/tickettransfer";
import TicketCancel from "@/components/ticketcancel";
import Claim from "@/components/claim";
import RequestStatus from "@/components/request";
import PosterPage from "@/components/poster/posterpage";
import { SitePage } from "@/components/discover/chrome";

const noop = () => {};
const nothing = async () => null;

/** Figma's reader, Meera, signed in (W11.2, W11.3); or nobody, with sign-in on (W11.1). */
const MEERA = {
  id: 7,
  name: "Meera Iyer",
  firstName: "Meera",
  email: "meera.i@example.com",
  phone: "+91 98765 43210",
  organisation: "Govt. Engineering College, Thiruvananthapuram",
  picture: null,
  provider: "google",
  emailVerified: true,
};

export function fakeAuth(signedIn) {
  return {
    enabled: true,
    ready: true,
    status: signedIn ? "signed-in" : "signed-out",
    user: signedIn ? MEERA : null,
    attempt: { status: "idle", error: null },
    openSignIn: noop,
    openVerify: noop,
    closeSignIn: noop,
    signOut: noop,
    tryOneTap: noop,
    signInWithCredential: nothing,
    passwordSignIn: nothing,
    signUp: nothing,
    forgotPassword: nothing,
    resetPassword: nothing,
    sendEmailCode: nothing,
    verifyEmail: nothing,
    sendLoginCode: nothing,
    codeSignIn: nothing,
  };
}

/** The register page as a frame draws it: who is reading, and what is already typed (the tab's draft). */
export default function RegisterPreview({ event, club, signedIn = true, draft = null, search = "", done = null }) {
  // Before the form reads it: the draft, and the step in the address.
  useState(() => {
    if (typeof window === "undefined") return null;
    sessionStorage.removeItem(`moa.register.${event.id}`);
    sessionStorage.removeItem("moa.onetap");
    sessionStorage.setItem("moa.onetap", "1");
    if (draft) sessionStorage.setItem(`moa.register.${event.id}`, JSON.stringify(draft));
    // After registering (W11.5, W11.6): the ticket or the request the page shows, as the form keeps it.
    sessionStorage.removeItem(`moa.register.done.${event.id}`);
    if (done) sessionStorage.setItem(`moa.register.done.${event.id}`, JSON.stringify({ eventId: event.id, ...done }));
    if (search && window.location.search !== search) window.history.replaceState(null, "", `${window.location.pathname}${search}`);
    return null;
  });
  return (
    <AuthContext.Provider value={fakeAuth(signedIn)}>
      <Register event={event} club={club} />
    </AuthContext.Provider>
  );
}

/** W12: a ticket page, Meera signed in (the header's avatar and My tickets, as the frames draw them). */
export function TicketPreview({ ticketid }) {
  return (
    <AuthContext.Provider value={fakeAuth(true)}>
      <SitePage>
        <Ticket ticketid={ticketid} />
      </SitePage>
    </AuthContext.Provider>
  );
}

/** W12.3: the holder's transfer form, Meera signed in. */
export function TransferPreview({ ticketid }) {
  return (
    <AuthContext.Provider value={fakeAuth(true)}>
      <TicketTransfer ticketid={ticketid} />
    </AuthContext.Provider>
  );
}

/** W12.2: the holder's cancel page, Meera signed in. */
export function CancelPreview({ ticketid }) {
  return (
    <AuthContext.Provider value={fakeAuth(true)}>
      <TicketCancel mine={ticketid} />
    </AuthContext.Provider>
  );
}

/** W12.5: a waiting list's claim link, opened signed out (the frame's header has Sign in). */
export function ClaimPreview({ token }) {
  return (
    <AuthContext.Provider value={fakeAuth(false)}>
      <Claim token={token} />
    </AuthContext.Provider>
  );
}

/** W12.6: an application's status link, opened signed out (the frame's header has Sign in). */
export function RequestPreview({ token }) {
  return (
    <AuthContext.Provider value={fakeAuth(false)}>
      <RequestStatus token={token} />
    </AuthContext.Provider>
  );
}

/** W12.4: the holder's poster page (Tell your friends), Meera signed in. */
export function PosterSharePreview({ ticketid }) {
  return (
    <AuthContext.Provider value={fakeAuth(true)}>
      <PosterPage ticketid={ticketid} />
    </AuthContext.Provider>
  );
}

/** W10.10: any page with Meera signed in (the event page's "You're going" card reads her registration). */
export function SignedInPreview({ children }) {
  return <AuthContext.Provider value={fakeAuth(true)}>{children}</AuthContext.Provider>;
}
