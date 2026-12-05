import { readFileSync } from 'node:fs';

for (const line of readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match || process.env[match[1]]) continue;
  process.env[match[1]] = match[2].replace(/^"|"$/g, '');
}

const base = 'http://localhost:3000';
const checks: { name: string; ok: boolean; detail: string }[] = [];

function record(name: string, ok: boolean, detail: string) {
  checks.push({ name, ok, detail });
}

async function text(path: string, init?: RequestInit) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...init });
  const body = await response.text();
  return { status: response.status, location: response.headers.get('location'), body };
}

async function httpChecks() {
  const login = await text('/login');
  record('login page', login.status === 200 && login.body.includes('Welcome back') && !login.body.includes('Sign in with GitHub'), `status ${login.status}`);

  const home = await text('/');
  const homeOk = home.status === 200 ? home.body.includes('Welcome back') : home.status === 307 || home.status === 302;
  record('home is the login screen or a redirect', homeOk, `status ${home.status}`);

  const inbox = await text('/inbox');
  record('inbox requires sign-in', inbox.status === 307 && (inbox.location ?? '').includes('/login'), `status ${inbox.status}`);

  const knowledge = await text('/api/admin/knowledge');
  record('knowledge API is not public', knowledge.status === 307 || knowledge.status === 401, `status ${knowledge.status}`);

  const health = await text('/api/ai/health');
  record('AI health is not public', health.status === 307 || health.status === 401, `status ${health.status}`);

  const jobs = await text('/api/jobs/run', { method: 'POST' });
  record('jobs route rejects a missing token', jobs.status === 401 || jobs.status === 503, `status ${jobs.status}`);

  const webhook = await text('/api/webhooks/resend');
  const leaks = /sk_|re_|whsec_/i.test(webhook.body);
  record(
    'webhook status page hides secrets',
    webhook.status === 200 && !leaks && (webhook.body.includes('Not set') || webhook.body.includes('Set')),
    `status ${webhook.status}`,
  );

  const posted = await text('/api/webhooks/resend', { method: 'POST', body: '{}' });
  record('unsigned webhook is rejected', posted.status === 400 || posted.status === 500, `status ${posted.status}`);
}

async function dataChecks() {
  const { createClient } = await import('@supabase/supabase-js');
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { count: sources, error: sourceError } = await admin.from('knowledge_sources').select('id', { count: 'exact', head: true });
  record('knowledge sources are loaded', !sourceError && (sources ?? 0) >= 16, `count ${sources ?? 0}`);

  const { data: chunk, error: chunkError } = await admin.from('knowledge_chunks').select('embedding').limit(1).maybeSingle();
  const raw = chunk?.embedding;
  const length = Array.isArray(raw) ? raw.length : typeof raw === 'string' ? raw.split(',').length : 0;
  record('stored embedding length is 1024', !chunkError && length === 1024, `length ${length}`);

  const required = [
    'timechantasia@gmail.com',
    'sales@cs.rabbitjuicy.com',
    'support@cs.rabbitjuicy.com',
    'davidam836344@gmail.com',
    'daveecomus@gmail.com',
    'support@timechant.com',
    'davideu836344@gmail.com',
    'support@daweecom.com',
    'er3@timechant.helpscoutapp.com',
    'info@nyswwatch.com',
    'davidebay836344@gmail.com',
  ];
  const { data: mailboxes, error: mailboxError } = await admin.from('mailboxes').select('address, is_active');
  const active = new Set((mailboxes ?? []).filter((box) => box.is_active).map((box) => box.address));
  const missing = required.filter((address) => !active.has(address));
  record('owner mailboxes are active', !mailboxError && missing.length === 0, missing.length ? missing.join(', ') : `active ${active.size}`);

  const { data: messages, error: messageError } = await admin.from('messages').select('subject, body_text, direction').eq('direction', 'inbound');
  const chinese = (messages ?? []).filter((message) => /\p{Script=Han}/u.test(`${message.subject ?? ''}\n${message.body_text ?? ''}`)).length;
  record('stored inbound mail has no Han characters', !messageError && chinese === 0, `han messages ${chinese}`);

  const { count: failed } = await admin.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'failed');
  record('no failed jobs', (failed ?? 0) === 0, `failed ${failed ?? 0}`);
}

async function main() {
  await httpChecks();
  await dataChecks();
  for (const check of checks) console.log(`${check.ok ? 'PASS' : 'FAIL'} ${check.name} — ${check.detail}`);
  if (checks.some((check) => !check.ok)) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'System check failed');
  process.exitCode = 1;
});
