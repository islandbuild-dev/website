import type { BusyRange } from './availability';

export type GoogleCredentials = {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REFRESH_TOKEN: string;
};

const oauthTokenUrl = 'https://oauth2.googleapis.com/token';
const calendarApi = 'https://www.googleapis.com/calendar/v3';

export const googleScopes = [
  'https://www.googleapis.com/auth/calendar.events.freebusy',
  'https://www.googleapis.com/auth/calendar.events.owned',
];

type TokenResponse = { access_token?: string; refresh_token?: string; scope?: string };

export async function exchangeToken(params: Record<string, string>) {
  const response = await fetch(oauthTokenUrl, {
    method: 'POST',
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Google authorization failed');
  const token = await response.json() as TokenResponse;
  if (!token.access_token) throw new Error('Google did not return an access token');
  return { ...token, access_token: token.access_token };
}

export async function calendarClient(env: GoogleCredentials) {
  const token = await exchangeToken({
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    refresh_token: env.GOOGLE_REFRESH_TOKEN,
    grant_type: 'refresh_token',
  });

  async function request(path: string, body?: object) {
    return fetch(calendarApi + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + token.access_token,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
  }

  return {
    async busy(from: number, to: number) {
      const response = await request('/freeBusy', {
        timeMin: new Date(from).toISOString(),
        timeMax: new Date(to).toISOString(),
        items: [{ id: 'primary' }],
      });
      if (!response.ok) throw new Error('Google availability request failed');
      const data = await response.json() as {
        calendars?: Record<string, { busy?: BusyRange[]; errors?: unknown[] }>;
      };

      const calendars = Object.values(data.calendars ?? {});
      const calendar = calendars[0];
      if (calendars.length !== 1 || calendar.errors?.length || !Array.isArray(calendar.busy)) {
        throw new Error('Google did not return availability');
      }
      if (calendar.busy.some(({ start, end }) => !(Date.parse(start) < Date.parse(end)))) {
        throw new Error('Google returned invalid availability');
      }
      return calendar.busy;
    },

    async createEvent(id: string, start: number, end: number, name: string, email: string) {
      const path = '/calendars/primary/events';
      try {
        const response = await request(path + '?sendUpdates=all&conferenceDataVersion=1', {
          id,
          summary: 'Island Build | 15-minute intro call',
          description: 'Intro call with ' + name,
          start: { dateTime: new Date(start).toISOString(), timeZone: 'America/Santo_Domingo' },
          end: { dateTime: new Date(end).toISOString(), timeZone: 'America/Santo_Domingo' },
          attendees: [{ email, displayName: name }],
          guestsCanInviteOthers: false,
          visibility: 'private',
          conferenceData: { createRequest: { requestId: id, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
        });
        if (response.ok) return true;
        if ([400, 401, 403, 404, 429].includes(response.status)) return false;
      } catch {
        // Google can commit the event even when the response times out.
      }

      const existing = await request(path + '/' + id);
      if (existing.ok) return true;
      throw new Error('Google did not confirm the event');
    },
  };
}
