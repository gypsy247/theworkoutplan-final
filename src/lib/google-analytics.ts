// Google Analytics 4 for the public site. Page views, including client-side route changes, come
// from GA4's enhanced measurement (browser history events), so this file never sends its own
// page_view. Key actions are picked up by one delegated listener, the same way meta-pixel.ts works.
export const GA_MEASUREMENT_ID = "G-812LKH9WN4";

// Google Ads conversion tracking (account 933-946-8074). gtag.js loaded for GA4 also serves this ID.
export const GOOGLE_ADS_ID = "AW-10945368375";
const ADS_CONVERSIONS = {
  lead: "EbfLCODUzMYdELeilOMo", // Website - Consultation form submitted
  booking: "Ja95COPUzMYdELeilOMo", // Website - Acuity booking completed
  phone: "HuIlCObUzMYdELeilOMo", // Website - Phone number tapped
} as const;

// Runs in <head> after consentDefaults, which already defines window.gtag and dataLayer.
// The router re-runs head scripts on every navigation, so the flag keeps this to one load.
export const gaBase = `(function(){if(location.pathname.replace(/\\/$/,"")==="/admin"||window.top!==window.self||window.__twpGa)return;window.__twpGa=1;var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}";document.head.appendChild(s);window.gtag=window.gtag||function(){(window.dataLayer=window.dataLayer||[]).push(arguments)};gtag("js",new Date());gtag("config","${GA_MEASUREMENT_ID}");gtag("config","${GOOGLE_ADS_ID}");})();`;

type Params = Record<string, string | number | undefined>;

function enabled() {
  if (typeof window === "undefined") return false;
  // Studio Manager and its same-origin draft previews are not visitors.
  if (window.location.pathname.replace(/\/$/, "") === "/admin" || window.top !== window.self) return false;
  return typeof (window as unknown as { gtag?: unknown }).gtag === "function";
}

export function trackGaEvent(name: string, params: Params = {}) {
  if (!enabled()) return;
  try {
    (window as unknown as { gtag: (...args: unknown[]) => void }).gtag("event", name, {
      page_path: window.location.pathname,
      ...params,
    });
  } catch {
    /* Tracking must never interrupt the site. */
  }
}

// Real leads only: a delivered consultation form, a completed Acuity booking, or a tap on the phone number.
export function trackAdsConversion(kind: keyof typeof ADS_CONVERSIONS, params: Params = {}) {
  if (!enabled()) return;
  try {
    (window as unknown as { gtag: (...args: unknown[]) => void }).gtag("event", "conversion", {
      send_to: `${GOOGLE_ADS_ID}/${ADS_CONVERSIONS[kind]}`,
      ...params,
    });
  } catch {
    /* Tracking must never interrupt the site. */
  }
}

function locationOf(el: Element): string {
  if (el.closest("#hero-consultation")) return "hero";
  if (el.closest("#consultation")) return "consultation_section";
  if (el.closest("[role=dialog]")) return "booking_dialog";
  if (el.closest("nav, header")) return "navbar";
  if (el.closest("footer")) return "footer";
  const section = el.closest("section[id]");
  return section?.id || window.location.pathname;
}

export function formLocation(form: Element) {
  return locationOf(form);
}

let bookingStarted = "";

function beginBooking(method: string) {
  // Once per page visit, so a scroll or second click inside the calendar is not counted twice.
  if (bookingStarted === window.location.pathname) return;
  bookingStarted = window.location.pathname;
  trackGaEvent("begin_booking", { booking_method: method });
}

export function watchGaActions() {
  if (typeof window === "undefined") return () => {};

  const click = (event: MouseEvent) => {
    const control = event.target instanceof Element ? event.target.closest("a,button") : null;
    if (!control) return;
    const href = control.getAttribute("href") ?? "";
    const text = (control.textContent ?? "").trim().toLowerCase();

    if (/^tel:/i.test(href) || /^sms:/i.test(href)) {
      trackGaEvent("contact_click", { contact_method: /^sms:/i.test(href) ? "sms" : "phone", button_location: locationOf(control) });
      if (/^tel:/i.test(href)) trackAdsConversion("phone");
    } else if (/^mailto:/i.test(href)) {
      trackGaEvent("contact_click", { contact_method: "email", button_location: locationOf(control) });
    } else if (/acuityscheduling\.com/i.test(href)) {
      beginBooking("acuity_new_tab");
    } else if (/\/book-a-session\b/.test(href) || /book (a|this|your) (session|intro)/.test(text)) {
      const card = control.closest("article");
      trackGaEvent("book_session_click", {
        button_location: card ? "pricing_card" : locationOf(control),
        button_text: text.slice(0, 60),
        tier_name: card?.querySelector("h3")?.textContent?.trim() || undefined,
      });
    }
  };

  // A click inside the cross-origin Acuity iframe moves focus to it, which blurs this window.
  const blur = () => {
    setTimeout(() => {
      const active = document.activeElement;
      if (active instanceof HTMLIFrameElement && /acuityscheduling\.com/i.test(active.src)) beginBooking("acuity_embed");
    }, 0);
  };

  // Acuity's confirmation page (Integrations > Custom Conversion Tracking) posts this message to the
  // embedding page, so the completed booking is credited to the visitor's session on this site.
  const message = (event: MessageEvent) => {
    if (!/^https:\/\/([a-z0-9-]+\.)*acuityscheduling\.com$/i.test(event.origin)) return;
    const data = event.data as { type?: unknown; appointment?: unknown; price?: unknown } | null;
    if (!data || data.type !== "twp_booking_complete") return;
    const price = Number(data.price);
    const paid = Number.isFinite(price) && price > 0;
    trackGaEvent("booking_complete", {
      booking_method: "acuity_embed",
      appointment_type: typeof data.appointment === "string" && !data.appointment.startsWith("%") ? data.appointment.slice(0, 100) : undefined,
      value: paid ? price : undefined,
      currency: paid ? "USD" : undefined,
    });
    trackAdsConversion("booking", paid ? { value: price, currency: "USD" } : {});
  };

  document.addEventListener("click", click, true);
  window.addEventListener("blur", blur);
  window.addEventListener("message", message);
  return () => {
    document.removeEventListener("click", click, true);
    window.removeEventListener("blur", blur);
    window.removeEventListener("message", message);
  };
}
