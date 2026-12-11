import { beforeEach, describe, expect, it } from "vitest";

import { currentRef, deviceId, rememberRef } from "./ref";

const clearCookies = () => {
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0];
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
};

describe("the tracking ref", () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearCookies();
  });

  it("is remembered from the landing URL and read back for the sign-up", () => {
    rememberRef("?utm_source=instagram&ref=X7K2M9PQ");
    expect(currentRef()).toBe("x7k2m9pq");
    expect(document.cookie).toContain("moa_ref=r.x7k2m9pq");
  });

  it("keeps the first link (BATCH24 first touch): a later link never replaces it", () => {
    rememberRef("?ref=X7K2M9PQ");
    rememberRef("?ref=P0STERQR");
    expect(currentRef()).toBe("x7k2m9pq");
  });

  it("credits the club website's code only when nothing brought the visitor before; a real link replaces it", () => {
    rememberRef("?sref=WEBS1TE9");
    expect(currentRef()).toBe("webs1te9");
    rememberRef("?ref=X7K2M9PQ&utm_source=instagram");
    expect(currentRef()).toBe("x7k2m9pq");
    rememberRef("?sref=OTHERSITE");
    expect(currentRef()).toBe("x7k2m9pq");
  });

  it("remembers a guest poster's link as it lands (the API's /l/{code}: utm_*, ref and via=l)", () => {
    rememberRef("?utm_source=poster&utm_medium=guest_share&utm_campaign=im_attending&ref=x7k2m9pq&via=l");
    expect(currentRef()).toBe("x7k2m9pq");
  });

  it("still reads a code a tab kept before the cookie", () => {
    sessionStorage.setItem("moa.ref", "oldtab12");
    expect(currentRef()).toBe("oldtab12");
  });

  it("ignores anything that is not a code", () => {
    rememberRef("?ref=<script>alert(1)</script>");
    expect(currentRef()).toBeNull();
    rememberRef("?utm_source=instagram");
    expect(currentRef()).toBeNull();
  });
});

describe("the device id", () => {
  beforeEach(clearCookies);

  it("is made once and kept", () => {
    const id = deviceId();
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(deviceId()).toBe(id);
  });
});
