import { createHash, randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { exchangeToken, googleScopes } from '../server/booking/google';

const credentialsFile = Bun.argv[2];
if (!credentialsFile) throw new Error('Pass the Google Desktop OAuth client JSON file as the argument');

const { installed } = await Bun.file(credentialsFile).json() as {
  installed?: { client_id?: string; client_secret?: string };
};
const clientId = installed?.client_id;
const clientSecret = installed?.client_secret;
if (!clientId || !clientSecret) throw new Error('Use credentials for a Google Desktop OAuth client');

const host = 'bryan@islandbuild.dev';
const state = randomBytes(32).toString('base64url');
const verifier = randomBytes(32).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const outcome = Promise.withResolvers<void>();
const output = new URL('../.dev.vars.booking', import.meta.url);
const consent = new URL('https://accounts.google.com/o/oauth2/v2/auth');

if (await Bun.file(output).exists()) throw new Error('Move the existing .dev.vars.booking before authorizing again');

let authorizing = false;
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/authorize') {
      return new Response(null, {
        status: 302,
        headers: { Location: consent.href, 'Cache-Control': 'no-store' },
      });
    }
    if (url.pathname !== '/' || url.searchParams.get('state') !== state) {
      return new Response('Authorization state did not match.', { status: 400 });
    }
    const code = url.searchParams.get('code');
    if (!code || authorizing) {
      return new Response('Google did not return an unused authorization code.', { status: 400 });
    }
    authorizing = true;

    try {
      const token = await exchangeToken({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: verifier,
        redirect_uri: server.url.href,
        grant_type: 'authorization_code',
      });
      if (!token.refresh_token || !googleScopes.every((scope) => token.scope?.split(' ').includes(scope))) {
        throw new Error('Google did not grant both Calendar permissions and offline access');
      }
      const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: 'Bearer ' + token.access_token },
        signal: AbortSignal.timeout(8000),
      });
      const account = await response.json() as { email?: string; email_verified?: boolean };
      if (!response.ok || !account.email_verified || account.email !== host) {
        throw new Error('Authorize with the Island Build calendar owner account');
      }

      const vars = {
        GOOGLE_CLIENT_ID: clientId,
        GOOGLE_CLIENT_SECRET: clientSecret,
        GOOGLE_REFRESH_TOKEN: token.refresh_token,
      };
      await writeFile(output, Object.entries(vars).map(([key, value]) => key + '=' + JSON.stringify(value)).join('\n') + '\n', {
        mode: 0o600, flag: 'wx',
      });
      outcome.resolve();
      return new Response('Island Build Calendar connected. You can close this tab.');
    } catch (error) {
      outcome.reject(error);
      return new Response('Calendar authorization failed. Check the local terminal.', { status: 400 });
    }
  },
});

consent.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: server.url.href,
  response_type: 'code',
  scope: [...googleScopes, 'openid', 'email'].join(' '),
  access_type: 'offline',
  prompt: 'consent',
  login_hint: host,
  code_challenge: challenge,
  code_challenge_method: 'S256',
  state,
}).toString();

console.log('Open this URL in your browser and approve Calendar access as ' + host + '.');
console.log(new URL('/authorize', server.url).href);

const timeout = setTimeout(() => outcome.reject(new Error('Google authorization timed out')), 300_000);
try {
  await outcome.promise;
  console.log('Authorization saved in the ignored .dev.vars.booking file.');
} finally {
  clearTimeout(timeout);
  await server.stop();
}
