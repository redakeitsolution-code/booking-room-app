export const DEFAULT_APP_TIMEZONE = 'Asia/Jakarta';
export const DEFAULT_APP_TIMEZONE_LABEL = 'WIB';

const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatDateTimeInAppTimezone(
    iso: string | null | undefined,
    timezone: string = DEFAULT_APP_TIMEZONE,
): string {
    if (!iso) {
        return '-';
    }

    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).formatToParts(date);

    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value ?? '';

    const day = parseInt(get('day'), 10);
    const month = parseInt(get('month'), 10);
    const year = get('year');
    const hours = get('hour');
    const minutes = get('minute');

    return `${day} ${monthNames[month - 1]} ${year}, ${hours}:${minutes}`;
}

export function formatClockInAppTimezone(
    date: Date,
    timezone: string = DEFAULT_APP_TIMEZONE,
    withSeconds = true,
): string {
    return new Intl.DateTimeFormat('id-ID', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: withSeconds ? '2-digit' : undefined,
        hour12: false,
    }).format(date);
}

export function formatClockDateInAppTimezone(
    date: Date,
    timezone: string = DEFAULT_APP_TIMEZONE,
): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).formatToParts(date);

    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value ?? '';

    return `${get('weekday')}, ${get('day')} ${get('month')} ${get('year')}`;
}

/** Apakah waktu sekarang sudah melewati target ISO (untuk sinkron tombol daftar). */
export function isPastInAppTimezone(iso: string | null | undefined, nowMs: number = Date.now()): boolean {
    if (!iso) {
        return false;
    }

    const target = new Date(iso).getTime();

    return !Number.isNaN(target) && nowMs >= target;
}

export function isEnrollmentOpenBySchedule(
    publishStartAt: string | null,
    publishEndAt: string | null,
    nowMs: number = Date.now(),
): boolean {
    if (publishStartAt && !isPastInAppTimezone(publishStartAt, nowMs)) {
        return false;
    }

    if (publishEndAt && isPastInAppTimezone(publishEndAt, nowMs)) {
        return false;
    }

    return true;
}
