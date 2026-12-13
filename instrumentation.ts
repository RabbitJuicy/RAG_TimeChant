export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startDriveSchedule } = await import('@/lib/ai/drive-schedule');
    startDriveSchedule();
  }
}
