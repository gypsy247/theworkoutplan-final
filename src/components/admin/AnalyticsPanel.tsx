import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_ENDPOINT, readError, useStudioSession } from "./StudioSession";

type Lead = { id: string; fullName: string; createdAt: string };
type Counts = { visitors: number; visits: number; pageViews: number; events: Record<string, number> };
type Row = { label: string; value: number };
type Stats =
  | { configured: false }
  | { configured: true; range: RangeKey; now: { visitors: number; pageViews: number; events: Record<string, number> }; current: Counts; previous: Counts; sources: Row[]; pages: Row[]; devices: Row[]; tiers: Row[]; fetchedAt: string };

const RANGES = [
  { key: "today", label: "Today", days: 1, offset: 0, compare: "yesterday" },
  { key: "yesterday", label: "Yesterday", days: 1, offset: 1, compare: "the day before" },
  { key: "7d", label: "7 days", days: 7, offset: 0, compare: "the 7 days before" },
  { key: "14d", label: "14 days", days: 14, offset: 0, compare: "the 14 days before" },
  { key: "30d", label: "30 days", days: 30, offset: 0, compare: "the 30 days before" },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

const GA_REPORTS = "https://analytics.google.com/analytics/web/#/p383875941/reports/intelligenthome";
const STUDIO_TZ = "America/New_York";
const REFRESH_MS = 60_000;
const DAY = 86_400_000;
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TZ }).format(date);
const timeLabel = (date: Date) => new Intl.DateTimeFormat("en-US", { timeZone: STUDIO_TZ, hour: "numeric", minute: "2-digit" }).format(date);
const dateTimeLabel = (date: Date) => new Intl.DateTimeFormat("en-US", { timeZone: STUDIO_TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);

// Studio days (New York time) covered by a range, newest first; the previous period follows on.
function studioDays(days: number, offset: number) {
  return Array.from({ length: days }, (_, i) => dayKey(new Date(Date.now() - (offset + i) * DAY)));
}

const SOURCE_NAMES: Record<string, string> = {
  "(direct)": "Direct (typed in or saved link)",
  google: "Google",
  google_maps: "Google Maps profile",
  instagram: "Instagram",
  "l.instagram.com": "Instagram",
  "m.facebook.com": "Facebook",
  facebook: "Facebook",
  bing: "Bing",
  chatgpt: "ChatGPT",
  "chatgpt.com": "ChatGPT",
  dashboard_test: "Test visits (setup)",
};
const sourceName = (value: string) => SOURCE_NAMES[value] ?? value;
const pageName = (path: string) => (path === "/" ? "Home" : path.replace(/^\//, "").replace(/[-/]+/g, " ").replace(/^\w/, (c) => c.toUpperCase()));
const deviceName = (value: string) => value.replace(/^\w/, (c) => c.toUpperCase());

function Change({ current, previous, label }: { current: number; previous: number; label: string }) {
  if (!previous && !current) return <p className="mt-1 text-xs text-muted-foreground">Same as {label}</p>;
  if (!previous) return <p className="mt-1 text-xs text-muted-foreground">None {label}</p>;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return <p className="mt-1 text-xs text-muted-foreground">Same as {label}</p>;
  const up = pct > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <p className={`mt-1 flex items-center gap-0.5 text-xs ${up ? "text-emerald-700" : "text-rose-700"}`}>
      <Icon className="size-3.5" aria-hidden />{Math.abs(pct)}% <span className="text-muted-foreground">vs {label} ({previous})</span>
    </p>
  );
}

function Stat({ label, value, previous, compare, hint }: { label: string; value: number | null; previous?: number; compare?: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 md:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold tabular-nums md:text-4xl">{value ?? "–"}</p>
      {value !== null && previous !== undefined && compare ? <Change current={value} previous={previous} label={compare} /> : hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function BarList({ title, rows, empty, format = (v: string) => v }: { title: string; rows: Row[]; empty: string; format?: (value: string) => string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="rounded-lg border border-border bg-card p-4 md:p-5">
      <h4 className="mb-3 font-bold">{title}</h4>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate" title={row.label}>{format(row.label)}</span>
                <span className="font-semibold tabular-nums">{row.value}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-foreground/70" style={{ width: `${Math.max(4, (row.value / max) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AnalyticsPanel({ onOpenLeads }: { onOpenLeads?: () => void }) {
  const { token } = useStudioSession();
  const [range, setRange] = useState<RangeKey>("today");
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const call = useCallback((payload: object) => fetch(ADMIN_ENDPOINT, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(payload),
  }), [token]);

  const load = useCallback(async () => {
    setLoading(true);
    const [leadsResult, statsResult] = await Promise.allSettled([call({ action: "list-leads" }), call({ action: "live-stats", range })]);
    if (leadsResult.status === "fulfilled" && leadsResult.value.ok) setLeads((await leadsResult.value.json()).leads ?? []);
    if (statsResult.status === "fulfilled") {
      if (statsResult.value.ok) { setStats(await statsResult.value.json()); setStatsError(null); }
      else setStatsError(await readError(statsResult.value, "Visitor numbers are unavailable right now."));
    } else setStatsError("Visitor numbers are unavailable right now.");
    setUpdatedAt(new Date());
    setLoading(false);
  }, [call, range]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const active = RANGES.find((item) => item.key === range)!;
  const currentDays = new Set(studioDays(active.days, active.offset));
  const previousDays = new Set(studioDays(active.days, active.offset + active.days));
  const rangeLeads = (leads ?? []).filter((lead) => currentDays.has(dayKey(new Date(lead.createdAt))));
  const previousLeads = (leads ?? []).filter((lead) => previousDays.has(dayKey(new Date(lead.createdAt)))).length;
  // A partial today against a full yesterday would always look like a drop, so today shows no comparison.
  const compare = range === "today" ? undefined : active.compare;
  const ga = stats?.configured && stats.range === range ? stats : null;
  const cur = ga?.current;
  const prev = ga?.previous;
  const ev = (counts: Counts | undefined, name: string) => (counts ? counts.events[name] ?? 0 : null);

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Date range" className="inline-flex flex-wrap rounded-lg border border-border bg-card p-1">
          {RANGES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={range === item.key}
              onClick={() => setRange(item.key)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${range === item.key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">{updatedAt ? `Updated ${timeLabel(updatedAt)}` : "Loading…"}</p>
          <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "animate-spin" : ""} />Refresh</Button>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-bold">Right now <span className="text-sm font-normal text-muted-foreground">· last 30 minutes</span></h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="People on the site" value={ga ? ga.now.visitors : null} />
          <Stat label="Pages viewed" value={ga ? ga.now.pageViews : null} />
          <Stat label="Booking clicks" value={ga ? ga.now.events.book_session_click : null} />
          <Stat label="Calls & emails tapped" value={ga ? ga.now.events.contact_click : null} />
        </div>
      </div>

      <div>
        <h3 className="mb-1 text-lg font-bold">{active.label === "Today" || active.label === "Yesterday" ? active.label : `Last ${active.label}`}</h3>
        <p className="mb-3 text-xs text-muted-foreground">Google can take a few hours to count the most recent visits. Consultation requests are counted live from your inbox.</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Consultation requests" value={leads ? rangeLeads.length : null} previous={previousLeads} compare={compare} />
          <Stat label="Visitors" value={cur ? cur.visitors : null} previous={prev?.visitors} compare={compare} />
          <Stat label="Pages viewed" value={cur ? cur.pageViews : null} previous={prev?.pageViews} compare={compare} />
          <Stat label="Visits" value={cur ? cur.visits : null} previous={prev?.visits} compare={compare} hint="A visitor can come more than once" />
          <Stat label="Booking clicks" value={ev(cur, "book_session_click")} previous={ev(prev, "book_session_click") ?? undefined} compare={compare} />
          <Stat label="Opened the booking calendar" value={ev(cur, "begin_booking")} previous={ev(prev, "begin_booking") ?? undefined} compare={compare} />
          <Stat label="Completed bookings" value={ev(cur, "booking_complete")} previous={ev(prev, "booking_complete") ?? undefined} compare={compare} hint="Booked through Acuity" />
          <Stat label="Calls & emails tapped" value={ev(cur, "contact_click")} previous={ev(prev, "contact_click") ?? undefined} compare={compare} />
        </div>
      </div>

      {stats && !stats.configured && <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">Visitor numbers will appear here once Google Analytics is connected. Consultation requests are already counted live from your inbox.</p>}
      {statsError && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">{statsError}</p>}

      {ga && (
        <div className="grid gap-3 md:grid-cols-2">
          <BarList title="Where visitors come from" rows={ga.sources} empty="No visits in this period yet." format={sourceName} />
          <BarList title="Most viewed pages" rows={ga.pages} empty="No page views in this period yet." format={pageName} />
          <BarList title="Phone, computer or tablet" rows={ga.devices} empty="No visitors in this period yet." format={deviceName} />
          <BarList title="Booking clicks by plan" rows={ga.tiers} empty="No plan's booking button was clicked in this period." />
        </div>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Consultation requests</h3>
          {onOpenLeads && <Button variant="link" className="h-auto px-0" onClick={onOpenLeads}>Open all leads</Button>}
        </div>
        {leads && rangeLeads.length === 0 && <p className="text-sm text-muted-foreground">No requests in this period.</p>}
        {rangeLeads.length > 0 && (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {rangeLeads.slice(0, 10).map((lead) => (
              <li key={lead.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-semibold">{lead.fullName}</span>
                <span className="text-muted-foreground">{range === "today" ? timeLabel(new Date(lead.createdAt)) : dateTimeLabel(new Date(lead.createdAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm">
        <p className="text-muted-foreground">Need more detail, like cities, search terms or a custom date range?</p>
        <Button asChild variant="outline"><a href={GA_REPORTS} target="_blank" rel="noreferrer">Open Google Analytics<ExternalLink /></a></Button>
      </div>
    </section>
  );
}
