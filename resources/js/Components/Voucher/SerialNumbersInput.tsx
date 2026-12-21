import { normalizeSerial, parseSerials, SerialRow, serialRow, serialSequence, serialValues } from '@/utils/voucher';
import { ClipboardEvent, KeyboardEvent, memo, useCallback, useEffect, useId, useRef, useState } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';

/**
 * Tabel nomor seri voucher Fisik: satu baris = satu lembar. Baris bisa ditambah
 * satu per satu, berurutan (nomor awal + jumlah), atau ditempel dari Excel.
 */
export default function SerialNumbersInput({
    rows,
    example,
    onChange,
}: {
    rows: SerialRow[];
    /** Contoh nomor untuk placeholder, misalnya SED-001. */
    example: string;
    onChange: (rows: SerialRow[]) => void;
}) {
    const id = useId();
    const [start, setStart] = useState('');
    const [count, setCount] = useState('');
    const [hint, setHint] = useState('');
    const scrollerRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLTableSectionElement>(null);
    const focusKey = useRef<number | null>(null);
    const scrollKey = useRef<number | null>(null);

    const inputOf = (key: number) => bodyRef.current?.querySelector<HTMLInputElement>(`input[data-key="${key}"]`);

    // Setelah baris baru muncul: kursor pindah ke sana (satu baris), atau tabel digulir ke sana (banyak baris).
    useEffect(() => {
        if (focusKey.current !== null) inputOf(focusKey.current)?.focus();
        if (scrollKey.current !== null) {
            const scroller = scrollerRef.current;
            const row = inputOf(scrollKey.current)?.closest('tr');
            const head = scroller?.querySelector('thead');
            if (scroller && row && head) {
                scroller.scrollTop += row.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
            }
        }
        focusKey.current = null;
        scrollKey.current = null;
    }, [rows]);

    const seen = new Set<string>();
    const duplicates = new Set<string>();
    serialValues(rows).forEach((n) => (seen.has(n) ? duplicates.add(n) : seen.add(n)));
    const unusedCount = rows.filter((r) => !r.used).length;

    const addRow = () => {
        const row = serialRow();
        focusKey.current = row.key;
        onChange([...rows, row]);
    };

    const addSequence = () => {
        const numbers = serialSequence(start, Number(count));
        if (numbers.length === 0) {
            setHint(`Nomor awal harus diakhiri angka (contoh ${example}) dan jumlahnya 1 sampai 1000.`);
            return;
        }
        setHint('');
        setStart('');
        setCount('');
        const added = numbers.map((n) => serialRow(n));
        scrollKey.current = added[0].key;
        // Baris yang masih kosong dibuang supaya tidak terselip di tengah.
        onChange([...rows.filter((r) => r.value.trim()), ...added]);
    };

    /** Enter di isian berurutan / tabel tidak boleh menyimpan seluruh form. */
    const onEnter = (action: () => void) => (e: KeyboardEvent) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        action();
    };

    const focusNext = (key: number) => {
        const next = rows.slice(rows.findIndex((r) => r.key === key) + 1).find((r) => !r.used);
        if (next) {
            inputOf(next.key)?.focus();
        } else {
            addRow();
        }
    };

    /** Nomor hasil tempel dari Excel: tiap nomor menjadi satu baris setelah baris ini. */
    const insertAfter = (key: number, numbers: string[]) =>
        onChange(rows.flatMap((r) => (r.key === key ? [...(r.value.trim() ? [r] : []), ...numbers.map((n) => serialRow(n))] : [r])));

    const handle = (key: number, action: RowAction) => {
        if (action.type === 'change') onChange(rows.map((r) => (r.key === key ? { ...r, value: action.value } : r)));
        if (action.type === 'remove') onChange(rows.filter((r) => r.key !== key));
        if (action.type === 'paste') insertAfter(key, action.numbers);
        if (action.type === 'next') focusNext(key);
    };

    // Fungsi yang sama di tiap render, supaya saat mengetik hanya baris itu yang digambar ulang.
    const latestHandle = useRef(handle);
    useEffect(() => {
        latestHandle.current = handle;
    });
    const onAction = useCallback((key: number, action: RowAction) => latestHandle.current(key, action), []);

    return (
        <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
                <p className="text-sm font-semibold text-gray-700">Nomor seri voucher Fisik</p>
                <p className="text-xs text-gray-500 tabular-nums">{serialValues(rows).length} lembar</p>
            </div>

            <div className="mb-3">
                <p className="text-xs font-semibold text-gray-700 mb-1">Tambah banyak sekaligus</p>
                <div className="flex items-end gap-2">
                    <label htmlFor={`${id}-start`} className="flex-1 min-w-0 text-xs text-gray-600">
                        Nomor awal
                        <input
                            id={`${id}-start`}
                            type="text"
                            value={start}
                            onChange={(e) => setStart(e.target.value)}
                            onKeyDown={onEnter(addSequence)}
                            className="block w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-sm text-gray-900 uppercase placeholder:normal-case"
                            placeholder={example}
                        />
                    </label>
                    <label htmlFor={`${id}-count`} className="w-24 text-xs text-gray-600">
                        Jumlah lembar
                        <input
                            id={`${id}-count`}
                            type="number"
                            min={1}
                            max={1000}
                            value={count}
                            onChange={(e) => setCount(e.target.value)}
                            onKeyDown={onEnter(addSequence)}
                            className="block w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-lg text-sm text-gray-900"
                            placeholder="10"
                        />
                    </label>
                    <button
                        type="button"
                        onClick={addSequence}
                        className="px-3 py-1 text-sm border border-primary text-primary rounded-lg font-semibold hover:bg-blue-50 whitespace-nowrap"
                    >
                        Tambahkan
                    </button>
                </div>
                {hint ? (
                    <p className="text-red-500 text-xs mt-1">{hint}</p>
                ) : (
                    <p className="text-gray-500 text-xs mt-1">Nomor dibuat berurutan dari nomor awal.</p>
                )}
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div ref={scrollerRef} className="max-h-72 overflow-y-auto">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 z-10 bg-gray-50 text-gray-600 text-xs">
                            <tr>
                                <th className="w-12 px-3 py-2 text-right font-semibold">No</th>
                                <th className="px-2 py-2 text-left font-semibold">Nomor seri</th>
                                <th className="w-24 px-2 py-2 text-left font-semibold">Status</th>
                                <th className="w-12 px-2 py-2">
                                    <span className="sr-only">Hapus</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody ref={bodyRef}>
                            {rows.length === 0 && (
                                <tr className="border-t border-gray-100">
                                    <td colSpan={4} className="px-3 py-5 text-center text-gray-500">
                                        Belum ada nomor seri.
                                    </td>
                                </tr>
                            )}
                            {rows.map((r, i) => (
                                <SerialTableRow
                                    key={r.key}
                                    row={r}
                                    no={i + 1}
                                    example={example}
                                    duplicate={duplicates.has(normalizeSerial(r.value))}
                                    onAction={onAction}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 border-t border-gray-200 bg-gray-50">
                    <button
                        type="button"
                        onClick={addRow}
                        className="inline-flex items-center gap-1.5 px-2 py-1 text-sm text-primary font-semibold rounded hover:bg-blue-50"
                    >
                        <FaPlus className="text-xs" /> Tambah baris
                    </button>
                    {unusedCount > 1 && (
                        <button
                            type="button"
                            onClick={() => onChange(rows.filter((r) => r.used))}
                            className="px-2 py-1 text-xs text-danger rounded hover:bg-red-50"
                        >
                            Hapus semua yang belum dipakai
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

type RowAction = { type: 'change'; value: string } | { type: 'paste'; numbers: string[] } | { type: 'remove' } | { type: 'next' };

const SerialTableRow = memo(function SerialTableRow({
    row,
    no,
    example,
    duplicate,
    onAction,
}: {
    row: SerialRow;
    no: number;
    example: string;
    duplicate: boolean;
    onAction: (key: number, action: RowAction) => void;
}) {
    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        onAction(row.key, { type: 'next' });
    };

    const onPaste = (e: ClipboardEvent) => {
        const numbers = parseSerials(e.clipboardData.getData('text'));
        if (numbers.length < 2) return;
        e.preventDefault();
        onAction(row.key, { type: 'paste', numbers });
    };

    return (
        <tr className="border-t border-gray-100">
            <td className="px-3 py-1 text-right text-gray-500 tabular-nums">{no}</td>
            <td className="px-2 py-1">
                {row.used ? (
                    <span className="block px-2 py-1 font-semibold text-gray-800">{row.value}</span>
                ) : (
                    <input
                        type="text"
                        data-key={row.key}
                        value={row.value}
                        onChange={(e) => onAction(row.key, { type: 'change', value: e.target.value })}
                        onKeyDown={onKeyDown}
                        onPaste={onPaste}
                        maxLength={50}
                        spellCheck={false}
                        aria-label={`Nomor seri baris ${no}`}
                        placeholder={`Contoh: ${example}`}
                        className={`w-full px-2 py-1 border rounded-md uppercase placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-primary ${
                            duplicate ? 'border-red-500' : 'border-gray-300'
                        }`}
                    />
                )}
            </td>
            <td className="px-2 py-1 text-xs whitespace-nowrap">
                <SerialStatus used={row.used} empty={!row.value.trim()} duplicate={duplicate} />
            </td>
            <td className="px-2 py-1 text-center">
                <button
                    type="button"
                    onClick={() => onAction(row.key, { type: 'remove' })}
                    disabled={row.used}
                    title={row.used ? 'Sudah dipakai request, tidak bisa dihapus' : 'Hapus baris'}
                    aria-label={`Hapus baris ${no}`}
                    className="p-1.5 text-danger rounded hover:bg-red-50 disabled:text-gray-300 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                >
                    <FaTrash />
                </button>
            </td>
        </tr>
    );
});

function SerialStatus({ used, empty, duplicate }: { used: boolean; empty: boolean; duplicate: boolean }) {
    if (used) return <span className="px-2 py-0.5 rounded-full font-semibold bg-gray-200 text-gray-700">Dipakai</span>;
    if (empty) return <span className="text-gray-500">Belum diisi</span>;
    if (duplicate) return <span className="px-2 py-0.5 rounded-full font-semibold bg-red-100 text-danger">Dobel</span>;
    return <span className="px-2 py-0.5 rounded-full font-semibold bg-green-100 text-secondary">Tersedia</span>;
}
