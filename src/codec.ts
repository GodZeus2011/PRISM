import { parse } from 'path';
import { MAX_BOARD_DIM, MIN_BOARD_DIM } from './engine';
import {
    BeamColor,
    Cell,
    Dir,
    FiberVariant,
    LevelData,
    PieceType,
    PortalChannel,
} from './types';

const TYPE_CODES: ReadonlyArray<PieceType> = [
    'emitter', 'mirror', 'one_way', 'splitter', 'prism', 'filter',
    'gate_and', 'gate_or', 'gate_not', 'gate_xor',
    'portal', 'fiber', 'receiver', 'wall', 'void',
];

const TYPE_TO_IDX = new Map<PieceType, number>(TYPE_CODES.map((t, i) => [t, i]));
const VALID_COLORS = new Set<BeamColor>(['R', 'G', 'B', 'C', 'M', 'Y', 'W']);
const VALID_CHANNELS = new Set<PortalChannel>(['A', 'B', 'C', 'D', 'E', 'F']);

function toBase64Url(str: string): string {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
    const clean = b64url.trim().replace(/-/g, '+').replace(/_/g, '/');
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

function rleEncodeVoidMask(width: number, height: number, voidSet: Set<number>): string {
    const total = width * height;
    let out = '';
    let i = 0;
    while (i < total) {
        const ch = voidSet.has(i) ? 'v' : '.';
        let run = 1;
        while (i + run < total && (voidSet.has(i + run) ? 'v' : '.') === ch) run++;
        out += run === 1 ? ch : `${run}${ch}`;
        i += run;
    }
    return out;
}

function rleDecodeVoidMask(rle: string, width: number, height: number): Cell[] {
    const cells: Cell[] = [];
    let idx = 0;
    const max = width * height;
    const re = /(\d*)([.v])/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(rle)) !== null && idx < max) {
        const count = match[1] ? parseInt(match[1], 10) : 1;
        const isVoid = match[2] === 'v';
        for (let k = 0; k < count && idx < max; k++, idx++) {
            if (isVoid) {
                const r = Math.floor(idx / width);
                const c = idx % width;
                cells.push({ r, c, type: 'void', dir: 0, color: 'W', locked: true, pairId: null });
            }
        }
    }
    return cells;
}

export function encodeLevel(level: LevelData): string {
    const w = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(level.width)));
    const h = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(level.height)));
    const voidSet = new Set<number>();
    const pieces: Array<Array<number | string>> = [];

    for (const cell of level.cells) {
        if (cell.r < 0 || cell.r >= h || cell.c < 0 || cell.c >= w) continue;
        if (cell.type === 'void') {
            voidSet.add(cell.r * w + cell.c);
            continue;
        }
        const code = TYPE_TO_IDX.get(cell.type);
        if (code === undefined) continue;
        const tuple: Array<number | string> = [
            cell.r, cell.c, code, cell.dir, cell.color, cell.locked ? 1 : 0,
        ];
        if (cell.type === 'portal') tuple.push(cell.pairId ?? 'A');
        else if (cell.type === 'fiber') tuple.push(cell.variant === 'straight' ? 's' : 'c');
        pieces.push(tuple);
    }

    const payload = {
        v: 2,
        t: (level.title || 'Custom Stage').trim().slice(0, 40),
        w,
        h,
        g: voidSet.size > 0 ? rleEncodeVoidMask(w, h, voidSet) : '',
        p: pieces,
    };
    return toBase64Url(JSON.stringify(payload));
}

export function buildShareCode(level: LevelData): string {
    return `PRISM:${encodeLevel(level)}`;
}

export function buildShareUrl(level: LevelData): string {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#level=${encodeLevel(level)}`;
}

export type DecodeResult =
    | { ok: true; level: LevelData }
    | { ok: false; error: string };

export function decodeLevel(input: string): DecodeResult {
    const raw = input.trim();
    if (!raw) return { ok: false, error: 'Paste a PRISM share link or code to import.'};

    let token = raw;
    const hashMatch = raw.match(/#level=([A-Za-z0-9_-]+)/);
    if (hashMatch) token = hashMatch[1];
    else if (raw.toUpperCase().startsWith('PRISM:')) token = raw.slice(6).trim();

    if (!/^[A-Za-z0-9_-]{8,}$/.test(token)) {
        return { ok: false, error: 'Invalid code format. Expected a #level= URL or PRISM: code.' };
    }

    try {
        const parsed = JSON.parse(fromBase64Url(token)) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: 'Corrupt level payload.' };
        }

        if (parsed.v === 2 && Array.isArray(parsed.p)) {
            const w = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(Number(parsed.w) || 10)));
            const h = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(Number(parsed.h) || 10)));
            const cells: Cell[] =
                typeof parsed.g === 'string' && parsed.g.length > 0 ? rleDecodeVoidMask(parsed.g, w, h) : [];
            const seen = new Set<string>(cells.map((c) => `${c.r},${c.c}`));

            for (const item of parsed.p as unknown[]) {
                if (!Array.isArray(item) || item.length < 6) continue;
                const r = Number(item[0]);
                const c = Number(item[1]);
                const type = TYPE_CODES[Number(item[2])];
                if (!type || !Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= h || c < 0 || c >= w) continue;
                const key = `${r},${c}`;
                if (seen.has(key)) continue;
                seen.add(key);

                const dir = (((Number(item[3]) || 0) % 4) + 4) % 4 as Dir;
                const color = VALID_COLORS.has(item[4] as BeamColor) ? (item[4] as BeamColor) : 'W';
                const locked = type === 'wall' ? true : Boolean(item[5]);
                const extra = item[6];
                const pairId: PortalChannel | null =
                    type === 'portal' && VALID_CHANNELS.has(extra as PortalChannel) ? (extra as PortalChannel) : type === 'portal' ? 'A' : null;
                const variant: FiberVariant | undefined =
                    type === 'fiber' ? (extra === 's' ? 'straight' : 'corner') : undefined;
                cells.push({ r, c, type, dir, color, locked, pairId, variant });
            }

            if (cells.filter((c) => c.type !== 'void').length === 0) {
                return { ok: false, error: 'This level code contains no optical pieces.' };
            }
            const title = typeof parsed.t === 'string' && parsed.t.trim() ? parsed.t.trim().slice(0, 40) : 'Shared Stage';
            return { ok: true, level: { title, width: w, height: h, cells } };
        }

        if (Array.isArray(parsed.cells)) {
            const size = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(Number(parsed.size) || 10)));
            const cells: Cell[] = [];
            for (const item of parsed.cells as Array<Partial<Cell>>) {
                if (!item || typeof item !== 'object') continue;
                const r = Number(item.r);
                const c = Number(item.c);
                if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= size || c < 0 || c >= size) continue;
                if (!TYPE_TO_IDX.has(item.type as PieceType)) continue;
                const dir = (((Number(item.dir) || 0) % 4) + 4) % 4 as Dir;
                const color = VALID_COLORS.has(item.color as BeamColor) ? (item.color as BeamColor) : 'W';
                const pairId = item.type === 'portal' && VALID_CHANNELS.has(item.pairId as PortalChannel) ? (item.pairId as PortalChannel) : item.type === 'portal' ? 'A' : null;
                cells.push({ r, c, type: item.type as PieceType, dir, color, locked: Boolean(item.locked), pairId });
            }
            if (cells.length === 0) return { ok: false, error: 'This level code contains no valid optical pieces.' };
            const title = typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim().slice(0, 40) : 'Shared Stage';
            return { ok: true, level: { title, width: size, height: size, cells } };
        }
        return { ok: false, error: 'Unrecognized PRISM stage format.' };
    } catch {
        return { ok: false, error: 'Unable to decode stage. The link or PRISM code may be corrupted.' };
    }
}

export function loadLevelFromHash(): DecodeResult | null {
    const hash = window.location.hash;
    if (!hash || !hash.includes('level=')) return null;
    return decodeLevel(hash);
}