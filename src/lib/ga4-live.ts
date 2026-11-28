// Numbers for the Studio Manager "Analytics" tab, read from the GA4 Data API with a read-only
// service account. Alias-free so the Netlify function can bundle it.
// Env: GA4_CLIENT_EMAIL + GA4_PRIVATE_KEY (or GA4_SERVICE_ACCOUNT_JSON), GA4_PROPERTY_ID.
export type Ga4Env = { GA4_CLIENT_EMAIL?: string; GA4_PRIVATE_KEY?: string; GA4_SERVICE_ACCOUNT_JSON?: string; GA4_PROPERTY_ID?: string };

export const DEFAULT_GA4_PROPERTY = '383875941';
export const TRACKED_EVENTS = ['generate_lead', 'book_session_click', 'begin_booking', 'booking_complete', 'contact_click'] as const;

// Each range includes today where it can, so the numbers move during the day. "previous" is the
// same number of days just before it, for the up/down comparison.
export const RANGES = {
  today: { current: ['today', 'today'], previous: ['yesterday', 'yesterday'] },
  yesterday: { current: ['yesterday', 'yesterday'], previous: ['2daysAgo', '2daysAgo'] },
  '7d': { current: ['6daysAgo', 'today'], previous: ['13daysAgo', '7daysAgo'] },
  '14d': { current: ['13daysAgo', 'today'], previous: ['27daysAgo', '14daysAgo'] },
  '30d': { current: ['29daysAgo', 'today'], previous: ['59daysAgo', '30daysAgo'] },
} as const;
export type RangeKey = keyof typeof RANGES;
export const isRangeKey = (value: unknown): value is RangeKey => typeof value === 'string' && value in RANGES;

type Counts = { visitors: number; visits: number; pageViews: number; events: Record<string, number> };
type Row = { label: string; value: number };
export type LiveStats =
  | { configured: false }
  | {
      configured: true;
      range: RangeKey;
      now: { visitors: number; pageViews: number; events: Record<string, number> };
      current: Counts;
      previous: Counts;
      sources: Row[];
      pages: Row[];
      devices: Row[];
      tiers: Row[];
      fetchedAt: string;
    };

function credentials(env: Ga4Env): { email: string; key: string } | null {
  let email = env.GA4_CLIENT_EMAIL?.trim();
  let key = env.GA4_PRIVATE_KEY;
  if ((!email || !key) && env.GA4_SERVICE_ACCOUNT_JSON) {
    try {
      const parsed = JSON.parse(env.GA4_SERVICE_ACCOUNT_JSON);
      email = parsed.client_email; key = parsed.private_key;
    } catch { return null; }
  }
  if (!email || !key) return null;
  // Netlify's UI keeps pasted newlines as literal "\n" (or flattens them to spaces); pemToDer copes with both.
  return { email, key: key.replace(/\\n/g, '\n') };
}

const encoder = new TextEncoder();
function base64url(input: ArrayBuffer | Uint8Array | string) {
  const bytes = typeof input === 'string' ? encoder.encode(input) : new Uint8Array(input);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToDer(pem: string) {
  const body = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

let cachedToken: { value: string; expires: number } | null = null;

async function accessToken(email: string, privateKey: string, fetcher: typeof fetch) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expires > nowSec + 60) return cachedToken.value;
  const unsigned = `${base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64url(JSON.stringify({
    iss: email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: 'https://oauth2.googleapis.com/token', iat: nowSec, exp: nowSec + 3600,
  }))}`;
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(privateKey), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(unsigned));
  const response = await fetcher('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${base64url(signature)}` }).toString(),
  });
  if (!response.ok) throw new Error('Google Analytics sign-in failed. Check the service account key.');
  const data = await response.json();
  cachedToken = { value: data.access_token, expires: nowSec + (data.expires_in ?? 3600) };
  return cachedToken.value;
}

type Report = { rows?: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }[] };

async function call<T>(token: string, property: string, method: string, body: object, fetcher: typeof fetch): Promise<T> {
  const response = await fetcher(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:${method}`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  if (response.status === 403) throw new Error('The service account has no access to this Google Analytics property yet.');
  if (!response.ok) throw new Error('Google Analytics did not answer. Try again in a minute.');
  return response.json() as Promise<T>;
}

const num = (value: string | undefined) => Number(value ?? 0) || 0;
const total = (report: Report) => num(report.rows?.[0]?.metricValues?.[0]?.value);

function byDimension(report: Report) {
  const out: Record<string, number> = {};
  for (const row of report.rows ?? []) out[row.dimensionValues?.[0]?.value ?? ''] = num(row.metricValues[0]?.value);
  return out;
}

// With two date ranges GA adds a "dateRange" dimension (date_range_0 / date_range_1) as the last one.
function splitRanges(report: Report) {
  const out = { current: [] as NonNullable<Report['rows']>, previous: [] as NonNullable<Report['rows']> };
  for (const row of report.rows ?? []) {
    const marker = row.dimensionValues?.[row.dimensionValues.length - 1]?.value;
    (marker === 'date_range_1' ? out.previous : out.current).push(row);
  }
  return out;
}

const topRows = (report: Report, limit = 6): Row[] =>
  (report.rows ?? []).map((row) => ({ label: row.dimensionValues?.[0]?.value ?? '', value: num(row.metricValues[0]?.value) }))
    .filter((row) => row.label && row.label !== '(not set)').slice(0, limit);

const caches = new Map<string, { at: number; stats: LiveStats }>();

export async function fetchLiveStats(env: Ga4Env, range: RangeKey = 'today', fetcher: typeof fetch = fetch): Promise<LiveStats> {
  const creds = credentials(env);
  if (!creds) return { configured: false };
  // Several open tabs refreshing every minute should still cost one set of API calls.
  const cached = caches.get(range);
  if (cached && Date.now() - cached.at < 30_000) return cached.stats;

  const property = (env.GA4_PROPERTY_ID || DEFAULT_GA4_PROPERTY).replace(/\D/g, '');
  const token = await accessToken(creds.email, creds.key, fetcher);
  const { current, previous } = RANGES[range];
  const both = { dateRanges: [{ startDate: current[0], endDate: current[1] }, { startDate: previous[0], endDate: previous[1] }] };
  const one = { dateRanges: [{ startDate: current[0], endDate: current[1] }] };
  const byEvent = { dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }] };

  const [nowUsers, nowEvents, batch, tiers] = await Promise.all([
    call<Report>(token, property, 'runRealtimeReport', { metrics: [{ name: 'activeUsers' }] }, fetcher),
    call<Report>(token, property, 'runRealtimeReport', byEvent, fetcher),
    call<{ reports: Report[] }>(token, property, 'batchRunReports', {
      requests: [
        { ...both, metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }] },
        { ...both, ...byEvent },
        { ...one, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 8 },
        { ...one, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }], orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 8 },
        { ...one, dimensions: [{ name: 'deviceCategory' }], metrics: [{ name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }] },
      ],
    }, fetcher),
    // Uses the registered "Pricing tier" custom dimension; optional, so a failure only hides the list.
    call<Report>(token, property, 'runReport', {
      ...one, dimensions: [{ name: 'customEvent:tier_name' }], metrics: [{ name: 'eventCount' }],
      dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'book_session_click' } } },
      orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 6,
    }, fetcher).catch(() => ({} as Report)),
  ]);

  const [totals, events, sources, pages, devices] = batch.reports;
  const totalRows = splitRanges(totals);
  const eventRows = splitRanges(events);
  const counts = (totalsRows: NonNullable<Report['rows']>, eventsRows: NonNullable<Report['rows']>): Counts => {
    const metrics = totalsRows[0]?.metricValues ?? [];
    const named = byDimension({ rows: eventsRows });
    return {
      visitors: num(metrics[0]?.value), visits: num(metrics[1]?.value), pageViews: num(metrics[2]?.value),
      events: Object.fromEntries(TRACKED_EVENTS.map((name) => [name, named[name] ?? 0])),
    };
  };
  const live = byDimension(nowEvents);

  const stats: LiveStats = {
    configured: true,
    range,
    now: { visitors: total(nowUsers), pageViews: live.page_view ?? 0, events: Object.fromEntries(TRACKED_EVENTS.map((name) => [name, live[name] ?? 0])) },
    current: counts(totalRows.current, eventRows.current),
    previous: counts(totalRows.previous, eventRows.previous),
    sources: topRows(sources),
    pages: topRows(pages),
    devices: topRows(devices),
    tiers: topRows(tiers),
    fetchedAt: new Date().toISOString(),
  };
  caches.set(range, { at: Date.now(), stats });
  return stats;
}
