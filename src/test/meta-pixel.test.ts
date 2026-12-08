import { beforeEach, describe, expect, it, vi } from "vitest";

// The pixel loads on every page without a consent gate (owner's change, 13 Nov 2026).
// A stub fbq is set before each call so the real Meta script is never requested.
async function pixel() {
  const module = await import("@/lib/meta-pixel");
  const calls = vi.fn();
  window.fbq = calls;
  return { ...module, calls };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const lead = { fullName: "Pixel Test", email: "test@example.com", phone: "5550000", goals: "private", sessionTier: "", smsConsent: false };

beforeEach(() => {
  vi.resetModules();
  window.history.replaceState({}, "", "/contact");
  delete window.fbq;
});

describe("Meta pixel events", () => {
  it("sends one PageView per route, not one per render", async () => {
    const p = await pixel();
    await Promise.all([p.trackMetaPageView(), p.trackMetaPageView()]);
    window.history.replaceState({}, "", "/pricing");
    await p.trackMetaPageView();
    expect(p.calls.mock.calls.filter((c) => c[1] === "PageView")).toHaveLength(2);
  });
  it("sets up the pixel with the studio's ID when the page has not loaded it", async () => {
    const module = await import("@/lib/meta-pixel");
    document.head.append(document.createElement("script"));
    await module.trackMetaEvent("Contact");
    const queued = (window.fbq?.queue ?? []).map((args) => Array.from(args as ArrayLike<unknown>));
    expect(queued).toContainEqual(["init", module.META_PIXEL_ID]);
    expect(queued.some((args) => args[1] === "Contact")).toBe(true);
    document.querySelectorAll('script[src*="fbevents"]').forEach((script) => script.remove());
  });
  it("booking clicks report Schedule; phone clicks report Contact", async () => {
    const p = await pixel();
    const stop = p.watchMetaActions();
    const button = document.createElement("button");
    button.textContent = "Book A Session";
    const link = document.createElement("a");
    link.href = "tel:9175550000";
    link.addEventListener("click", (e) => e.preventDefault());
    document.body.append(button, link);
    button.click();
    link.click();
    await tick();
    stop();
    button.remove();
    link.remove();
    expect(p.calls).toHaveBeenCalledWith("track", "Schedule", { content_name: "Book A Session CTA" });
    expect(p.calls).toHaveBeenCalledWith("track", "Contact", {});
  });
  it("stops reporting clicks once the watcher is removed", async () => {
    const p = await pixel();
    p.watchMetaActions()();
    const button = document.createElement("button");
    button.textContent = "Book A Session";
    document.body.append(button);
    button.click();
    await tick();
    button.remove();
    expect(p.calls).not.toHaveBeenCalled();
  });
  it("reports one Lead after delivery, without contact or goals data", async () => {
    const p = await pixel();
    const { submitConsultation } = await import("@/lib/consultation-submit");
    await submitConsultation(lead, vi.fn(async () => new Response("{}")));
    await tick();
    const events = p.calls.mock.calls.filter((c) => c[1] === "Lead");
    expect(events).toHaveLength(1);
    expect(events[0]?.[2]).toEqual({ content_name: "Request a Consultation", content_category: "Personal Training Consultation" });
  });
  it("failed delivery never counts a Lead", async () => {
    const p = await pixel();
    const { submitConsultation } = await import("@/lib/consultation-submit");
    await expect(submitConsultation(lead, vi.fn(async () => { throw new Error("offline"); }))).rejects.toThrow();
    expect(p.calls.mock.calls.some((c) => c[1] === "Lead")).toBe(false);
  });
  it("a spam-trap submission never counts a Lead", async () => {
    const p = await pixel();
    const { submitConsultation } = await import("@/lib/consultation-submit");
    await submitConsultation({ ...lead, "bot-field": "x" }, vi.fn(async () => new Response("{}")));
    await tick();
    expect(p.calls.mock.calls.some((c) => c[1] === "Lead")).toBe(false);
  });
  it("ad blockers cannot throw through event dispatch", async () => {
    const p = await pixel();
    window.fbq = () => { throw new Error("blocked"); };
    await expect(p.trackMetaEvent("Contact")).resolves.toBeUndefined();
  });
});
