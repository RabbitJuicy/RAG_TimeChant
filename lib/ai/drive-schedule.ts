import 'server-only';
import { syncDriveKnowledge } from '@/lib/ai/drive-sync';

const globalState = globalThis as { driveMondayTimer?: ReturnType<typeof setInterval> };

async function tick() {
  try {
    await syncDriveKnowledge();
  } catch {
    // The next hour tries again. Login details stay out of the log.
  }
}

export function startDriveSchedule() {
  if (globalState.driveMondayTimer) return;
  void tick();
  globalState.driveMondayTimer = setInterval(() => void tick(), 60 * 60 * 1000);
}
