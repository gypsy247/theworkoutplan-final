// Live numbers for the Studio Manager "Today" tab, read from the GA4 Data API with a
// read-only service account. Alias-free so the Netlify function can bundle it.
// Env: GA4_CLIENT_EMAIL + GA4_PRIVATE_KEY (or GA4_SERVICE_ACCOUNT_JSON), GA4_PROPERTY_ID.
export type Ga4Env = { GA4_CLIENT_EMAIL?: string; GA4_PRIVATE_KEY?: string; GA4_SERVICE_ACCOUNT_JSON?: string; GA4_PROPERTY_ID?: string };

export const DEFAULT_GA4_PROPERTY = '383875941';
export const TRACKED_EVENTS = ['generate_lead', 'book_session_click', 'begin_booking', 'booking_complete', 'contact_click'] as const;

type Counts = { visitors: number; pageViews: number; events: Record<string, number> };
export type LiveStats = { configured: false } | { configured: true; now: Counts; today: Counts; fetchedAt: string };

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
  // Netlify's UI keeps pasted newlines as literal "\n".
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

async function runReport(token: string, property: string, method: 'runRealtimeReport' | 'runReport', body: object, fetcher: typeof fetch) {
  const response = await fetcher(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:${method}`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  if (response.status === 403) throw new Error('The service account has no access to this Google Analytics property yet.');
  if (!response.ok) throw new Error('Google Analytics did not answer. Try again in a minute.');
  return response.json() as Promise<{ rows?: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }[] }>;
}

const total = (report: { rows?: { metricValues: { value: string }[] }[] }) => Number(report.rows?.[0]?.metricValues?.[0]?.value ?? 0);

function eventCounts(report: { rows?: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }[] }) {
  const counts: Record<string, number> = {};
  for (const row of report.rows ?? []) counts[row.dimensionValues?.[0]?.value ?? ''] = Number(row.metricValues[0]?.value ?? 0);
  return counts;
}

let cachedStats: { at: number; stats: LiveStats } | null = null;

export async function fetchLiveStats(env: Ga4Env, fetcher: typeof fetch = fetch): Promise<LiveStats> {
  const creds = credentials(env);
  if (!creds) return { configured: false };
  // Many open tabs refreshing every minute should still cost one set of API calls.
  if (cachedStats && Date.now() - cachedStats.at < 30_000) return cachedStats.stats;
  const property = (env.GA4_PROPERTY_ID || DEFAULT_GA4_PROPERTY).replace(/\D/g, '');
  const token = await accessToken(creds.email, creds.key, fetcher);
  const byEvent = { dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }] };
  const today = { dateRanges: [{ startDate: 'today', endDate: 'today' }] };
  const [nowUsers, nowEvents, todayUsers, todayEvents] = await Promise.all([
    runReport(token, property, 'runRealtimeReport', { metrics: [{ name: 'activeUsers' }] }, fetcher),
    runReport(token, property, 'runRealtimeReport', byEvent, fetcher),
    runReport(token, property, 'runReport', { ...today, metrics: [{ name: 'activeUsers' }] }, fetcher),
    runReport(token, property, 'runReport', { ...today, ...byEvent }, fetcher),
  ]);
  const shape = (users: number, events: Record<string, number>): Counts => ({
    visitors: users, pageViews: events.page_view ?? 0,
    events: Object.fromEntries(TRACKED_EVENTS.map((name) => [name, events[name] ?? 0])),
  });
  const stats: LiveStats = { configured: true, now: shape(total(nowUsers), eventCounts(nowEvents)), today: shape(total(todayUsers), eventCounts(todayEvents)), fetchedAt: new Date().toISOString() };
  cachedStats = { at: Date.now(), stats };
  return stats;
}
