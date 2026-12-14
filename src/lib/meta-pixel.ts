export const META_PIXEL_ID = "28455796424094378";

type PixelFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: PixelFunction;
  loaded?: boolean;
  version?: string;
};

declare global {
  interface Window {
    fbq?: PixelFunction;
    _fbq?: PixelFunction;
  }
}

// Only the live domain reports to Meta. Netlify previews, the .netlify.app copy and localhost
// used to send PageView/Lead events into the same pixel and muddy the ads' optimization data.
export const META_PIXEL_HOSTS = /^(www\.)?theworkoutplant\.com$/i;

export function isMetaPixelHost(host: string = typeof window === "undefined" ? "" : window.location.hostname) {
  return META_PIXEL_HOSTS.test(host);
}

// Loads and initializes the Meta Pixel in the SSR <head> on every page load of the live domain
export const metaPixelBase = `if(${META_PIXEL_HOSTS}.test(location.hostname)){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');}`;

let lastPage = "";

function ensurePixelLoaded() {
  if (typeof window === "undefined" || !isMetaPixelHost()) return false;
  if (!window.fbq) {
    try {
      (function (f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = "2.0";
        n.queue = [];
        t = b.createElement(e);
        t.async = true;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
      })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      (window as Window).fbq?.("init", META_PIXEL_ID);
    } catch {
      return false;
    }
  }
  return Boolean(window.fbq);
}

function safeCall(...args: unknown[]) {
  try {
    if (!ensurePixelLoaded()) return;
    window.fbq?.(...args);
  } catch {
    /* Tracking must never interrupt the site. */
  }
}

export type MetaUserData = { email?: string; phone?: string; fullName?: string };

// Advanced matching: Meta hashes these in the browser before sending. Normalized per Meta's rules
// (lowercase email, digits-only phone with US country code, lowercase first/last name).
type MetaMatching = { em?: string; ph?: string; fn?: string; ln?: string };

export function metaMatchingData({ email, phone, fullName }: MetaUserData) {
  const data: MetaMatching = {};
  const em = email?.trim().toLowerCase();
  if (em) data.em = em;
  let ph = (phone ?? "").replace(/\D/g, "");
  if (ph.length === 10) ph = `1${ph}`;
  if (ph.length >= 11) data.ph = ph;
  const [fn, ...rest] = (fullName ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (fn) data.fn = fn;
  const ln = rest[rest.length - 1];
  if (ln) data.ln = ln;
  return data;
}

function newEventId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

// BookingInterest is a click on a booking button, not a booked appointment, so it is a custom
// event and never inflates Meta's standard Schedule conversion.
export async function trackMetaEvent(
  name: "Lead" | "Contact" | "BookingInterest",
  parameters: Record<string, string> = {},
  options: { user?: MetaUserData } = {}
) {
  if (typeof window === "undefined") return;
  if (name === "BookingInterest") {
    safeCall("trackCustom", "BookSessionClick", parameters);
    return;
  }
  if (options.user) {
    const matching = metaMatchingData(options.user);
    if (Object.keys(matching).length) safeCall("init", META_PIXEL_ID, matching);
  }
  // eventID lets Meta deduplicate the browser event against its Conversions API copy.
  safeCall("track", name, parameters, { eventID: newEventId() });
}

export async function trackMetaPageView() {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (lastPage === path) return;
  lastPage = path;
  safeCall("track", "PageView");
}

export function watchMetaActions() {
  if (typeof window === "undefined") return () => {};
  ensurePixelLoaded();

  const click = (event: MouseEvent) => {
    const control = event.target instanceof Element ? event.target.closest("a,button") : null;
    if (!control) return;
    const href = control.getAttribute("href") ?? "";
    const text = (control.textContent?.trim() ?? "").toLowerCase();

    if (/^(tel:|mailto:)/i.test(href)) {
      void trackMetaEvent("Contact");
    } else if (text.includes("book a session") || text.includes("book your intro")) {
      void trackMetaEvent("BookingInterest", { content_name: "Book A Session CTA" });
    }
  };

  // Lead is sent only by submitConsultation after delivery succeeds (one event per request).
  document.addEventListener("click", click, true);

  return () => {
    document.removeEventListener("click", click, true);
  };
}
