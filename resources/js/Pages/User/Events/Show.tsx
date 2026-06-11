import { useEffect, useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import ConfirmDialog from '@/Components/ConfirmDialog';
import EnrollmentScheduleInfo from '@/Components/EnrollmentScheduleInfo';
import BatchEnrollmentRules from '@/Components/BatchEnrollmentRules';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { isEnrollmentOpenBySchedule } from '@/utils/appTimezone';
import { formatDateIndonesian } from '@/utils/dateFormatter';
import { getEffectivePhase } from '@/utils/enrollmentSchedule';

interface BatchRow {
    id: number;
    name: string;
    specialty: string | null;
    session_date: string;
    start_time: string;
    end_time: string;
    sessions_count: number;
    material: string | null;
    max_participants: number | null;
    allow_cross_batch_duplicate: boolean;
    allow_cross_event_enrollment: boolean;
    confirmed_count: number;
    remaining_slots: number | null;
    is_unlimited: boolean;
    my_enrollment_status?: string | null;
    is_past?: boolean;
    can_enroll?: boolean;
    enroll_block_reason?: string | null;
}

interface ShowProps extends PageProps {
    event: {
        id: number;
        title: string;
        description: string | null;
        phase: string;
        classification: { id: number; name: string } | null;
        enrollment_open: boolean;
        publish_start_at: string | null;
        publish_end_at: string | null;
    };
    batches: BatchRow[];
    canEnroll: boolean;
}

const phaseLabel: Record<string, string> = {
    waiting: 'Akan datang — pendaftaran belum dibuka',
    open: 'Pendaftaran dibuka',
    closed: 'Pendaftaran ditutup',
};

const EVENT_CLOSED_REASONS = new Set([
    'Event tidak tersedia untuk pendaftaran.',
    'Pendaftaran belum dibuka atau sudah ditutup untuk event ini.',
]);

export default function UserEventsShow({ event, batches = [], canEnroll = true }: ShowProps) {
    const [showEnrollConfirm, setShowEnrollConfirm] = useState(false);
    const [batchToEnroll, setBatchToEnroll] = useState<{ id: number; name: string } | null>(null);
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [batchToCancel, setBatchToCancel] = useState<{ id: number; name: string } | null>(null);
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(id);
    }, []);

    const enrollmentOpenEffective =
        event.enrollment_open ||
        isEnrollmentOpenBySchedule(event.publish_start_at, event.publish_end_at, now);

    const effectivePhase = getEffectivePhase(event.publish_start_at, event.publish_end_at, now);

    const openEnrollConfirm = (batch: BatchRow) => {
        setBatchToEnroll({ id: batch.id, name: batch.name });
        setShowEnrollConfirm(true);
    };

    const confirmEnroll = () => {
        if (batchToEnroll) {
            router.post(`/event-batches/${batchToEnroll.id}/enroll`, {}, { preserveScroll: true });
        }
        setShowEnrollConfirm(false);
        setBatchToEnroll(null);
    };

    const openCancelConfirm = (batch: BatchRow) => {
        setBatchToCancel({ id: batch.id, name: batch.name });
        setShowCancelConfirm(true);
    };

    const confirmCancelEnrollment = () => {
        if (batchToCancel) {
            router.post(`/event-batches/${batchToCancel.id}/cancel-enrollment`, {}, { preserveScroll: true });
        }
        setShowCancelConfirm(false);
        setBatchToCancel(null);
    };

    const active = (s?: string | null) => s === 'confirmed';

    const enrollBlockReason = (b: BatchRow): string | null => {
        if (active(b.my_enrollment_status)) {
            return null;
        }
        if (b.enroll_block_reason) {
            return b.enroll_block_reason;
        }
        if (!canEnroll) {
            return 'Anda tidak memiliki izin untuk mendaftar event.';
        }
        if (!enrollmentOpenEffective) {
            return 'Pendaftaran belum dibuka atau sudah ditutup untuk event ini.';
        }
        if (b.is_past) {
            return 'Sesi kelas ini sudah lewat.';
        }
        if (!b.is_unlimited && b.remaining_slots !== null && b.remaining_slots <= 0) {
            return 'Kuota kelas ini sudah penuh.';
        }
        return null;
    };

    const mayEnroll = (b: BatchRow) => {
        if (!canEnroll || !enrollmentOpenEffective || b.is_past || active(b.my_enrollment_status)) {
            return false;
        }

        if (b.enroll_block_reason && !EVENT_CLOSED_REASONS.has(b.enroll_block_reason)) {
            return false;
        }

        if (!b.is_unlimited && b.remaining_slots !== null && b.remaining_slots <= 0) {
            return false;
        }

        return true;
    };

    return (
        <UserLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200">
                <Link href="/events" className="text-sm text-primary font-semibold hover:underline mb-2 inline-block">
                    ← Semua events
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-3xl font-bold text-primary">{event.title}</h2>
                    {event.classification && (
                        <span className="text-sm font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                            {event.classification.name}
                        </span>
                    )}
                </div>
                <p className="text-sm font-medium text-gray-600 mt-2">
                    {phaseLabel[effectivePhase] ?? effectivePhase}
                </p>
                <EnrollmentScheduleInfo
                    phase={event.phase}
                    publishStartAt={event.publish_start_at}
                    publishEndAt={event.publish_end_at}
                />
                {event.description && <p className="text-gray-600 mt-3 max-w-3xl">{event.description}</p>}
            </div>

            <div className="space-y-4">
                {batches.map((b) => {
                    const blockReason = enrollBlockReason(b);
                    const enrolled = active(b.my_enrollment_status);

                    return (
                        <div key={b.id} className="bg-white rounded-xl shadow-custom p-5 border border-gray-100">
                            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-gray-900">{b.name}</h3>
                                    {b.specialty && <p className="text-secondary font-medium mt-1">{b.specialty}</p>}
                                    <p className="text-gray-700 mt-3">
                                        <span className="font-medium">Jadwal kelas:</span>{' '}
                                        {formatDateIndonesian(b.session_date)}
                                        <span className="text-gray-500">
                                            {' '}
                                            · {b.start_time} – {b.end_time} | {b.sessions_count} sesi
                                        </span>
                                    </p>
                                    {b.material && (
                                        <p className="text-sm text-gray-600 mt-2">
                                            <span className="font-semibold">Materi:</span> {b.material}
                                        </p>
                                    )}
                                    <p className="text-sm text-gray-500 mt-2">
                                        {b.is_unlimited ? (
                                            <span>Kuota: tanpa batas ({b.confirmed_count} terdaftar)</span>
                                        ) : (
                                            <span>
                                                Kuota: {b.confirmed_count}/{b.max_participants} terisi
                                                {b.remaining_slots !== null && b.remaining_slots > 0 && (
                                                    <span className="text-secondary">
                                                        {' '}
                                                        · {b.remaining_slots} slot tersisa
                                                    </span>
                                                )}
                                            </span>
                                        )}
                                    </p>
                                    <BatchEnrollmentRules batch={b} />
                                    {blockReason && !enrolled && (
                                        <p
                                            className="text-sm font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3"
                                            role="status"
                                        >
                                            {blockReason}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-col items-stretch gap-2 min-w-[180px]">
                                    {enrolled ? (
                                        <>
                                            <span className="text-center text-sm font-semibold px-3 py-2 rounded-lg bg-green-100 text-secondary">
                                                Terkonfirmasi
                                            </span>
                                            {canEnroll && (
                                                <button
                                                    type="button"
                                                    onClick={() => openCancelConfirm(b)}
                                                    className="text-sm text-danger font-semibold border border-danger/30 rounded-lg py-2 hover:bg-red-50"
                                                >
                                                    Batalkan
                                                </button>
                                            )}
                                        </>
                                    ) : mayEnroll(b) ? (
                                        <button
                                            type="button"
                                            onClick={() => openEnrollConfirm(b)}
                                            className="bg-primary text-white font-semibold py-2.5 rounded-lg hover:opacity-90"
                                        >
                                            Daftar
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled
                                            className="bg-gray-300 text-gray-500 font-semibold py-2.5 rounded-lg cursor-not-allowed opacity-80"
                                            aria-disabled="true"
                                        >
                                            Daftar
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <ConfirmDialog
                show={showEnrollConfirm}
                title="Konfirmasi pendaftaran"
                message={
                    batchToEnroll
                        ? `Daftar ke kelas "${batchToEnroll.name}" pada event "${event.title}"?\n\nPastikan jadwal dan kuota sesuai kebutuhan Anda.`
                        : ''
                }
                confirmText="Ya, daftar"
                cancelText="Batal"
                onConfirm={confirmEnroll}
                onCancel={() => {
                    setShowEnrollConfirm(false);
                    setBatchToEnroll(null);
                }}
                type="info"
            />

            <ConfirmDialog
                show={showCancelConfirm}
                title="Batalkan pendaftaran"
                message={
                    batchToCancel ? `Batalkan pendaftaran di kelas "${batchToCancel.name}"?` : ''
                }
                confirmText="Ya, batalkan"
                cancelText="Tidak"
                onConfirm={confirmCancelEnrollment}
                onCancel={() => {
                    setShowCancelConfirm(false);
                    setBatchToCancel(null);
                }}
                type="warning"
            />
        </UserLayout>
    );
}
