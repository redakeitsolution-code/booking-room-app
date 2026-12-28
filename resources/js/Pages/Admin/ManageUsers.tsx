import { useEffect, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import { Department, PageProps, User, Paginated } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { FaPlus, FaEdit, FaTrash, FaSearch } from 'react-icons/fa';

type UserRole = 'admin' | 'sub_admin' | 'user';

interface UserRow extends User {
    managed_departments?: { id: number; code: string }[];
}

interface ManageUsersProps extends PageProps {
    users: Paginated<UserRow>;
    departments: Department[];
    filters: {
        search: string;
        role: string;
    };
}

const ROLE_BADGE: Record<UserRole, { label: string; className: string }> = {
    admin: { label: 'ADMIN', className: 'bg-orange-100 text-warning' },
    sub_admin: { label: 'SUB ADMIN', className: 'bg-green-100 text-secondary' },
    user: { label: 'USER', className: 'bg-blue-100 text-primary' },
};

const emptyForm = () => ({
    name: '',
    email: '',
    personal_number: '',
    password: '',
    password_confirmation: '',
    role: 'user' as UserRole,
    events_access: 'participate' as 'none' | 'view' | 'participate' | 'manage',
    department_ids: [] as number[],
});

/** Pilihan departemen untuk Sub Admin (minimal 1). */
function DepartmentPicker({
    departments,
    selected,
    onChange,
    error,
}: {
    departments: Department[];
    selected: number[];
    onChange: (ids: number[]) => void;
    error?: string;
}) {
    const toggle = (id: number) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
    const visible = departments.filter((d) => d.is_active || selected.includes(d.id));

    return (
        <div>
            <label className="block font-semibold text-gray-700 mb-2">
                Departemen yang dipegang <span className="text-danger">*</span>
            </label>
            <div className={`border rounded-lg divide-y divide-gray-100 max-h-48 overflow-y-auto ${error ? 'border-red-500' : 'border-gray-300'}`}>
                {visible.map((d) => (
                    <label key={d.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50">
                        <input type="checkbox" checked={selected.includes(d.id)} onChange={() => toggle(d.id)} />
                        <span className="text-sm">
                            <span className="font-semibold">{d.code}</span>
                            <span className="text-gray-500"> · {d.name}</span>
                            {!d.is_active && <span className="text-xs text-gray-400"> (nonaktif)</span>}
                        </span>
                    </label>
                ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">
                Sub Admin bisa memvalidasi, cancel, mengisi form penyelesaian, dan melihat laporan voucher departemen ini.
            </p>
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
        </div>
    );
}

export default function ManageUsers({ users, filters, departments = [] }: ManageUsersProps) {
    const { errors } = usePage<any>().props;
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
    const [userToDelete, setUserToDelete] = useState<UserRow | null>(null);
    const [searchTerm, setSearchTerm] = useState(filters.search);
    const { flash } = usePage<any>().props;
    const [showSuccessNotice, setShowSuccessNotice] = useState(!!flash?.success);

    useEffect(() => {
        setShowSuccessNotice(!!flash?.success);
    }, [flash?.success]);

    const [formData, setFormData] = useState(emptyForm());

    const eventsAccessLabel: Record<string, string> = {
        none: 'Tidak ada akses',
        view: 'Lihat saja',
        participate: 'Ikut event',
        manage: 'Kelola events',
    };

    const applyFilters = (overrides: { search?: string; role?: string } = {}) => {
        router.get(
            '/admin/users',
            {
                search: overrides.search ?? searchTerm,
                role: overrides.role ?? filters.role,
            },
            { preserveState: true, replace: true }
        );
    };

    const buildListQueryString = () => {
        const params = new URLSearchParams();

        if (users.current_page > 1) {
            params.set('page', String(users.current_page));
        }
        if (filters.search) {
            params.set('search', filters.search);
        }
        if (filters.role && filters.role !== 'all') {
            params.set('role', filters.role);
        }

        const qs = params.toString();

        return qs ? `?${qs}` : '';
    };

    const userRows = users?.data ?? [];

    const handleAddUser = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/admin/users${buildListQueryString()}`, formData, {
            onSuccess: () => {
                setShowAddModal(false);
                setFormData(emptyForm());
            },
            onError: (errors) => {
                console.error('Validation errors:', errors);
            },
        });
    };

    const handleEditUser = (user: UserRow) => {
        setSelectedUser(user);
        setFormData({
            name: user.name,
            email: user.email || '',
            personal_number: user.personal_number || '',
            password: '',
            password_confirmation: '',
            role: user.role,
            events_access: user.events_access ?? 'participate',
            department_ids: (user.managed_departments ?? []).map((d) => d.id),
        });
        setShowEditModal(true);
    };

    const handleUpdateUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedUser) return;

        router.put(`/admin/users/${selectedUser.id}${buildListQueryString()}`, formData, {
            onSuccess: () => {
                setShowEditModal(false);
                setSelectedUser(null);
                setFormData(emptyForm());
            },
            onError: (errors) => {
                console.error('Validation errors:', errors);
            },
        });
    };

    const handleDeleteUser = (user: UserRow) => {
        setUserToDelete(user);
        setShowDeleteDialog(true);
    };

    const confirmDelete = () => {
        if (userToDelete) {
            router.delete(`/admin/users/${userToDelete.id}${buildListQueryString()}`, {
                onFinish: () => {
                    setShowDeleteDialog(false);
                    setUserToDelete(null);
                },
            });
        }
    };

    return (
        <AdminLayout>
            {showSuccessNotice && flash?.success && (
                <div className="mb-4 md:mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-green-800 shadow-sm flex items-start justify-between gap-3">
                    <div>
                        <p className="font-semibold">Berhasil!</p>
                        <p className="text-sm">{flash.success}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowSuccessNotice(false)}
                        className="text-green-700 hover:text-green-900 text-sm font-semibold"
                    >
                        Tutup
                    </button>
                </div>
            )}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <h2 className="text-2xl md:text-3xl font-bold text-primary">
                    Kelola User
                </h2>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 bg-secondary text-white rounded-lg text-sm md:text-base font-semibold hover:bg-green-600 transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg w-full sm:w-auto justify-center"
                >
                    <FaPlus className="animate-pulse-slow" />
                    Tambah User
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-custom p-3 md:p-4 mb-4 md:mb-6 space-y-3 md:space-y-4">
                {/* Search */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters({ search: searchTerm });
                    }}
                    className="relative flex gap-2"
                >
                    <div className="relative flex-1">
                        <FaSearch className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm md:text-base" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Cari nama, email, atau personal number..."
                            className="w-full pl-10 md:pl-12 pr-3 md:pr-4 py-2 md:py-3 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <button
                        type="submit"
                        className="px-4 py-2 bg-primary text-white rounded-lg font-semibold text-sm hover:bg-primary-dark"
                    >
                        Cari
                    </button>
                </form>

                {/* Role Filter */}
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => applyFilters({ role: 'all' })}
                        className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-sm md:text-base font-semibold transition-colors ${
                            filters.role === 'all'
                                ? 'bg-primary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Semua
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilters({ role: 'admin' })}
                        className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-sm md:text-base font-semibold transition-colors ${
                            filters.role === 'admin'
                                ? 'bg-warning text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Admin
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilters({ role: 'sub_admin' })}
                        className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-sm md:text-base font-semibold transition-colors ${
                            filters.role === 'sub_admin'
                                ? 'bg-secondary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Sub Admin
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilters({ role: 'user' })}
                        className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-sm md:text-base font-semibold transition-colors ${
                            filters.role === 'user'
                                ? 'bg-primary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        User
                    </button>
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                {userRows.length > 0 ? (
                    <>
                    <div className="overflow-x-auto -mx-3 md:mx-0">
                        <table className="w-full min-w-[600px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-3 md:px-6 py-2 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-700">ID</th>
                                    <th className="px-3 md:px-6 py-2 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-700">Nama</th>
                                    <th className="px-3 md:px-6 py-2 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-700">Email / Personal Number</th>
                                    <th className="px-3 md:px-6 py-2 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-700">Role</th>
                                    <th className="px-3 md:px-6 py-2 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-700">Akses Events</th>
                                    <th className="px-3 md:px-6 py-2 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-700">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {userRows.map((user, index) => (
                                    <tr 
                                        key={user.id} 
                                        className="hover:bg-gray-50 transition-colors animate-fade-in"
                                        style={{ animationDelay: `${index * 0.05}s` }}
                                    >
                                        <td className="px-3 md:px-6 py-2 md:py-4 text-xs md:text-sm font-medium text-gray-900">{user.id}</td>
                                        <td className="px-3 md:px-6 py-2 md:py-4">
                                            <div className="font-medium text-gray-900 text-xs md:text-sm">{user.name}</div>
                                        </td>
                                        <td className="px-3 md:px-6 py-2 md:py-4 text-xs md:text-sm text-gray-600">
                                            {user.role === 'admin' ? user.email : (user.personal_number || user.email || '-')}
                                        </td>
                                        <td className="px-3 md:px-6 py-2 md:py-4">
                                            <span className={`inline-flex px-2 md:px-3 py-0.5 md:py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                                                (ROLE_BADGE[user.role] ?? ROLE_BADGE.user).className
                                            }`}>
                                                {(ROLE_BADGE[user.role] ?? ROLE_BADGE.user).label}
                                            </span>
                                            {user.role === 'sub_admin' && (user.managed_departments?.length ?? 0) > 0 && (
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {user.managed_departments!.map((d) => d.code).join(', ')}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-3 md:px-6 py-2 md:py-4 text-xs md:text-sm text-gray-600">
                                            {user.role === 'admin'
                                                ? 'Kelola (admin)'
                                                : eventsAccessLabel[user.events_access ?? 'participate']}
                                        </td>
                                        <td className="px-3 md:px-6 py-2 md:py-4">
                                            <div className="flex flex-col sm:flex-row gap-1 md:gap-2">
                                                <button
                                                    onClick={() => handleEditUser(user)}
                                                    className="flex items-center justify-center gap-1 px-2 md:px-3 py-1 bg-primary text-white text-xs md:text-sm rounded-lg hover:bg-primary-dark transition-all hover:scale-105 active:scale-95 shadow-sm hover:shadow-md"
                                                >
                                                    <FaEdit className="text-xs" />
                                                    <span className="sm:inline">Edit</span>
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteUser(user)}
                                                    className="flex items-center justify-center gap-1 px-2 md:px-3 py-1 bg-danger text-white text-xs md:text-sm rounded-lg hover:bg-red-600 transition-all hover:scale-105 active:scale-95"
                                                >
                                                    <FaTrash className="text-xs" />
                                                    <span className="sm:inline">Hapus</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination paginator={users} />
                    </>
                ) : (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Tidak ada user ditemukan</p>
                    </div>
                )}
            </div>

            {/* Add User Modal */}
            <Modal
                show={showAddModal}
                onClose={() => {
                    setShowAddModal(false);
                    setFormData(emptyForm());
                }}
                title="Tambah User Baru"
                maxWidth="xl"
            >
                <form onSubmit={handleAddUser} className="space-y-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Nama Lengkap <span className="text-danger">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.name ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Contoh: John Doe"
                            required
                        />
                        {errors?.name && (
                            <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                        )}
                    </div>

                    {formData.role === 'admin' ? (
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Email <span className="text-danger">*</span>
                            </label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.email ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="admin@example.com"
                                required
                            />
                            {errors?.email && (
                                <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                            )}
                        </div>
                    ) : (
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Personal Number <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.personal_number}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, '').slice(0, 8);
                                    setFormData({ ...formData, personal_number: value });
                                }}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.personal_number ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="12345678 (max 8 digit)"
                                required
                                maxLength={8}
                            />
                            {errors?.personal_number && (
                                <p className="text-red-500 text-sm mt-1">{errors.personal_number}</p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">Personal Number maksimal 8 digit angka</p>
                        </div>
                    )}

                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Password <span className="text-danger">*</span>
                        </label>
                        <input
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.password ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Minimal 8 karakter"
                            required
                            minLength={8}
                        />
                        {errors?.password && (
                            <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                        )}
                    </div>

                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Konfirmasi Password <span className="text-danger">*</span>
                        </label>
                        <input
                            type="password"
                            value={formData.password_confirmation}
                            onChange={(e) => setFormData({ ...formData, password_confirmation: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Ulangi password"
                            required
                            minLength={8}
                        />
                    </div>

                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Role <span className="text-danger">*</span>
                        </label>
                        <select
                            value={formData.role}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            required
                        >
                            <option value="user">User</option>
                            <option value="sub_admin">Sub Admin</option>
                            <option value="admin">Admin</option>
                        </select>
                        <p className="text-sm text-gray-500 mt-1">
                            Admin mengelola seluruh sistem. Sub Admin = User + kelola voucher departemen tertentu.
                        </p>
                    </div>

                    {formData.role === 'sub_admin' && (
                        <DepartmentPicker
                            departments={departments}
                            selected={formData.department_ids}
                            onChange={(ids) => setFormData({ ...formData, department_ids: ids })}
                            error={errors?.department_ids}
                        />
                    )}

                    {formData.role !== 'admin' && (
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Akses Events
                            </label>
                            <select
                                value={formData.events_access}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        events_access: e.target.value as typeof formData.events_access,
                                    })
                                }
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            >
                                <option value="none">Tidak ada akses</option>
                                <option value="view">Lihat saja</option>
                                <option value="participate">Ikut event (daftar)</option>
                                <option value="manage">Kelola events</option>
                            </select>
                        </div>
                    )}

                    <div className="flex gap-2 justify-end pt-4">
                        <button
                            type="button"
                            onClick={() => {
                                setShowAddModal(false);
                                setFormData(emptyForm());
                            }}
                            className="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 font-semibold transition-all hover:scale-105 active:scale-95"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-green-600 font-semibold transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                        >
                            Simpan User
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Edit User Modal */}
            {selectedUser && (
                <Modal
                    show={showEditModal}
                    onClose={() => {
                        setShowEditModal(false);
                        setSelectedUser(null);
                        setFormData(emptyForm());
                    }}
                    title={`Edit User: ${selectedUser.name}`}
                    maxWidth="xl"
                >
                    <form onSubmit={handleUpdateUser} className="space-y-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Nama Lengkap <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                required
                            />
                        </div>

                        {formData.role === 'admin' ? (
                            <div>
                                <label className="block font-semibold text-gray-700 mb-2">
                                    Email <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                        errors?.email ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    required
                                />
                                {errors?.email && (
                                    <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                                )}
                            </div>
                        ) : (
                            <div>
                                <label className="block font-semibold text-gray-700 mb-2">
                                    Personal Number <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.personal_number}
                                    onChange={(e) => {
                                        const value = e.target.value.replace(/\D/g, '').slice(0, 8);
                                        setFormData({ ...formData, personal_number: value });
                                    }}
                                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                        errors?.personal_number ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="12345678 (max 8 digit)"
                                    required
                                    maxLength={8}
                                />
                                {errors?.personal_number && (
                                    <p className="text-red-500 text-sm mt-1">{errors.personal_number}</p>
                                )}
                                <p className="text-xs text-gray-500 mt-1">Personal Number maksimal 8 digit angka</p>
                            </div>
                        )}

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-gray-700 mb-2">
                                <strong>Ubah Password (Opsional)</strong>
                            </p>
                            <p className="text-xs text-gray-600">
                                Kosongkan jika tidak ingin mengubah password
                            </p>
                        </div>

                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Password Baru
                            </label>
                            <input
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Kosongkan jika tidak diubah"
                                minLength={8}
                            />
                        </div>

                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Konfirmasi Password Baru
                            </label>
                            <input
                                type="password"
                                value={formData.password_confirmation}
                                onChange={(e) => setFormData({ ...formData, password_confirmation: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Kosongkan jika tidak diubah"
                                minLength={8}
                            />
                        </div>

                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Role <span className="text-danger">*</span>
                            </label>
                            <select
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                required
                            >
                                <option value="user">User</option>
                                <option value="sub_admin">Sub Admin</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>

                        {formData.role === 'sub_admin' && (
                            <DepartmentPicker
                                departments={departments}
                                selected={formData.department_ids}
                                onChange={(ids) => setFormData({ ...formData, department_ids: ids })}
                                error={errors?.department_ids}
                            />
                        )}

                        {formData.role !== 'admin' && (
                            <div>
                                <label className="block font-semibold text-gray-700 mb-2">Akses Events</label>
                                <select
                                    value={formData.events_access}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            events_access: e.target.value as typeof formData.events_access,
                                        })
                                    }
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                >
                                    <option value="none">Tidak ada akses</option>
                                    <option value="view">Lihat saja</option>
                                    <option value="participate">Ikut event (daftar)</option>
                                    <option value="manage">Kelola events</option>
                                </select>
                            </div>
                        )}

                        <div className="flex gap-2 justify-end pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowEditModal(false);
                                    setSelectedUser(null);
                                    setFormData(emptyForm());
                                }}
                                className="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 font-semibold transition-all hover:scale-105 active:scale-95"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark font-semibold transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                            >
                                Simpan Perubahan
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                show={showDeleteDialog}
                title="Hapus User?"
                message={`Apakah Anda yakin ingin menghapus user "${userToDelete?.name}"? Tindakan ini tidak dapat dibatalkan.`}
                confirmText="Ya, Hapus"
                cancelText="Batal"
                type="danger"
                onConfirm={confirmDelete}
                onCancel={() => {
                    setShowDeleteDialog(false);
                    setUserToDelete(null);
                }}
            />
        </AdminLayout>
    );
}

