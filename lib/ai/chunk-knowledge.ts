const TARGET = 500;
const OVERLAP = 50;

function breakIndex(window: string) {
  const marks = ['\n\n', '。', '！', '？', '. ', '! ', '? ', '\n'];
  let best = -1;
  for (const mark of marks) {
    const index = window.lastIndexOf(mark);
    if (index > best) best = index;
  }
  return best;
}

export function chunkKnowledge(text: string) {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= TARGET) return [normalized];

  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    let end = Math.min(start + TARGET, normalized.length);
    if (end < normalized.length) {
      const found = breakIndex(normalized.slice(start, end));
      if (found >= Math.floor(TARGET * 0.5)) end = start + found + 1;
    }
    const piece = normalized.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= normalized.length) break;
    const next = end - OVERLAP;
    start = next > start ? next : end;
  }
  return chunks;
}
