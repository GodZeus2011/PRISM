import { json } from "stream/consumers";
import { getProgressStorageKey } from "./devMode";

export interface PrismProgress {
    completedCampaign: string[];
    completedTutorial: string[];
}

export const EMPTY_PROGRESS: PrismProgress = {
    completedCampaign: [],
    completedTutorial: [],
};

export function loadProgress(): PrismProgress {
    try {
        const raw = window.localStorage.getItem(getProgressStorageKey());
        if (!raw) return { completedCampaign: [], completedTutorial: [] };
        const parsed = JSON.parse(raw) as Partial<PrismProgress>;
        return {
            completedCampaign: Array.isArray(parsed.completedCampaign)
                ? parsed.completedCampaign.filter((v): v is string => typeof v === 'string')
                : [],
            completedTutorial: Array.isArray(parsed.completedTutorial)
                ? parsed.completedTutorial.filter((v): v is string => typeof v === 'string')
                : [],
        };
    } catch {
        return { completedCampaign: [], completedTutorial: [] };
    }
}

export function saveProgress(progress: PrismProgress): void {
  try {
    window.localStorage.setItem(getProgressStorageKey(), JSON.stringify(progress));
  } catch {}
}

export function markCompleted(
    current: PrismProgress,
    track: 'campaign' | 'tutorial',
    id: string
): PrismProgress {
    if (track === 'campaign') {
        if (current.completedCampaign.includes(id)) return current;
        const next = { ...current, completedCampaign: [...current.completedCampaign, id] };
        saveProgress(next);
        return next;
    }
    if (current.completedTutorial.includes(id)) return current;
    const next = { ...current, completedTutorial: [...current.completedTutorial, id] };
    saveProgress(next);
    return next;
}

export function clearProgress(): PrismProgress {
    const empty = { completedCampaign: [], completedTutorial: [] };
    saveProgress(empty);
    return empty;
}

export function isCampaignNodeUnlocked(
    index: number,
    campaignIds: readonly string[],
    progress: PrismProgress
): boolean {
    if (index <= 0) return true;
    const prevId = campaignIds[index - 1];
    return Boolean(prevId && progress.completedCampaign.includes(prevId));
}