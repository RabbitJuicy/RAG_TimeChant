import 'server-only';
import { processInboundMessage } from '@/lib/ai/process-message';
import { createAdminClient } from '@/lib/supabase/admin';

const BACKOFF_MINUTES = [1, 5, 15, 60];

type Job = {
  id: string;
  type: string;
  payload: { message_id?: string } | null;
  attempts: number;
  max_attempts: number;
};

async function postpone(job: Job, minutes: number) {
  const admin = createAdminClient();
  await admin
    .from('jobs')
    .update({
      status: 'queued',
      attempts: Math.max(0, job.attempts - 1),
      run_after: new Date(Date.now() + minutes * 60_000).toISOString(),
      locked_at: null,
    })
    .eq('id', job.id);
}

async function finish(job: Job) {
  const admin = createAdminClient();
  await admin.from('jobs').update({ status: 'done', last_error: null, locked_at: null }).eq('id', job.id);
}

async function fail(job: Job, message: string) {
  const admin = createAdminClient();
  const lastError = message.slice(0, 500);
  if (job.attempts >= job.max_attempts) {
    await admin.from('jobs').update({ status: 'failed', last_error: lastError, locked_at: null }).eq('id', job.id);
    const messageId = job.payload?.message_id;
    if (job.type === 'ai_process' && messageId) {
      await admin.from('messages').update({ ai_status: 'failed' }).eq('id', messageId);
    }
    return;
  }
  const minutes = BACKOFF_MINUTES[Math.min(job.attempts, BACKOFF_MINUTES.length) - 1] ?? 60;
  await admin
    .from('jobs')
    .update({
      status: 'queued',
      run_after: new Date(Date.now() + minutes * 60_000).toISOString(),
      locked_at: null,
      last_error: lastError,
    })
    .eq('id', job.id);
}

async function runOne(job: Job) {
  if (job.type !== 'ai_process') {
    await postpone(job, 1);
    return;
  }
  const messageId = job.payload?.message_id;
  if (!messageId) {
    await fail(job, 'Job payload has no message_id');
    return;
  }
  try {
    await processInboundMessage(messageId);
    await finish(job);
  } catch (error) {
    await fail(job, error instanceof Error ? error.message : 'AI process failed');
  }
}

export async function runJobs() {
  const started = Date.now();
  const admin = createAdminClient();
  let processed = 0;
  while (Date.now() - started < 45_000) {
    const { data, error } = await admin.rpc('claim_jobs', { batch_size: 5 });
    if (error) throw new Error('Could not claim jobs');
    const jobs = (data ?? []) as Job[];
    if (jobs.length === 0) break;
    for (const job of jobs) {
      if (Date.now() - started >= 45_000) {
        await postpone(job, 0);
        continue;
      }
      await runOne(job);
      processed += 1;
    }
  }
  return processed;
}
