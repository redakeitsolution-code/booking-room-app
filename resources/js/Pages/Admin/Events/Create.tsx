import AdminLayout from '@/Layouts/AdminLayout';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface CreateProps extends PageProps {}

export default function AdminEventsCreate({}: CreateProps) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        description: '',
        status: 'draft' as 'draft' | 'published' | 'closed',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/events');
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
                    {errors.description && <p className="text-danger text-sm mt-1">{errors.description}</p>}
                </div>
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Status</label>
                    <select
                        value={data.status}
                        onChange={(e) => setData('status', e.target.value as typeof data.status)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                        <option value="draft">Draft</option>
                        <option value="published">Dipublikasikan</option>
                        <option value="closed">Ditutup</option>
                    </select>
                    {errors.status && <p className="text-danger text-sm mt-1">{errors.status}</p>}
                </div>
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
