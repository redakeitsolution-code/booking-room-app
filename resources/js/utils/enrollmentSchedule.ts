import { formatDateTimeInAppTimezone, DEFAULT_APP_TIMEZONE } from '@/utils/appTimezone';

export type EventPhase = 'waiting' | 'open' | 'closed' | string;

export interface CountdownParts {
    totalMs: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    expired: boolean;
}

export function getCountdownParts(targetIso: string | null, nowMs: number = Date.now()): CountdownParts | null {
    if (!targetIso) {
        return null;
    }

    const target = new Date(targetIso).getTime();
    if (Number.isNaN(target)) {
        return null;
    }

    const totalMs = Math.max(0, target - nowMs);
    const expired = totalMs <= 0;

    const totalSeconds = Math.floor(totalMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { totalMs, days, hours, minutes, seconds, expired };
}

export function formatCountdownText(parts: CountdownParts): string {
    if (parts.expired) {
        return '0 detik';
    }

    const segments: string[] = [];

    if (parts.days > 0) {
        segments.push(`${parts.days} hari`);
    }
    if (parts.hours > 0 || parts.days > 0) {
        segments.push(`${parts.hours} jam`);
    }
    if (parts.minutes > 0 || parts.hours > 0 || parts.days > 0) {
        segments.push(`${parts.minutes} menit`);
    }
    if (parts.days === 0 && parts.hours === 0) {
        segments.push(`${parts.seconds} detik`);
    }

    return segments.slice(0, 3).join(' ');
}

/** Format ISO datetime ke zona aplikasi, mis. "15 Juni 2026, 08:00" */
export function formatDateTimeIndonesianFromIso(
    iso: string | null | undefined,
    timezone: string = DEFAULT_APP_TIMEZONE,
): string {
    return formatDateTimeInAppTimezone(iso, timezone);
}

export function getEnrollmentScheduleTarget(
    phase: EventPhase,
    publishStartAt: string | null,
    publishEndAt: string | null,
): { target: string | null; kind: 'opens' | 'closes' | null } {
    if (phase === 'waiting' && publishStartAt) {
        return { target: publishStartAt, kind: 'opens' };
    }

    if (phase === 'open' && publishEndAt) {
        return { target: publishEndAt, kind: 'closes' };
    }

    return { target: null, kind: null };
}

export function getEffectivePhase(
    publishStartAt: string | null,
    publishEndAt: string | null,
    nowMs: number = Date.now(),
): EventPhase {
    const startMs = publishStartAt ? new Date(publishStartAt).getTime() : null;
    const endMs = publishEndAt ? new Date(publishEndAt).getTime() : null;

    if (endMs !== null && !Number.isNaN(endMs) && nowMs >= endMs) {
        return 'closed';
    }

    if (startMs !== null && !Number.isNaN(startMs) && nowMs < startMs) {
        return 'waiting';
    }

    return 'open';
}
