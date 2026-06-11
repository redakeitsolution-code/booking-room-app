import AdminLayout from '@/Layouts/AdminLayout';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface ClassificationOption {
    id: number;
    name: string;
}

interface CreateProps extends PageProps {
    classifications: ClassificationOption[];
}

export default function AdminEventsCreate({ classifications = [] }: CreateProps) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        description: '',
        event_classification_id: '' as string | number,
        publish_start_at: '',
        publish_end_at: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/events', {
            transform: (d) => ({
                ...d,
                event_classification_id: d.event_classification_id || null,
                publish_start_at: d.publish_start_at || null,
                publish_end_at: d.publish_end_at || null,
            }),
        });
    };

    return (
        <AdminLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200 flex items-center justify-between">
                <h2 className="text-3xl font-bold text-primary">Buat Event</h2>
                <Link href="/admin/events" className="text-primary font-semibold hover:underline">
                    Kembali
                </Link>
            </div>

            <form onSubmit={submit} className="bg-white rounded-xl shadow-custom p-6 max-w-2xl space-y-4">
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Judul</label>
                    <input
                        type="text"
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                        required
                    />
                    {errors.title && <p className="text-danger text-sm mt-1">{errors.title}</p>}
                </div>
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Deskripsi</label>
                    <textarea
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        rows={4}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Klasifikasi event</label>
                    <select
                        value={data.event_classification_id}
                        onChange={(e) => setData('event_classification_id', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                        <option value="">— Pilih klasifikasi —</option>
                        {classifications.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                        <Link href="/admin/event-classifications" className="text-primary hover:underline">
                            Kelola master klasifikasi
                        </Link>
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">Publish mulai</label>
                        <input
                            type="datetime-local"
                            value={data.publish_start_at}
                            onChange={(e) => setData('publish_start_at', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2"
                        />
                        <p className="text-xs text-gray-500 mt-1">Waktu WIB · kosongkan = pendaftaran langsung dibuka</p>
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">Publish sampai</label>
                        <input
                            type="datetime-local"
                            value={data.publish_end_at}
                            onChange={(e) => setData('publish_end_at', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2"
                        />
                        <p className="text-xs text-gray-500 mt-1">Waktu WIB · kosongkan = tidak ada batas akhir</p>
                    </div>
                </div>
                <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                    Ketersediaan event untuk user mengikuti jadwal publish di atas. Aturan pendaftaran per batch
                    (termasuk izin cross-event) diatur saat menambah batch.
                </p>
                <div className="pt-4">
                    <button
                        type="submit"
                        disabled={processing}
                        className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:opacity-90 disabled:opacity-50"
                    >
                        Simpan
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
