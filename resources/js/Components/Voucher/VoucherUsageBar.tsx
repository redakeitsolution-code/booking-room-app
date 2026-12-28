/**
 * Bar tipis bersegmen: pembagian kuota satu departemen menjadi
 * Done / On Progress / Pending / sisa. Tanpa teks di bar: angkanya ada di
 * kolom tabel di sampingnya. Satu legenda (VoucherUsageLegend) untuk seluruh tabel.
 *
 * Warna memakai palet status aplikasi (sudah dicek validator dataviz:
 * aman untuk buta warna; kontras rendah diimbangi angka di tabel).
 */

const SEGMENTS = [
    { key: 'done', label: 'Done', className: 'bg-secondary' },
    { key: 'on_progress', label: 'On Progress', className: 'bg-primary' },
    { key: 'pending', label: 'Pending', className: 'bg-warning' },
] as const;

interface UsageBarProps {
    quota: number;
    done: number;
    on_progress: number;
    pending: number;
    remaining: number;
    /** Nama departemen untuk label aksesibel / tooltip. */
    name: string;
}

export function VoucherUsageBar({ quota, done, on_progress, pending, remaining, name }: UsageBarProps) {
    const values = { done, on_progress, pending };
    const description = `${name}: Done ${done}, On Progress ${on_progress}, Pending ${pending}, Sisa ${remaining} dari kuota ${quota}`;

    if (quota <= 0) {
        return <div className="h-2 rounded-full bg-gray-100" role="img" aria-label={description} title={description} />;
    }

    return (
        <div
            className="flex h-2 w-full gap-0.5 rounded-full bg-gray-100 overflow-visible"
            role="img"
            aria-label={description}
            title={description}
        >
            {SEGMENTS.map((s) =>
                values[s.key] > 0 ? (
                    <div
                        key={s.key}
                        className={`${s.className} h-full rounded-full`}
                        style={{ width: `${(values[s.key] / quota) * 100}%` }}
                    />
                ) : null,
            )}
        </div>
    );
}

export function VoucherUsageLegend() {
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
            {SEGMENTS.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1.5">
                    <span className={`inline-block w-3 h-2 rounded-full ${s.className}`} aria-hidden />
                    {s.label}
                </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-2 rounded-full bg-gray-100 border border-gray-200" aria-hidden />
                Sisa
            </span>
        </div>
    );
}
