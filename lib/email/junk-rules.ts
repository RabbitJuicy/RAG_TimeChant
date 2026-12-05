export const JUNK_KEYWORD_ADDRESS = 'junk-keywords@blocked.local';

export function normalizeJunkKeyword(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function junkKeywordError(keyword: string) {
  if (keyword.length < 2 || keyword.length > 40) return 'Use 2 to 40 characters';
  if (!/^[a-z0-9][a-z0-9 '&+-]*$/.test(keyword)) return 'Use letters, numbers, and spaces';
  return null;
}

export function matchingJunkKeyword(text: string, keywords: string[]) {
  const haystack = text.toLowerCase();
  return keywords.find((keyword) => keyword.length >= 2 && haystack.includes(keyword)) ?? null;
}

export function readKeywordList(snippet: string | null) {
  if (!snippet) return [];
  try {
    const parsed = JSON.parse(snippet) as { keywords?: unknown };
    if (!Array.isArray(parsed.keywords)) return [];
    return [...new Set(parsed.keywords.map((item) => normalizeJunkKeyword(String(item))).filter((item) => !junkKeywordError(item)))];
  } catch {
    return [];
  }
}
