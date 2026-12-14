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

type JsdomGlobal = { jsdom: { reconfigure(options: { url: string }): void } };
const setHost = (url: string) => (globalThis as unknown as JsdomGlobal).jsdom.reconfigure({ url });

beforeEach(() => {
  vi.resetModules();
  setHost("https://theworkoutplant.com/contact");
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
  it("booking clicks are a custom interest event, never Schedule; phone clicks report Contact", async () => {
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
    expect(p.calls).toHaveBeenCalledWith("trackCustom", "BookSessionClick", { content_name: "Book A Session CTA" });
    expect(p.calls.mock.calls.some((c) => c[1] === "Schedule")).toBe(false);
    expect(p.calls).toHaveBeenCalledWith("track", "Contact", {}, { eventID: expect.any(String) });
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
  it("reports exactly one Lead per real form submission, with an eventID and no contact data in the event", async () => {
    const p = await pixel();
    const stop = p.watchMetaActions();
    const { submitConsultation } = await import("@/lib/consultation-submit");
    const form = document.createElement("form");
    const button = document.createElement("button");
    button.textContent = "Have Coach Izzy Reach Out";
    form.append(button);
    form.addEventListener("submit", (e) => e.preventDefault());
    document.body.append(form);
    button.click(); // the browser's click + submit events, as on the live form
    await submitConsultation(lead, vi.fn(async () => new Response("{}")));
    await tick();
    stop();
    form.remove();
    const events = p.calls.mock.calls.filter((c) => c[1] === "Lead");
    expect(events).toHaveLength(1);
    expect(events[0]?.[2]).toEqual({ content_name: "Request a Consultation", content_category: "Personal Training Consultation" });
    expect(events[0]?.[3]).toEqual({ eventID: expect.any(String) });
  });
  it("passes the lead's email, phone and name to Meta advanced matching, normalized", async () => {
    const p = await pixel();
    const { submitConsultation } = await import("@/lib/consultation-submit");
    await submitConsultation({ ...lead, email: " Test@Example.com ", phone: "(917) 555-0000", fullName: "Pixel Q Test" }, vi.fn(async () => new Response("{}")));
    await tick();
    expect(p.calls).toHaveBeenCalledWith("init", p.META_PIXEL_ID, { em: "test@example.com", ph: "19175550000", fn: "pixel", ln: "test" });
  });
  it("never reports from preview copies, the .netlify.app site or localhost", async () => {
    for (const url of ["https://theworkoutplant.netlify.app/", "https://deploy-preview-3--theworkoutplant.netlify.app/", "http://localhost:3000/"]) {
      setHost(url);
      const p = await pixel();
      await p.trackMetaEvent("Lead");
      await p.trackMetaPageView();
      expect(p.calls).not.toHaveBeenCalled();
      expect(p.isMetaPixelHost()).toBe(false);
      vi.resetModules();
    }
    expect((await import("@/lib/meta-pixel")).isMetaPixelHost("www.theworkoutplant.com")).toBe(true);
  });
  it("the inline head snippet only loads the pixel on the live domain", async () => {
    const { metaPixelBase } = await import("@/lib/meta-pixel");
    expect(metaPixelBase.startsWith("if(/^(www\\.)?theworkoutplant\\.com$/i.test(location.hostname)){")).toBe(true);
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
