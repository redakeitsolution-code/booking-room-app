import ManagerLayout from '@/Layouts/ManagerLayout';
import Modal from '@/Components/Modal';
import Pagination from '@/Components/Pagination';
import DepartmentBarChart, { BarDatum } from '@/Components/Voucher/DepartmentBarChart';
import VoucherTrendChart, { TrendMetric, VoucherTrend } from '@/Components/Voucher/VoucherTrendChart';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import VoucherTypeBadge from '@/Components/Voucher/VoucherTypeBadge';
import { VoucherUsageBar, VoucherUsageLegend } from '@/Components/Voucher/VoucherUsageBar';
import { PageProps, Paginated, VoucherPeriodSummary, VoucherRequestRow, VoucherStatus, VoucherType } from '@/types';
import {
    formatDateOnly,
    formatPeriodRange,
    formatRupiah,
    formatRupiahCompact,
    VOUCHER_STATUS_LABELS,
    VOUCHER_STATUSES,
    VOUCHER_TYPE_LABELS,
    VOUCHER_TYPES,
} from '@/utils/voucher';
import { router, usePage } from '@inertiajs/react';
import { KeyboardEvent, useState } from 'react';
import { FaCog, FaExternalLinkAlt, FaFileExcel } from 'react-icons/fa';

interface Filters {
    period_id: string;
    department_id: string;
    type: 'all' | VoucherType;
    status: 'all' | VoucherStatus;
    date_from: string;
    date_to: string;
    per_page: string;
}

/** Angka per departemen dari VoucherReportService (juga bentuk baris Total). */
interface SummaryNumbers {
    physical_quota: number;
    physical_pending: number;
    physical_on_progress: number;
    physical_done: number;
    physical_used: number;
    physical_used_total: number;
    physical_remaining: number;
    electric_budget: number;
    electric_count: number;
    electric_pending: number;
    electric_on_progress: number;
    electric_done: number;
    electric_used: number;
    electric_used_total: number;
    electric_remaining: number;
    request_count: number;
    pending: number;
    on_progress: number;
    done: number;
    cancelled: number;
    total_nominal: number;
}

interface SummaryRow extends SummaryNumbers {
    department_id: number;
    code: string;
    name: string;
}

interface Analytics {
    physical_usage_rate?: number | null;
    electric_usage_rate?: number | null;
    completion_rate?: number | null;
    avg_nominal?: number | null;
    top_department?: { code: string; name: string; request_count: number } | null;
}

type CardFormat = 'count' | 'rupiah' | 'percent' | 'department';

interface CardDef {
    key: string;
    label: string;
    group: string;
    format: CardFormat;
    description: string;
}

interface ReportProps extends PageProps {
    periods: { id: number; name: string }[];
    period: VoucherPeriodSummary | null;
    allPeriods: boolean;
    departments: { id: number; code: string; name: string }[];
    filters: Filters;
    perPageOptions: number[];
    summary: SummaryRow[];
    totals: SummaryNumbers;
    analytics: Analytics;
    trend: VoucherTrend;
    cards: { catalog: CardDef[]; enabled: string[] };
    details: Paginated<VoucherRequestRow>;
}

type ChartMetric = 'total_nominal' | 'request_count' | 'physical_used' | 'electric_used';

const CHART_METRICS: { key: ChartMetric; label: string; type?: VoucherType }[] = [
    { key: 'total_nominal', label: 'Total nominal' },
    { key: 'request_count', label: 'Jumlah request' },
    { key: 'physical_used', label: 'Fisik terpakai', type: 'physical' },
    { key: 'electric_used', label: 'Elektrik terpakai', type: 'electric' },
];

const TREND_METRICS: { key: TrendMetric; label: string }[] = [
    { key: 'count', label: 'Jumlah request' },
    { key: 'nominal', label: 'Total nominal' },
];

const selectClass = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary';

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div className="bg-white rounded-xl shadow-custom p-4">
            <p className="text-xs md:text-sm text-gray-500">{label}</p>
            <p className="text-xl md:text-2xl font-semibold text-gray-900 mt-1 break-words">{value}</p>
            {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
    );
}

function MetricToggle<K extends string>({
    options,
    value,
    onChange,
    label,
}: {
    options: { key: K; label: string }[];
    value: K;
    onChange: (key: K) => void;
    label: string;
}) {
    return (
        <div className="inline-flex rounded-lg bg-gray-100 p-0.5" role="group" aria-label={label}>
            {options.map((o) => (
                <button
                    key={o.key}
                    type="button"
                    onClick={() => onChange(o.key)}
                    aria-pressed={value === o.key}
                    className={`px-3 py-1 text-xs md:text-sm rounded-md font-semibold ${
                        value === o.key ? 'bg-white text-primary shadow-sm' : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

export default function VoucherReport({
    periods = [],
    period,
    allPeriods,
    departments = [],
    filters,
    perPageOptions = [10, 20, 50, 100],
    summary = [],
    totals,
    analytics = {},
    trend,
    cards,
    details,
}: ReportProps) {
    const { auth } = usePage<ReportProps>().props;
    const isAdmin = auth.user.role === 'admin';
    const rows = details?.data ?? [];
    const hasScope = allPeriods || !!period;
    const rangeActive = !!(filters.date_from || filters.date_to);
    const showPhysical = filters.type !== 'electric';
    const showElectric = filters.type !== 'physical';

    const [chartMetric, setChartMetric] = useState<ChartMetric>('total_nominal');
    const [trendMetric, setTrendMetric] = useState<TrendMetric>('count');
    const [cardTab, setCardTab] = useState('');
    const [showCardConfig, setShowCardConfig] = useState(false);
    const [cardSelection, setCardSelection] = useState<string[]>(cards.enabled);
    const [savingCards, setSavingCards] = useState(false);

    const applyFilters = (overrides: Partial<Filters> = {}) => {
        // Ganti filter selalu kembali ke halaman 1 rincian.
        router.get('/admin/voucher-report', { ...filters, ...overrides }, { preserveState: true, preserveScroll: true, replace: true });
    };

    // '1' = laporan lengkap (Ringkasan + Rincian), 'details' = rincian request saja.
    const exportHref = (mode: '1' | 'details') => `/admin/voucher-report?${new URLSearchParams({ ...filters, export: mode }).toString()}`;
    const hasDetails = (details?.total ?? 0) > 0;

    // ---- Kartu ----------------------------------------------------------
    const cardValue = (card: CardDef): { value: string; hint?: string } => {
        const fromTotals = (totals as unknown as Record<string, number>)[card.key];

        switch (card.key) {
            case 'physical_usage_rate':
            case 'electric_usage_rate':
            case 'completion_rate': {
                const rate = analytics[card.key];
                return { value: rate === null || rate === undefined ? '–' : `${rate.toLocaleString('id-ID')}%` };
            }
            case 'avg_nominal':
                return { value: analytics.avg_nominal ? formatRupiah(analytics.avg_nominal) : '–' };
            case 'top_department': {
                const top = analytics.top_department;
                return top ? { value: top.code, hint: `${top.request_count} request aktif · ${top.name}` } : { value: '–' };
            }
            case 'physical_remaining':
            case 'electric_remaining':
                return {
                    value: card.format === 'rupiah' ? formatRupiah(fromTotals ?? 0) : (fromTotals ?? 0).toLocaleString('id-ID'),
                    hint: rangeActive ? 'Sisa seluruh periode (tidak terpengaruh filter tanggal)' : undefined,
                };
            default:
                return { value: card.format === 'rupiah' ? formatRupiah(fromTotals ?? 0) : (fromTotals ?? 0).toLocaleString('id-ID') };
        }
    };

    const isCardRelevant = (key: string) => (showPhysical || !key.startsWith('physical_')) && (showElectric || !key.startsWith('electric_'));
    const visibleCards = cards.catalog.filter((c) => cards.enabled.includes(c.key) && isCardRelevant(c.key));
    const cardGroups = [...new Set(cards.catalog.map((c) => c.group))];
    // Tab hanya untuk grup yang punya kartu tampil; kalau tab terpilih hilang (filter / Atur Kartu), pakai tab pertama.
    const cardTabs = cardGroups.filter((group) => visibleCards.some((c) => c.group === group));
    const activeCardTab = cardTabs.includes(cardTab) ? cardTab : cardTabs[0];

    const onCardTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const current = cardTabs.indexOf(activeCardTab);
        const next = {
            ArrowLeft: (current - 1 + cardTabs.length) % cardTabs.length,
            ArrowRight: (current + 1) % cardTabs.length,
            Home: 0,
            End: cardTabs.length - 1,
        }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        setCardTab(cardTabs[next]);
        e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    };

    const openCardConfig = () => {
        setCardSelection(cards.enabled);
        setShowCardConfig(true);
    };

    const saveCards = () => {
        setSavingCards(true);
        router.put(
            '/admin/voucher-report/cards',
            { cards: cardSelection },
            {
                preserveScroll: true,
                onSuccess: () => setShowCardConfig(false),
                onFinish: () => setSavingCards(false),
            },
        );
    };

    const toggleCard = (key: string) =>
        setCardSelection((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

    // ---- Grafik ---------------------------------------------------------
    const metrics = CHART_METRICS.filter((m) => !m.type || (m.type === 'physical' ? showPhysical : showElectric));
    const metric = metrics.find((m) => m.key === chartMetric) ?? metrics[0];

    const chartData: BarDatum[] = summary.map((s) => {
        const value = s[metric.key];
        const isMoney = metric.key === 'total_nominal' || metric.key === 'electric_used';
        const detailsLines: string[] = [];

        if (metric.key === 'physical_used') detailsLines.push(`Kuota ${s.physical_quota} · sisa ${s.physical_remaining} lembar`);
        if (metric.key === 'electric_used') detailsLines.push(`Budget ${formatRupiah(s.electric_budget)} · sisa ${formatRupiah(s.electric_remaining)}`);
        if (metric.key === 'request_count') detailsLines.push(`Pending ${s.pending} · On Progress ${s.on_progress} · Done ${s.done}`);
        if (metric.key === 'total_nominal') detailsLines.push(`${s.done} request Done`);

        return {
            key: s.department_id,
            label: s.code,
            title: s.name,
            value,
            display: isMoney ? formatRupiahCompact(value) : `${value.toLocaleString('id-ID')}${metric.key === 'physical_used' ? ' lembar' : ''}`,
            details: detailsLines,
        };
    });

    return (
        <ManagerLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-primary">Laporan Voucher</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        {isAdmin ? 'Penggunaan dan sisa voucher Fisik & Elektrik semua departemen.' : `Departemen: ${departments.map((d) => d.code).join(', ')}.`}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={openCardConfig}
                            className="inline-flex items-center gap-2 px-4 py-2 border border-primary text-primary rounded-lg font-semibold hover:bg-blue-50 flex-1 sm:flex-none justify-center"
                        >
                            <FaCog /> Atur Kartu
                        </button>
                    )}
                    <a
                        href={hasScope ? exportHref('1') : undefined}
                        aria-disabled={!hasScope}
                        className={`inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark flex-1 sm:flex-none justify-center ${
                            hasScope ? '' : 'opacity-50 pointer-events-none'
                        }`}
                    >
                        <FaFileExcel /> Export Excel
                    </a>
                </div>
            </div>

            {/* Filter: satu baris di atas semua angka */}
            <div className="bg-white rounded-xl shadow-custom p-3 md:p-4 mb-4 md:mb-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Periode</label>
                    <select value={filters.period_id} onChange={(e) => applyFilters({ period_id: e.target.value })} className={selectClass}>
                        {periods.length === 0 && <option value="">Belum ada periode</option>}
                        {periods.length > 0 && <option value="all">Semua periode</option>}
                        {periods.map((p) => (
                            <option key={p.id} value={String(p.id)}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Tanggal dari</label>
                    <input
                        type="date"
                        value={filters.date_from}
                        max={filters.date_to || undefined}
                        onChange={(e) => applyFilters({ date_from: e.target.value })}
                        className={selectClass}
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Tanggal sampai</label>
                    <input
                        type="date"
                        value={filters.date_to}
                        min={filters.date_from || undefined}
                        onChange={(e) => applyFilters({ date_to: e.target.value })}
                        className={selectClass}
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Departemen</label>
                    <select value={filters.department_id} onChange={(e) => applyFilters({ department_id: e.target.value })} className={selectClass}>
                        <option value="all">Semua departemen</option>
                        {departments.map((d) => (
                            <option key={d.id} value={String(d.id)}>
                                {d.code} – {d.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Jenis</label>
                    <select value={filters.type} onChange={(e) => applyFilters({ type: e.target.value as Filters['type'] })} className={selectClass}>
                        <option value="all">Semua jenis</option>
                        {VOUCHER_TYPES.map((t) => (
                            <option key={t} value={t}>
                                {VOUCHER_TYPE_LABELS[t]}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Status (rincian)</label>
                    <select value={filters.status} onChange={(e) => applyFilters({ status: e.target.value as Filters['status'] })} className={selectClass}>
                        <option value="all">Semua status</option>
                        {VOUCHER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {VOUCHER_STATUS_LABELS[s]}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {!hasScope ? (
                <div className="bg-white rounded-xl shadow-custom p-10 text-center text-gray-500">Belum ada periode voucher.</div>
            ) : (
                <>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600 mb-3">
                        <span>
                            {allPeriods ? (
                                <span className="font-semibold text-gray-800">Semua periode</span>
                            ) : (
                                period && (
                                    <>
                                        Periode <span className="font-semibold text-gray-800">{period.name}</span> · {formatPeriodRange(period.start_date, period.end_date)}
                                    </>
                                )
                            )}
                        </span>
                        {rangeActive && (
                            <span className="inline-flex items-center gap-2">
                                · Tanggal voucher {filters.date_from ? formatDateOnly(filters.date_from) : '…'} – {filters.date_to ? formatDateOnly(filters.date_to) : '…'}
                                <button type="button" onClick={() => applyFilters({ date_from: '', date_to: '' })} className="text-primary font-semibold hover:underline">
                                    Hapus rentang
                                </button>
                            </span>
                        )}
                    </div>

                    {/* Kartu ringkasan: satu tab per grup, kartunya dipilih Admin lewat "Atur Kartu" */}
                    {visibleCards.length > 0 ? (
                        <div className="mb-4 md:mb-6">
                            <div
                                role="tablist"
                                aria-label="Grup kartu ringkasan"
                                onKeyDown={onCardTabKeyDown}
                                className="flex flex-wrap gap-2 mb-3"
                            >
                                {cardTabs.map((group) => {
                                    const selected = group === activeCardTab;

                                    return (
                                        <button
                                            key={group}
                                            type="button"
                                            role="tab"
                                            id={`card-tab-${group}`}
                                            aria-selected={selected}
                                            aria-controls="card-tabpanel"
                                            tabIndex={selected ? 0 : -1}
                                            onClick={() => setCardTab(group)}
                                            className={`px-3 sm:px-4 py-2 text-sm rounded-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary ${
                                                selected ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                            }`}
                                        >
                                            {group}
                                        </button>
                                    );
                                })}
                            </div>
                            <div
                                role="tabpanel"
                                id="card-tabpanel"
                                aria-labelledby={`card-tab-${activeCardTab}`}
                                className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3"
                            >
                                {visibleCards
                                    .filter((c) => c.group === activeCardTab)
                                    .map((card) => {
                                        const { value, hint } = cardValue(card);
                                        return <StatCard key={card.key} label={card.label} value={value} hint={hint ?? card.description} />;
                                    })}
                            </div>
                        </div>
                    ) : (
                        <p className="mb-4 md:mb-6 text-sm text-gray-500">
                            Tidak ada kartu ringkasan yang ditampilkan.{isAdmin && ' Pilih kartu lewat tombol Atur Kartu.'}
                        </p>
                    )}

                    {/* Grafik garis: tren per tanggal voucher */}
                    <div className="bg-white rounded-xl shadow-custom mb-4 md:mb-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900">
                                    Tren {trendMetric === 'count' ? 'jumlah request' : 'total nominal'}
                                    {filters.type !== 'all' && ` · ${VOUCHER_TYPE_LABELS[filters.type]}`}
                                </h3>
                                <p className="text-xs text-gray-500">
                                    Per {trend.granularity === 'month' ? 'bulan' : 'tanggal'} voucher,{' '}
                                    {trendMetric === 'count' ? 'tidak termasuk request yang di-Cancel' : 'hanya request Done'}
                                </p>
                            </div>
                            <MetricToggle options={TREND_METRICS} value={trendMetric} onChange={setTrendMetric} label="Pilih angka grafik tren" />
                        </div>
                        <div className="px-4 md:px-5 py-4">
                            <VoucherTrendChart
                                trend={trend}
                                metric={trendMetric}
                                types={VOUCHER_TYPES.filter((t) => filters.type === 'all' || filters.type === t)}
                                emptyText="Belum ada data untuk grafik ini."
                            />
                        </div>
                    </div>

                    {/* Grafik bar per departemen */}
                    <div className="bg-white rounded-xl shadow-custom mb-4 md:mb-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900">Grafik per departemen · {metric.label.toLowerCase()}</h3>
                            <MetricToggle options={metrics} value={metric.key} onChange={setChartMetric} label="Pilih angka grafik" />
                        </div>
                        <div className="px-4 md:px-5 py-4">
                            <DepartmentBarChart data={chartData} emptyText="Belum ada data untuk grafik ini." />
                        </div>
                    </div>

                    {/* Ringkasan per departemen (juga tampilan tabel dari grafik) */}
                    <div className="bg-white rounded-xl shadow-custom overflow-hidden mb-4 md:mb-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900">Ringkasan per departemen</h3>
                            {showPhysical && <VoucherUsageLegend />}
                        </div>
                        {summary.length === 0 ? (
                            <p className="p-6 text-center text-gray-500 text-sm">Tidak ada jatah voucher untuk filter ini.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm min-w-[880px]">
                                    <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                            <th className="px-3 py-2 text-left font-semibold w-10" rowSpan={2}>
                                                No
                                            </th>
                                            <th className="px-3 py-2 text-left font-semibold" rowSpan={2}>
                                                Departemen
                                            </th>
                                            {showPhysical && (
                                                <th className="px-3 pt-2 text-center font-semibold border-l border-gray-200" colSpan={4}>
                                                    Fisik (lembar)
                                                </th>
                                            )}
                                            {showElectric && (
                                                <th className="px-3 pt-2 text-center font-semibold border-l border-gray-200" colSpan={3}>
                                                    Elektrik (Rupiah)
                                                </th>
                                            )}
                                            <th className="px-3 py-2 text-right font-semibold border-l border-gray-200 whitespace-nowrap" rowSpan={2}>
                                                Jumlah Request
                                            </th>
                                            <th className="px-3 py-2 text-right font-semibold whitespace-nowrap" rowSpan={2}>
                                                Total Nominal
                                            </th>
                                        </tr>
                                        <tr className="text-xs">
                                            {showPhysical && (
                                                <>
                                                    <th className="px-3 pb-2 text-left font-semibold border-l border-gray-200 w-32">Pemakaian</th>
                                                    <th className="px-3 pb-2 text-right font-semibold">Kuota</th>
                                                    <th className="px-3 pb-2 text-right font-semibold">Terpakai</th>
                                                    <th className="px-3 pb-2 text-right font-semibold">Sisa</th>
                                                </>
                                            )}
                                            {showElectric && (
                                                <>
                                                    <th className="px-3 pb-2 text-right font-semibold border-l border-gray-200">Budget</th>
                                                    <th className="px-3 pb-2 text-right font-semibold">Terpakai</th>
                                                    <th className="px-3 pb-2 text-right font-semibold">Sisa</th>
                                                </>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {summary.map((s, i) => (
                                            <tr key={s.department_id} className="border-t border-gray-100">
                                                <td className="px-3 py-2.5 text-gray-500 tabular-nums">{i + 1}</td>
                                                <td className="px-3 py-2.5">
                                                    <div className="font-semibold">{s.code}</div>
                                                    <div className="text-xs text-gray-500 max-w-[13rem] truncate" title={s.name}>
                                                        {s.name}
                                                    </div>
                                                </td>
                                                {showPhysical && (
                                                    <>
                                                        <td className="px-3 py-2.5 border-l border-gray-100">
                                                            <VoucherUsageBar
                                                                quota={s.physical_quota}
                                                                done={s.physical_done}
                                                                on_progress={s.physical_on_progress}
                                                                pending={s.physical_pending}
                                                                remaining={s.physical_remaining}
                                                                name={s.code}
                                                            />
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right tabular-nums">{s.physical_quota}</td>
                                                        <td className="px-3 py-2.5 text-right tabular-nums">{s.physical_used}</td>
                                                        <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{s.physical_remaining}</td>
                                                    </>
                                                )}
                                                {showElectric && (
                                                    <>
                                                        <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap border-l border-gray-100">
                                                            {formatRupiah(s.electric_budget)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap" title={`${s.electric_count} request`}>
                                                            {formatRupiah(s.electric_used)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap font-semibold">{formatRupiah(s.electric_remaining)}</td>
                                                    </>
                                                )}
                                                <td className="px-3 py-2.5 text-right tabular-nums border-l border-gray-100" title={`Cancel: ${s.cancelled}`}>
                                                    {s.request_count}
                                                </td>
                                                <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap font-semibold">{formatRupiah(s.total_nominal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-gray-50 font-semibold">
                                        <tr className="border-t border-gray-200">
                                            <td className="px-3 py-2.5" colSpan={2}>
                                                Total
                                            </td>
                                            {showPhysical && (
                                                <>
                                                    <td className="px-3 py-2.5 border-l border-gray-100" />
                                                    <td className="px-3 py-2.5 text-right tabular-nums">{totals.physical_quota}</td>
                                                    <td className="px-3 py-2.5 text-right tabular-nums">{totals.physical_used}</td>
                                                    <td className="px-3 py-2.5 text-right tabular-nums">{totals.physical_remaining}</td>
                                                </>
                                            )}
                                            {showElectric && (
                                                <>
                                                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap border-l border-gray-100">
                                                        {formatRupiah(totals.electric_budget)}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.electric_used)}</td>
                                                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.electric_remaining)}</td>
                                                </>
                                            )}
                                            <td className="px-3 py-2.5 text-right tabular-nums border-l border-gray-100">{totals.request_count}</td>
                                            <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.total_nominal)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        )}
                        {rangeActive && (
                            <p className="px-4 md:px-5 py-2 text-xs text-gray-500 border-t border-gray-100">
                                Terpakai, jumlah request, dan nominal mengikuti rentang tanggal. Kuota, budget, dan sisa dihitung dari seluruh periode.
                            </p>
                        )}
                    </div>

                    {/* Rincian request */}
                    <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900">
                                Rincian request <span className="font-normal text-gray-500">({details?.total ?? 0})</span>
                            </h3>
                            <div className="flex flex-wrap items-center gap-3">
                                <label className="flex items-center gap-2 text-sm text-gray-600">
                                    Per halaman
                                    <select
                                        value={filters.per_page}
                                        onChange={(e) => applyFilters({ per_page: e.target.value })}
                                        className="px-2 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        {perPageOptions.map((n) => (
                                            <option key={n} value={String(n)}>
                                                {n}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <a
                                    href={hasDetails ? exportHref('details') : undefined}
                                    aria-disabled={!hasDetails}
                                    title="Unduh semua rincian request sesuai filter (semua halaman)"
                                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-primary text-primary rounded-lg font-semibold hover:bg-blue-50 ${
                                        hasDetails ? '' : 'opacity-50 pointer-events-none'
                                    }`}
                                >
                                    <FaFileExcel /> Export Rincian
                                </a>
                            </div>
                        </div>
                        {rows.length === 0 ? (
                            <p className="p-6 text-center text-gray-500 text-sm">Belum ada request voucher.</p>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm min-w-[1080px]">
                                        <thead className="bg-gray-50 text-gray-600">
                                            <tr>
                                                <th className="px-3 py-2 text-left font-semibold w-10">No</th>
                                                <th className="px-3 py-2 text-left font-semibold">Pemohon</th>
                                                <th className="px-3 py-2 text-left font-semibold">Dept</th>
                                                <th className="px-3 py-2 text-left font-semibold">Jenis</th>
                                                <th className="px-3 py-2 text-left font-semibold whitespace-nowrap">Nomor Seri / Request</th>
                                                <th className="px-3 py-2 text-left font-semibold">Tanggal & Rute</th>
                                                <th className="px-3 py-2 text-left font-semibold">Status</th>
                                                <th className="px-3 py-2 text-right font-semibold whitespace-nowrap">Nominal</th>
                                                <th className="px-3 py-2 text-left font-semibold whitespace-nowrap">No. Lambung</th>
                                                <th className="px-3 py-2 text-left font-semibold">Driver</th>
                                                <th className="px-3 py-2 text-left font-semibold">Foto</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rows.map((r, i) =>
                                                // Satu baris per lembar; kolom milik request digabung (rowSpan).
                                                r.sheets.map((s, n) => (
                                                    <tr key={`${r.id}-${n}`} className="border-t border-gray-100 align-top">
                                                        {n === 0 && (
                                                            <>
                                                                <td rowSpan={r.sheets.length} className="px-3 py-2.5 text-gray-500 tabular-nums">
                                                                    {(details.from ?? 1) + i}
                                                                </td>
                                                                <td rowSpan={r.sheets.length} className="px-3 py-2.5">
                                                                    <div className="font-medium text-gray-900">{r.user.name}</div>
                                                                    {r.user.personal_number && <div className="text-xs text-gray-500">{r.user.personal_number}</div>}
                                                                </td>
                                                                <td rowSpan={r.sheets.length} className="px-3 py-2.5 font-semibold">
                                                                    {r.department.code}
                                                                </td>
                                                                <td rowSpan={r.sheets.length} className="px-3 py-2.5">
                                                                    <VoucherTypeBadge type={r.type} />
                                                                    {r.type === 'physical' && (
                                                                        <div className="text-xs text-gray-500 mt-1 whitespace-nowrap">{r.quantity} lembar</div>
                                                                    )}
                                                                    {r.cancelled_sheets.length > 0 && (
                                                                        <div className="text-xs text-gray-500 max-w-[12rem] break-words">
                                                                            Dibatalkan: {r.cancelled_sheets.map((s) => s.number).join(', ')}
                                                                        </div>
                                                                    )}
                                                                    {r.type === 'electric' && r.amount !== null && (
                                                                        <div className="text-xs text-gray-500 mt-1 whitespace-nowrap">{formatRupiah(r.amount)}</div>
                                                                    )}
                                                                </td>
                                                            </>
                                                        )}
                                                        <td className="px-3 py-2.5 min-w-[9rem] max-w-[16rem] break-words">{s.number ?? '-'}</td>
                                                        <td className="px-3 py-2.5">
                                                            <div className="whitespace-nowrap">{formatDateOnly(s.usage_date)}</div>
                                                            <div className="text-xs text-gray-500">
                                                                {s.location_from} → {s.location_to}
                                                            </div>
                                                        </td>
                                                        {n === 0 && (
                                                            <td rowSpan={r.sheets.length} className="px-3 py-2.5">
                                                                <VoucherStatusBadge status={r.status} />
                                                                {r.status === 'cancelled' && r.cancel_reason && (
                                                                    <div className="text-xs text-gray-500 mt-1 max-w-[12rem]">{r.cancel_reason}</div>
                                                                )}
                                                            </td>
                                                        )}
                                                        <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                                                            {s.nominal === null && r.nominal !== null && n === 0 ? (
                                                                // Request lama: hanya nominal total yang tercatat.
                                                                <>
                                                                    {formatRupiah(r.nominal)}
                                                                    <div className="text-xs text-gray-500">total {r.quantity} lembar</div>
                                                                </>
                                                            ) : (
                                                                formatRupiah(s.nominal)
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2.5">{s.hull_number ?? '-'}</td>
                                                        <td className="px-3 py-2.5">{s.driver_name ?? '-'}</td>
                                                        <td className="px-3 py-2.5">
                                                            {s.photo_url ? (
                                                                <a
                                                                    href={s.photo_url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                                                                >
                                                                    Lihat <FaExternalLinkAlt className="text-xs" />
                                                                </a>
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </td>
                                                    </tr>
                                                )),
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <Pagination paginator={details} />
                            </>
                        )}
                    </div>
                </>
            )}

            {isAdmin && (
                <Modal show={showCardConfig} onClose={() => setShowCardConfig(false)} title="Atur kartu Laporan Voucher" maxWidth="xl">
                    <p className="text-sm text-gray-600 mb-3">
                        Pilih kartu ringkasan yang tampil di atas laporan. Berlaku untuk semua Admin dan Sub Admin yang membuka laporan.
                    </p>
                    <div className="flex gap-3 mb-3 text-sm">
                        <button type="button" onClick={() => setCardSelection(cards.catalog.map((c) => c.key))} className="text-primary font-semibold hover:underline">
                            Pilih semua
                        </button>
                        <button type="button" onClick={() => setCardSelection([])} className="text-primary font-semibold hover:underline">
                            Kosongkan
                        </button>
                    </div>
                    <div className="space-y-4">
                        {cardGroups.map((group) => (
                            <fieldset key={group}>
                                <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">{group}</legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                                    {cards.catalog
                                        .filter((c) => c.group === group)
                                        .map((c) => (
                                            <label key={c.key} className="flex items-start gap-2 py-1 text-sm cursor-pointer">
                                                <input type="checkbox" checked={cardSelection.includes(c.key)} onChange={() => toggleCard(c.key)} className="mt-0.5" />
                                                <span>
                                                    <span className="font-semibold text-gray-800">{c.label}</span>
                                                    <span className="block text-xs text-gray-500">{c.description}</span>
                                                </span>
                                            </label>
                                        ))}
                                </div>
                            </fieldset>
                        ))}
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => setShowCardConfig(false)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={saveCards}
                            disabled={savingCards}
                            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark disabled:opacity-60"
                        >
                            Simpan
                        </button>
                    </div>
                </Modal>
            )}
        </ManagerLayout>
    );
}
