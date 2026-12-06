import { localShopRepository } from '../data/repository';
import { WRAP_OPTIONS } from '../stores/useBouquetStore';

export interface SharedBouquetData {
  items: Array<{ flowerId: string; count: number }>;
  wrapId?: string;
  cardNote?: string;
}

const MAX_SHARED_STEMS = 15;

export function buildBouquetShareUrl(
  baseUrl: string,
  stems: Array<{ flowerId: string }>,
  wrapId: string,
  cardNote: string,
): string {
  const counts = new Map<string, number>();
  for (const s of stems) {
    counts.set(s.flowerId, (counts.get(s.flowerId) ?? 0) + 1);
  }

  const params = new URLSearchParams();
  params.set('bouquet', '1');
  if (wrapId) params.set('wrap', wrapId);
  if (counts.size > 0) {
    params.set(
      'stems',
      Array.from(counts.entries())
        .map(([id, count]) => `${id}:${count}`)
        .join(','),
    );
  }
  const trimmedNote = cardNote.trim().slice(0, 80);
  if (trimmedNote) {
    params.set('note', trimmedNote);
  }

  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}${params.toString()}`;
}

export function parseBouquetShareUrl(search: string): SharedBouquetData | null {
  const query = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(query);
  if (params.get('bouquet') !== '1') return null;

  const rawStems = params.get('stems') ?? '';
  const items: Array<{ flowerId: string; count: number }> = [];
  let total = 0;

  for (const part of rawStems.split(',')) {
    const [rawId, rawCount] = part.split(':');
    const flowerId = rawId?.trim();
    if (!flowerId || !localShopRepository.getFlowerById(flowerId)) continue;
    const requested = Math.max(1, Number.parseInt(rawCount ?? '1', 10) || 1);
    const allowed = Math.min(requested, MAX_SHARED_STEMS - total);
    if (allowed <= 0) break;
    items.push({ flowerId, count: allowed });
    total += allowed;
  }

  if (items.length === 0) return null;

  const rawWrap = params.get('wrap')?.trim();
  const wrapId = WRAP_OPTIONS.some((w) => w.id === rawWrap) ? rawWrap : undefined;
  const rawNote = params.get('note');
  const cardNote = rawNote !== null ? rawNote.slice(0, 80) : undefined;

  return { items, wrapId, cardNote };
}
