import { useState } from 'react';

export interface BarDatum {
    key: string | number;
    /** Label singkat di samping batang (kode departemen). */
    label: string;
    /** Nama lengkap untuk tooltip & label aksesibel. */
    title: string;
    value: number;
    /** Teks nilai di ujung batang. */
    display: string;
    /** Baris tambahan di tooltip. */
    details?: string[];
}

/**
 * Batang horizontal berperingkat (terbesar di atas), satu warna.
 *
 * Mengikuti spesifikasi dataviz: batang <= 24px (di sini 16px), ujung data
 * membulat 4px dan pangkal persegi, satu nilai di ujung batang, tooltip per
 * batang saat hover / fokus keyboard. Tabel ringkasan di bawah grafik adalah
 * tampilan tabelnya, jadi tooltip hanya pelengkap.
 */
export default function DepartmentBarChart({ data, emptyText }: { data: BarDatum[]; emptyText: string }) {
    const [active, setActive] = useState<string | number | null>(null);
    const sorted = [...data].sort((a, b) => b.value - a.value);
    const max = Math.max(0, ...sorted.map((d) => d.value));

    if (sorted.length === 0 || max === 0) {
        return <p className="py-8 text-center text-sm text-gray-500">{emptyText}</p>;
    }

    return (
        <ul className="space-y-1.5" role="list">
            {sorted.map((d) => {
                // Batang terpanjang 78% lebar area, sisanya ruang untuk angka di ujung.
                const width = d.value > 0 ? Math.max(1, (d.value / max) * 78) : 0;
                const isActive = active === d.key;

                return (
                    <li
                        key={d.key}
                        tabIndex={0}
                        aria-label={`${d.title}: ${d.display}${d.details?.length ? `. ${d.details.join('. ')}` : ''}`}
                        onPointerEnter={() => setActive(d.key)}
                        onPointerLeave={() => setActive((cur) => (cur === d.key ? null : cur))}
                        onFocus={() => setActive(d.key)}
                        onBlur={() => setActive((cur) => (cur === d.key ? null : cur))}
                        className="relative grid grid-cols-[4.5rem_1fr] items-center gap-2 py-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <span className="text-sm font-semibold text-gray-700 truncate" title={d.title}>
                            {d.label}
                        </span>
                        <span className="flex items-center gap-2 min-w-0 border-l border-gray-200 h-6">
                            {width > 0 && (
                                <span
                                    className={`h-4 rounded-r bg-primary transition-opacity ${isActive ? 'opacity-80' : ''}`}
                                    style={{ width: `${width}%` }}
                                    aria-hidden
                                />
                            )}
                            <span className="text-xs text-gray-700 tabular-nums whitespace-nowrap">{d.display}</span>
                        </span>

                        {isActive && (
                            <span
                                role="tooltip"
                                className="pointer-events-none absolute z-10 left-20 bottom-full mb-1 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg whitespace-nowrap"
                            >
                                <span className="block text-sm font-semibold">{d.display}</span>
                                <span className="block text-gray-300">{d.title}</span>
                                {d.details?.map((line) => (
                                    <span key={line} className="block text-gray-300">
                                        {line}
                                    </span>
                                ))}
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
