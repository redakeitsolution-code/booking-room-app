import { VoucherType } from '@/types';
import { formatDateOnly, formatMonth, formatRupiah, formatRupiahCompact, VOUCHER_TYPE_LABELS } from '@/utils/voucher';
import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from 'react';

export interface TrendPoint {
    /** Tanggal voucher, atau tanggal 1 bila dikelompokkan per bulan. */
    date: string;
    physical_count: number;
    electric_count: number;
    physical_nominal: number;
    electric_nominal: number;
}

export interface VoucherTrend {
    granularity: 'day' | 'month';
    points: TrendPoint[];
}

export type TrendMetric = 'count' | 'nominal';

/**
 * Warna per jenis voucher, tetap walau filter berubah. Sengaja bukan oranye / hijau,
 * karena di aplikasi ini keduanya berarti status (Pending / Done). Lolos validator
 * dataviz: aman untuk buta warna dan kontras >= 3:1 di latar putih.
 */
const SERIES_COLORS: Record<VoucherType, string> = {
    physical: '#2c5aa0',
    electric: '#0f9b8e',
};

const HEIGHT = 260;
const MARGIN = { top: 12, right: 60, bottom: 28 };

/** Skala 0..max dengan angka bulat, sekitar 4 garis bantu. */
function niceTicks(max: number, integer: boolean): number[] {
    const rough = Math.max(max, 1) / 4;
    const pow = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough && (!integer || Number.isInteger(s))) ?? 10 * pow;
    const count = Math.ceil(Math.max(max, 1) / step);

    return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/**
 * Grafik garis: jumlah request atau nominal dari waktu ke waktu, satu garis per
 * jenis voucher. Arahkan kursor (atau fokus lalu panah kiri/kanan) untuk membaca
 * angka per tanggal; semua angkanya juga ada di "Lihat sebagai tabel".
 */
export default function VoucherTrendChart({
    trend,
    metric,
    types,
    emptyText,
}: {
    trend: VoucherTrend;
    metric: TrendMetric;
    types: VoucherType[];
    emptyText: string;
}) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const [hover, setHover] = useState<number | null>(null);

    const { points, granularity } = trend;
    const valueOf = (p: TrendPoint, type: VoucherType) => p[`${type}_${metric}`];
    const max = Math.max(0, ...points.flatMap((p) => types.map((t) => valueOf(p, t))));
    const isEmpty = points.length === 0 || max === 0;

    useEffect(() => {
        const el = wrapperRef.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(el);
        return () => observer.disconnect();
    }, [isEmpty]);

    if (isEmpty) {
        return <p className="py-8 text-center text-sm text-gray-500">{emptyText}</p>;
    }

    const isMoney = metric === 'nominal';
    const formatValue = (v: number) => (isMoney ? formatRupiah(v) : `${v.toLocaleString('id-ID')} request`);
    const formatTick = (v: number) => (isMoney ? (v === 0 ? '0' : formatRupiahCompact(v)) : v.toLocaleString('id-ID'));
    const fullDate = (date: string) => (granularity === 'month' ? formatMonth(date) : formatDateOnly(date));
    // Label sumbu dibuat pendek: "10 Des" per hari, "Des 2026" per bulan.
    const axisDate = (date: string) => (granularity === 'month' ? formatMonth(date) : formatDateOnly(date).replace(/ \d{4}$/, ''));

    const ticks = niceTicks(max, !isMoney);
    const top = ticks[ticks.length - 1];
    const left = isMoney ? 72 : 36;
    const plotWidth = Math.max(0, width - left - MARGIN.right);
    const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
    const last = points.length - 1;

    const x = (i: number) => left + (last === 0 ? plotWidth / 2 : (i / last) * plotWidth);
    const y = (v: number) => MARGIN.top + plotHeight - (v / top) * plotHeight;

    const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(plotWidth / 72))));
    const active = hover !== null && hover <= last ? hover : null;

    // Nama di ujung garis hanya bila tidak bertumpuk; legenda selalu ada untuk 2 jenis.
    const ends = types.map((t) => y(valueOf(points[last], t)));
    const showEndLabels = types.length > 1 && Math.abs(ends[0] - ends[1]) >= 16;

    const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
        if (last === 0 || plotWidth === 0) {
            setHover(0);
            return;
        }
        const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
        setHover(Math.min(last, Math.max(0, Math.round(((px - left) / plotWidth) * last))));
    };

    const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
        const current = active ?? last;
        const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        setHover(Math.min(last, Math.max(0, next)));
    };

    return (
        <div>
            {types.length > 1 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2 text-xs text-gray-600">
                    {types.map((t) => (
                        <span key={t} className="inline-flex items-center gap-1.5">
                            <span className="inline-block w-4 h-0.5 rounded-full" style={{ backgroundColor: SERIES_COLORS[t] }} aria-hidden />
                            {VOUCHER_TYPE_LABELS[t]}
                        </span>
                    ))}
                </div>
            )}

            <div ref={wrapperRef} className="relative" style={{ height: HEIGHT }}>
                {width > 0 && (
                    <svg
                        width={width}
                        height={HEIGHT}
                        role="img"
                        tabIndex={0}
                        aria-label={`Grafik garis ${isMoney ? 'total nominal' : 'jumlah request'} voucher, ${fullDate(points[0].date)} sampai ${fullDate(points[last].date)}. Angkanya ada di tabel di bawah grafik.`}
                        className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        style={{ touchAction: 'pan-y' }}
                        onPointerMove={onPointerMove}
                        onPointerDown={onPointerMove}
                        onPointerLeave={() => setHover(null)}
                        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setHover(last)}
                        onBlur={() => setHover(null)}
                        onKeyDown={onKeyDown}
                    >
                        {ticks.map((t) => (
                            <g key={t}>
                                <line x1={left} x2={left + plotWidth} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#d1d5db' : '#eef0f3'} />
                                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-gray-500 text-[11px] tabular-nums">
                                    {formatTick(t)}
                                </text>
                            </g>
                        ))}

                        {points.map((p, i) =>
                            i % labelEvery === 0 ? (
                                <text key={p.date} x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="fill-gray-500 text-[11px]">
                                    {axisDate(p.date)}
                                </text>
                            ) : null,
                        )}

                        {active !== null && <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + plotHeight} stroke="#9ca3af" />}

                        {types.map((t) => (
                            <path
                                key={t}
                                d={points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(valueOf(p, t))}`).join('')}
                                fill="none"
                                stroke={SERIES_COLORS[t]}
                                strokeWidth={2}
                                strokeLinejoin="round"
                                strokeLinecap="round"
                            />
                        ))}

                        {types.map((t, s) => (
                            <g key={t}>
                                <circle cx={x(active ?? last)} cy={y(valueOf(points[active ?? last], t))} r={4.5} fill={SERIES_COLORS[t]} stroke="#fff" strokeWidth={2} />
                                {showEndLabels && (
                                    <text x={x(last) + 10} y={ends[s]} dy="0.32em" className="fill-gray-700 text-xs font-semibold">
                                        {VOUCHER_TYPE_LABELS[t]}
                                    </text>
                                )}
                            </g>
                        ))}
                    </svg>
                )}

                {active !== null && width > 0 && (
                    <div
                        role="status"
                        className="pointer-events-none absolute top-3 z-10 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg whitespace-nowrap"
                        style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
                    >
                        <div className="text-gray-300 mb-1">{fullDate(points[active].date)}</div>
                        {types.map((t) => (
                            <div key={t} className="flex items-center gap-2">
                                {/* Garis kunci diberi tepi putih supaya terbaca di latar gelap */}
                                <span className="inline-block w-3 h-1 rounded-full ring-1 ring-white/70" style={{ backgroundColor: SERIES_COLORS[t] }} aria-hidden />
                                <span className="text-sm font-semibold">{formatValue(valueOf(points[active], t))}</span>
                                <span className="text-gray-300">{VOUCHER_TYPE_LABELS[t]}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-primary font-semibold w-fit">Lihat sebagai tabel</summary>
                <div className="mt-2 max-h-64 overflow-auto border border-gray-100 rounded-lg">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-gray-600 sticky top-0">
                            <tr>
                                <th className="px-3 py-2 text-left font-semibold">{granularity === 'month' ? 'Bulan' : 'Tanggal voucher'}</th>
                                {types.map((t) => (
                                    <th key={t} className="px-3 py-2 text-right font-semibold">
                                        {VOUCHER_TYPE_LABELS[t]}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {points.map((p) => (
                                <tr key={p.date} className="border-t border-gray-100">
                                    <td className="px-3 py-1.5">{fullDate(p.date)}</td>
                                    {types.map((t) => (
                                        <td key={t} className="px-3 py-1.5 text-right tabular-nums">
                                            {isMoney ? formatRupiah(valueOf(p, t)) : valueOf(p, t).toLocaleString('id-ID')}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    );
}
