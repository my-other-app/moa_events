import { describe, expect, it } from "vitest";
import { walletAt } from "./referrals";
import { buildPayload, orderLines } from "@/utils/register";

describe("ticket credit (BATCH24 wallet)", () => {
  const wallet = { balance_paise: 20000, by_club: [{ club: { id: 3, name: "GDG Kochi" }, balance_paise: 15000 }, { club: { id: 9 }, balance_paise: -500 }] };

  it("is read per club, never below nothing", () => {
    expect(walletAt(wallet, 3)).toBe(15000);
    expect(walletAt(wallet, "3")).toBe(15000);
    expect(walletAt(wallet, 9)).toBe(0);
    expect(walletAt(wallet, 4)).toBe(0);
    expect(walletAt(null, 3)).toBe(0);
    expect(walletAt(wallet, null)).toBe(0);
  });

  it("shows as its own line and goes as use_wallet; the device id goes only when it looks like one", () => {
    expect(orderLines({ fee: 299, credit: 150 }).map((l) => [l.id, l.amount])).toEqual([
      ["ticket", 299],
      ["credit", -150],
    ]);
    const base = { values: { name: "A", email: "a@b.in", phone: "" }, questions: [], answers: {} };
    expect(buildPayload({ ...base, useWallet: true, deviceId: "0123456789abcdef0123456789abcdef" })).toMatchObject({
      use_wallet: true,
      device_id: "0123456789abcdef0123456789abcdef",
    });
    const plain = buildPayload({ ...base, deviceId: "no good!" });
    expect(plain).not.toHaveProperty("use_wallet");
    expect(plain).not.toHaveProperty("device_id");
  });
});
