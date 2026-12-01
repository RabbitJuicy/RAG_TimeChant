const chunks = [];

process.stdin.on('data', (chunk) => {
  chunks.push(chunk);
});

process.stdin.on('end', () => {
  let input = {};
  try {
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    input = raw ? JSON.parse(raw) : {};
  } catch {
    input = {};
  }

  const loop = Number(input.loop_count ?? input.loopCount ?? 0);
  if (loop >= 1) {
    process.stdout.write('{}\n');
    return;
  }

  process.stdout.write(
    `${JSON.stringify({
      followup_message:
        'Before the final reply, if this turn changed the project, a decision, or the status, write it into PROGRESS.md for today in Asia/Hong_Kong. If today already has a work log, add to that section. Update the last-updated date, current status when it changed, and the next step. Do not write API keys, passwords, or webhook secrets. If nothing new happened, or this work is already recorded today, do not add another line. Then stop.',
    })}\n`,
  );
});
