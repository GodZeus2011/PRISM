import type { PrismProgress } from '../progress';
import type { CampaignChapter, CampaignNode } from './helpers';
import { SECTOR_01_CHAPTER } from './sector01';
import { SECTOR_02_CHAPTER } from './sector02';

export {
    cell,
    formatCampaignNodeSnippet,
    voidChamfer,
    voidRect,
    wall,
    type CampaignChapter,
    type CampaignNode,
    type ChapterPalette,
    type ExportNodeMeta,
} from './helpers';

export const CHAPTERS: readonly CampaignChapter[] = [
    SECTOR_01_CHAPTER,
    SECTOR_02_CHAPTER,
];

export const ALL_CAMPAIGN_LEVELS: readonly CampaignNode[] = CHAPTERS.flatMap((ch) => ch.levels);

export function isChapterUnlocked(
    chapter: CampaignChapter,
    progress: PrismProgress,
    unlockAll = false
): boolean {
    if (unlockAll || !chapter.unlockAfterStageId) return true;
    return progress.completedCampaign.includes(chapter.unlockAfterStageId);
}

export function isChapterStageUnlocked(
    chapter: CampaignChapter,
    localIndex: number,
    progress: PrismProgress,
    unlockAll = false
): boolean {
    if (unlockAll) return true;
    if (!isChapterUnlocked(chapter, progress, false)) return false;
    if (localIndex <= 0) return true;
    const prev = chapter.levels[localIndex - 1];
    return Boolean(prev && progress.completedCampaign.includes(prev.id));
}

export function getGlobalStageIndex(chapterIndex: number, localIndex: number): number {
    let offset = 0;
    for (let i = 0; i < chapterIndex && i < CHAPTERS.length; i++) {
        offset += CHAPTERS[i].levels.length;
    }
    return offset + localIndex;
}

export function findChapterIndexForGlobalStage(globalIndex: number): number {
    let remaining = globalIndex;
    for (let i = 0; i < CHAPTERS.length; i++) {
        if (remaining < CHAPTERS[i].levels.length) return i;
        remaining -= CHAPTERS[i].levels.length;
    }
    return 0;
}

export function getSuggestedNextStageMeta(): { id: string; number: string; prefix: string } {
    const targetIdx = CHAPTERS.length - 1;
    const ch = CHAPTERS[targetIdx];
    const nextNum = String(ch.levels.length + 1).padStart(2, '0');
    const chNum = targetIdx + 1;
    return {
        id: `s${chNum}-${nextNum}`,
        number: nextNum,
        prefix: `S${chNum}`,
    };
}
