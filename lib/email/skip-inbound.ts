export const PERSONAL_FORWARD_ADDRESS = 'timechantasia@gmail.com';

const SOCIAL_DOMAINS = [
  'facebookmail.com',
  'facebook.com',
  'fb.com',
  'instagram.com',
  'threads.net',
  'meta.com',
  'linkedin.com',
  'twitter.com',
  'x.com',
  'tiktok.com',
  'pinterest.com',
  'youtube.com',
  'youtubemail.com',
  'snapchat.com',
  'weibo.com',
  'xiaohongshu.com',
  'whatsapp.com',
  'telegram.org',
  'discord.com',
  'discordapp.com',
];

export type InboundDecision =
  | { action: 'skip'; reason: 'social' | 'personal' | 'chinese' | 'promotional' }
  | { action: 'accept'; fromAddress: string; fromName: string | null };

export function parseAddress(value: string): { name: string | null; address: string } | null {
  const trimmed = value.trim();
  const angled = trimmed.match(/^(.*)<([^<>]+)>$/);
  const raw = angled ? angled[2] : trimmed;
  const address = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return null;
  const name = angled ? angled[1].replaceAll('"', '').trim() : '';
  return { name: name || null, address };
}

export function stripPlus(address: string) {
  const at = address.lastIndexOf('@');
  if (at <= 0) return address;
  const local = address.slice(0, at).split('+')[0];
  return `${local}@${address.slice(at + 1)}`;
}

function domainOf(address: string) {
  return address.slice(address.lastIndexOf('@') + 1);
}

function isSocial(address: string) {
  const host = domainOf(address);
  return SOCIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function headerValue(headers: Record<string, string>, name: string) {
  const found = Object.entries(headers).find(([key]) => key.toLowerCase() === name.toLowerCase());
  return found?.[1]?.trim() ?? '';
}

function isPromotional(headers: Record<string, string>) {
  const precedence = headerValue(headers, 'precedence').toLowerCase();
  if (precedence === 'bulk' || precedence === 'list' || precedence === 'junk') return true;
  const unsubscribe = headerValue(headers, 'list-unsubscribe');
  if (!unsubscribe) return false;
  return Boolean(
    headerValue(headers, 'list-id') ||
      headerValue(headers, 'x-campaign-id') ||
      headerValue(headers, 'x-mailchimp-campaign') ||
      headerValue(headers, 'feedback-id'),
  );
}

function hasChinese(text: string) {
  return /\p{Script=Han}/u.test(text);
}

function extractForwardedFrom(text: string) {
  const marker = text.search(/forwarded message|begin forwarded message|原始郵件|轉寄的郵件/i);
  const region = marker >= 0 ? text.slice(marker) : text;
  const match = region.match(/(?:^|\n)\s*(?:From|寄件者)\s*:\s*(.+)/i);
  if (!match) return null;
  return parseAddress(match[1]);
}

export function decideInbound(input: {
  from: string;
  headers: Record<string, string> | null;
  text: string | null;
  subject?: string;
}): InboundDecision {
  const parsed = parseAddress(input.from);
  if (!parsed) return { action: 'skip', reason: 'personal' };

  let fromAddress = parsed.address;
  let fromName = parsed.name;
  if (fromAddress === PERSONAL_FORWARD_ADDRESS) {
    const original = extractForwardedFrom(input.text ?? '');
    if (!original || original.address === PERSONAL_FORWARD_ADDRESS) return { action: 'skip', reason: 'personal' };
    fromAddress = original.address;
    fromName = original.name ?? fromName;
  }

  const headers = input.headers ?? {};
  if (isSocial(fromAddress)) return { action: 'skip', reason: 'social' };
  if (hasChinese(`${input.subject ?? ''}\n${input.text ?? ''}`)) return { action: 'skip', reason: 'chinese' };
  if (isPromotional(headers)) return { action: 'skip', reason: 'promotional' };
  return { action: 'accept', fromAddress, fromName };
}
