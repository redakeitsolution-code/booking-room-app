import { PageProps } from '@/types';
import {
    EventPhase,
    formatCountdownText,
    formatDateTimeIndonesianFromIso,
    getCountdownParts,
    getEffectivePhase,
    getEnrollmentScheduleTarget,
} from '@/utils/enrollmentSchedule';
import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

interface EnrollmentScheduleInfoProps {
    phase: EventPhase;
    publishStartAt: string | null;
    publishEndAt: string | null;
    compact?: boolean;
}

export default function EnrollmentScheduleInfo({
    phase: _serverPhase,
    publishStartAt,
    publishEndAt,
    compact = false,
}: EnrollmentScheduleInfoProps) {
    const { appTimezone = 'Asia/Jakarta' } = usePage<PageProps>().props as PageProps & {
        appTimezone?: string;
    };

    const [now, setNow] = useState(() => Date.now());
    const reloadedRef = useRef(false);

    const phase = getEffectivePhase(publishStartAt, publishEndAt, now);
    const { target, kind } = getEnrollmentScheduleTarget(phase, publishStartAt, publishEndAt);
    const countdown = target ? getCountdownParts(target, now) : null;

    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(id);
    }, []);

    useEffect(() => {
        if (!countdown?.expired || reloadedRef.current) {
            return;
        }

        if (kind === 'opens' || kind === 'closes') {
            reloadedRef.current = true;
            router.reload({ preserveScroll: true });
        }
    }, [countdown?.expired, kind]);

    if (phase === 'closed') {
        return (
            <p className={`text-gray-600 ${compact ? 'text-xs mt-2' : 'text-sm mt-3'}`}>
                Pendaftaran sudah ditutup
                {publishEndAt && (
                    <span className="text-gray-500">
                        {' '}
                        · ditutup pada {formatDateTimeIndonesianFromIso(publishEndAt, appTimezone)}
                    </span>
                )}
            </p>
        );
    }

    if (phase === 'waiting' && publishStartAt) {
        return (
            <div
                className={`rounded-lg border border-amber-200 bg-amber-50 ${
                    compact ? 'px-3 py-2 mt-2' : 'px-4 py-3 mt-3'
                }`}
            >
                <p className={`font-semibold text-amber-900 ${compact ? 'text-xs' : 'text-sm'}`}>
                    Pendaftaran dibuka pada {formatDateTimeIndonesianFromIso(publishStartAt, appTimezone)}
                </p>
                {countdown && !countdown.expired && (
                    <p className={`text-amber-800 mt-1 ${compact ? 'text-xs' : 'text-sm'}`}>
                        <span className="font-medium">Countdown: </span>
                        {formatCountdownText(countdown)}
                    </p>
                )}
            </div>
        );
    }

    if (phase === 'open') {
        return (
            <div className={compact ? 'mt-2 space-y-1' : 'mt-3 space-y-2'}>
                <p className={`font-medium text-secondary ${compact ? 'text-xs' : 'text-sm'}`}>
                    Pendaftaran sedang dibuka
                </p>
                {publishEndAt && (
                    <div
                        className={`rounded-lg border border-green-200 bg-green-50 ${
                            compact ? 'px-3 py-2' : 'px-4 py-3'
                        }`}
                    >
                        <p className={`text-green-900 ${compact ? 'text-xs' : 'text-sm'}`}>
                            Pendaftaran ditutup pada {formatDateTimeIndonesianFromIso(publishEndAt, appTimezone)}
                        </p>
                        {countdown && !countdown.expired && kind === 'closes' && (
                            <p className={`text-green-800 mt-1 ${compact ? 'text-xs' : 'text-sm'}`}>
                                <span className="font-medium">Sisa waktu: </span>
                                {formatCountdownText(countdown)}
                            </p>
                        )}
                    </div>
                )}
            </div>
        );
    }

    return null;
}
