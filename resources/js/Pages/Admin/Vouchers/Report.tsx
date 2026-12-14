import ManagerLayout from '@/Layouts/ManagerLayout';
import Pagination from '@/Components/Pagination';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import { VoucherUsageBar, VoucherUsageLegend } from '@/Components/Voucher/VoucherUsageBar';
import { PageProps, Paginated, VoucherPeriodSummary, VoucherQuotaUsage, VoucherRequestRow, VoucherStatus } from '@/types';
import { formatDateOnly, formatDateRange, formatRupiah, VOUCHER_STATUS_LABELS, VOUCHER_STATUSES } from '@/utils/voucher';
import { router, usePage } from '@inertiajs/react';
import { FaDownload, FaExternalLinkAlt } from 'react-icons/fa';

interface Filters {
    period_id: string;
    department_id: string;
    status: 'all' | VoucherStatus;
}

interface Totals {
    quota: number;
    pending: number;
    on_progress: number;
    done: number;
    used: number;
    remaining: number;
}

interface ReportProps extends PageProps {
    periods: { id: number; name: string }[];
    period: VoucherPeriodSummary | null;
    departments: { id: number; code: string; name: string }[];
    filters: Filters;
    summary: VoucherQuotaUsage[];
    totals: Totals;
    details: Paginated<VoucherRequestRow>;
}

function StatTile({ label, value, hint, accent }: { label: string; value: number; hint?: string; accent: string }) {
    return (
        <div className={`bg-white rounded-xl shadow-custom p-4 md:p-5 border-t-4 ${accent}`}>
            <p className="text-xs md:text-sm text-gray-500">{label}</p>
            <p className="text-2xl md:text-3xl font-semibold text-gray-900 tabular-nums mt-1">{value.toLocaleString('id-ID')}</p>
            {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
    );
}

export default function VoucherReport({ periods = [], period, departments = [], filters, summary = [], totals, details }: ReportProps) {
    const { auth } = usePage<ReportProps>().props;
    const isAdmin = auth.user.role === 'admin';
    const rows = details?.data ?? [];

    const applyFilters = (overrides: Partial<Filters> = {}) => {
        router.get('/admin/voucher-report', { ...filters, ...overrides }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleExport = () => {
        const params = new URLSearchParams({ ...filters, export: '1' });
        window.location.href = `/admin/voucher-report?${params.toString()}`;
    };

    const usedPct = totals.quota > 0 ? Math.round((totals.used / totals.quota) * 100) : 0;

    return (
        <ManagerLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-primary">Laporan Voucher</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        {isAdmin ? 'Penggunaan dan sisa voucher semua departemen.' : `Departemen: ${departments.map((d) => d.code).join(', ')}.`}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleExport}
                    disabled={!period}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark disabled:opacity-50 w-full sm:w-auto justify-center"
                >
                    <FaDownload /> Export CSV
                </button>
            </div>

            {/* Filter: satu baris di atas semua angka */}
            <div className="bg-white rounded-xl shadow-custom p-3 md:p-4 mb-4 md:mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Periode</label>
                    <select
                        value={filters.period_id}
                        onChange={(e) => applyFilters({ period_id: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                        {periods.length === 0 && <option value="">Belum ada periode</option>}
                        {periods.map((p) => (
                            <option key={p.id} value={String(p.id)}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Departemen</label>
                    <select
                        value={filters.department_id}
                        onChange={(e) => applyFilters({ department_id: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                        <option value="all">Semua departemen</option>
                        {departments.map((d) => (
                            <option key={d.id} value={String(d.id)}>
                                {d.code} – {d.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Status (rincian)</label>
                    <select
                        value={filters.status}
                        onChange={(e) => applyFilters({ status: e.target.value as Filters['status'] })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                        <option value="all">Semua status</option>
                        {VOUCHER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {VOUCHER_STATUS_LABELS[s]}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {!period ? (
                <div className="bg-white rounded-xl shadow-custom p-10 text-center text-gray-500">Belum ada periode voucher.</div>
            ) : (
                <>
                    <p className="text-sm text-gray-600 mb-3">
                        Periode <span className="font-semibold text-gray-800">{period.name}</span> · {formatDateOnly(period.start_date)} –{' '}
                        {formatDateOnly(period.end_date)}
                    </p>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-4 md:mb-6">
                        <StatTile label="Total kuota" value={totals.quota} accent="border-gray-300" />
                        <StatTile label="Terpakai" value={totals.used} hint={`${usedPct}% dari kuota · Pending + On Progress + Done`} accent="border-primary" />
                        <StatTile label="Sisa" value={totals.remaining} accent="border-gray-300" />
                        <StatTile label="Done" value={totals.done} hint={`${totals.pending} pending · ${totals.on_progress} on progress`} accent="border-secondary" />
                    </div>

                    {/* Ringkasan per departemen */}
                    <div className="bg-white rounded-xl shadow-custom overflow-hidden mb-4 md:mb-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900">Penggunaan per departemen</h3>
                            <VoucherUsageLegend />
                        </div>
                        {summary.length === 0 ? (
                            <p className="p-6 text-center text-gray-500 text-sm">Tidak ada kuota untuk filter ini.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm min-w-[720px]">
                                    <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                            <th className="px-4 py-2 text-left font-semibold">Departemen</th>
                                            <th className="px-4 py-2 text-left font-semibold w-1/4">Pemakaian</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Kuota</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Pending</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">On Progress</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Done</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Terpakai</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Sisa</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {summary.map((s) => (
                                            <tr key={s.department_id} className="border-t border-gray-100">
                                                <td className="px-4 py-2.5">
                                                    <span className="font-semibold">{s.code}</span>
                                                    <span className="text-gray-500 hidden md:inline"> · {s.name}</span>
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <VoucherUsageBar {...s} name={s.code} />
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{s.quota}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{s.pending}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{s.on_progress}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{s.done}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{s.used}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{s.remaining}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    {summary.length > 1 && (
                                        <tfoot className="bg-gray-50 font-semibold">
                                            <tr className="border-t border-gray-200">
                                                <td className="px-4 py-2.5" colSpan={2}>
                                                    Total
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{totals.quota}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{totals.pending}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{totals.on_progress}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{totals.done}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{totals.used}</td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">{totals.remaining}</td>
                                            </tr>
                                        </tfoot>
                                    )}
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Rincian request */}
                    <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                        <div className="px-4 md:px-5 py-3 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900">Rincian request</h3>
                        </div>
                        {rows.length === 0 ? (
                            <p className="p-6 text-center text-gray-500 text-sm">Belum ada request voucher.</p>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm min-w-[900px]">
                                        <thead className="bg-gray-50 text-gray-600">
                                            <tr>
                                                <th className="px-4 py-2 text-left font-semibold">Pemohon</th>
                                                <th className="px-4 py-2 text-left font-semibold">Dept</th>
                                                <th className="px-4 py-2 text-left font-semibold">Tanggal & Rute</th>
                                                <th className="px-4 py-2 text-left font-semibold">Status</th>
                                                <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Nominal</th>
                                                <th className="px-4 py-2 text-left font-semibold">No. Lambung</th>
                                                <th className="px-4 py-2 text-left font-semibold">Driver</th>
                                                <th className="px-4 py-2 text-left font-semibold">Foto</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rows.map((r) => (
                                                <tr key={r.id} className="border-t border-gray-100 align-top">
                                                    <td className="px-4 py-2.5">
                                                        <div className="font-medium text-gray-900">{r.user.name}</div>
                                                        {r.user.personal_number && <div className="text-xs text-gray-500">{r.user.personal_number}</div>}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-semibold">{r.department.code}</td>
                                                    <td className="px-4 py-2.5">
                                                        <div>{formatDateRange(r.date_from, r.date_to)}</div>
                                                        <div className="text-xs text-gray-500">
                                                            {r.location_from} → {r.location_to}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <VoucherStatusBadge status={r.status} />
                                                        {r.status === 'cancelled' && r.cancel_reason && (
                                                            <div className="text-xs text-gray-500 mt-1 max-w-[12rem]">{r.cancel_reason}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(r.nominal)}</td>
                                                    <td className="px-4 py-2.5">{r.hull_number ?? '-'}</td>
                                                    <td className="px-4 py-2.5">{r.driver_name ?? '-'}</td>
                                                    <td className="px-4 py-2.5">
                                                        {r.photo_url ? (
                                                            <a
                                                                href={r.photo_url}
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
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <Pagination paginator={details} />
                            </>
                        )}
                    </div>
                </>
            )}
        </ManagerLayout>
    );
}
