import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_ENDPOINT, readError, useStudioSession } from "./StudioSession";

type Lead = { id: string; fullName: string; createdAt: string };
type Counts = { visitors: number; pageViews: number; events: Record<string, number> };
type LiveStats = { configured: false } | { configured: true; now: Counts; today: Counts; fetchedAt: string };

const STUDIO_TZ = "America/New_York";
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TZ }).format(date);
const timeLabel = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: STUDIO_TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const REFRESH_MS = 60_000;

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 md:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold tabular-nums md:text-4xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function TodayPanel({ onOpenLeads }: { onOpenLeads?: () => void }) {
  const { token } = useStudioSession();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const call = useCallback((action: string) => fetch(ADMIN_ENDPOINT, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action }),
  }), [token]);

  const load = useCallback(async () => {
    setLoading(true);
    const [leadsResult, statsResult] = await Promise.allSettled([call("list-leads"), call("live-stats")]);
    if (leadsResult.status === "fulfilled" && leadsResult.value.ok) setLeads((await leadsResult.value.json()).leads ?? []);
    if (statsResult.status === "fulfilled") {
      if (statsResult.value.ok) { setStats(await statsResult.value.json()); setStatsError(null); }
      else setStatsError(await readError(statsResult.value, "Live visitor numbers are unavailable."));
    } else setStatsError("Live visitor numbers are unavailable.");
    setUpdatedAt(new Date());
    setLoading(false);
  }, [call]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const today = dayKey(new Date());
  const weekAgo = Date.now() - 7 * 86_400_000;
  const leadsToday = (leads ?? []).filter((lead) => dayKey(new Date(lead.createdAt)) === today);
  const leadsWeek = (leads ?? []).filter((lead) => new Date(lead.createdAt).getTime() >= weekAgo);
  const live = stats?.configured ? stats : null;
  const dash = "–";

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{updatedAt ? `Updated ${timeLabel(updatedAt.toISOString())} · refreshes every minute` : "Loading today's numbers…"}</p>
        <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "animate-spin" : ""} />Refresh</Button>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-bold">Right now <span className="text-sm font-normal text-muted-foreground">· last 30 minutes</span></h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="People on the site" value={live ? live.now.visitors : dash} />
          <Stat label="Pages viewed" value={live ? live.now.pageViews : dash} />
          <Stat label="Booking clicks" value={live ? live.now.events.book_session_click : dash} />
          <Stat label="Calls & emails tapped" value={live ? live.now.events.contact_click : dash} />
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-bold">Today</h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Consultation requests" value={leads ? leadsToday.length : dash} hint={leads ? `${leadsWeek.length} in the last 7 days` : undefined} />
          <Stat label="Visitors" value={live ? live.today.visitors : dash} hint="Google may lag a few hours" />
          <Stat label="Booking clicks" value={live ? live.today.events.book_session_click : dash} hint="Google may lag a few hours" />
          <Stat label="Completed bookings" value={live ? live.today.events.booking_complete : dash} hint="Booked through Acuity" />
        </div>
      </div>

      {stats && !stats.configured && <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">Visitor numbers will appear here once Google Analytics is connected. Consultation requests are already counted live from your inbox.</p>}
      {statsError && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">{statsError}</p>}

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Today's requests</h3>
          {onOpenLeads && <Button variant="link" className="h-auto px-0" onClick={onOpenLeads}>Open all leads</Button>}
        </div>
        {leads && leadsToday.length === 0 && <p className="text-sm text-muted-foreground">No new requests yet today.</p>}
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {leadsToday.map((lead) => (
            <li key={lead.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="font-semibold">{lead.fullName}</span>
              <span className="text-muted-foreground">{timeLabel(lead.createdAt)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
