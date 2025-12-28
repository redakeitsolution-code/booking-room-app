import { useState, FormEvent } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import RoomCard from '@/Components/RoomCard';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { PageProps, Room } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { FaPlus, FaExclamationCircle, FaTimes } from 'react-icons/fa';

interface ManageRoomsProps extends PageProps {
    rooms: Room[];
}

export default function ManageRooms({ rooms = [] }: ManageRoomsProps) {
    const { errors } = usePage<any>().props;
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);

    const [formData, setFormData] = useState({
        name: '',
        capacity: '',
        facilities: '',
        status: 'available' as 'available' | 'booked' | 'maintenance',
        description: '',
        image: null as File | null,
    });
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageError, setImageError] = useState<string | null>(null);

    const handleEditRoom = (room: Room) => {
        setSelectedRoom(room);
        setFormData({
            name: room.name,
            capacity: room.capacity.toString(),
            facilities: room.facilities,
            status: room.status,
            description: room.description || '',
            image: null,
        });
        // Set current image preview (existing image from server)
        setImagePreview(room.image ? (room.image.startsWith('http') ? room.image : `/storage/${room.image}`) : null);
        setImageFile(null);
        setImageError(null);
        setShowEditModal(true);
    };

    const handleDeleteRoom = (room: Room) => {
        setRoomToDelete(room);
        setShowDeleteDialog(true);
    };

    const confirmDelete = () => {
        if (roomToDelete) {
            router.delete(`/admin/rooms/${roomToDelete.id}`, {
                onFinish: () => {
                    setShowDeleteDialog(false);
                    setRoomToDelete(null);
                },
            });
        }
    };

    const handleToggleStatus = (room: Room) => {
        router.post(`/admin/rooms/${room.id}/status`, {}, {
            preserveScroll: true,
        });
    };

    const handleAddRoom = (e: FormEvent) => {
        e.preventDefault();
        
        const data = new FormData();
        data.append('name', formData.name);
        data.append('capacity', formData.capacity);
        data.append('facilities', formData.facilities);
        data.append('status', formData.status);
        data.append('description', formData.description || '');
        if (formData.image) {
            data.append('image', formData.image);
        }

        router.post('/admin/rooms', data, {
            forceFormData: true,
            onSuccess: () => {
                setShowAddModal(false);
                setFormData({
                    name: '',
                    capacity: '',
                    facilities: '',
                    status: 'available',
                    description: '',
                    image: null,
                });
                setImagePreview(null);
                setImageFile(null);
                setImageError(null);
            },
        });
    };

    const handleUpdateRoom = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedRoom) return;

        const data = new FormData();
        data.append('_method', 'PUT');
        data.append('name', formData.name);
        data.append('capacity', formData.capacity);
        data.append('facilities', formData.facilities);
        data.append('status', formData.status);
        data.append('description', formData.description || '');
        if (formData.image) {
            data.append('image', formData.image);
        }

        router.post(`/admin/rooms/${selectedRoom.id}`, data, {
            forceFormData: true,
            onSuccess: () => {
                setShowEditModal(false);
                setSelectedRoom(null);
                setFormData({
                    name: '',
                    capacity: '',
                    facilities: '',
                    status: 'available',
                    description: '',
                    image: null,
                });
                setImagePreview(null);
                setImageFile(null);
                setImageError(null);
            },
        });
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        setImageError(null);
        
        if (!file) {
            setImagePreview(null);
            setImageFile(null);
            setFormData({ ...formData, image: null });
            return;
        }

        // Validate file type
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            setImageError('Format gambar tidak valid. Gunakan format: JPEG, PNG, GIF, atau WebP.');
            e.target.value = '';
            return;
        }

        // Validate file size (2MB = 2 * 1024 * 1024 bytes)
        const maxSize = 2 * 1024 * 1024; // 2MB
        if (file.size > maxSize) {
            setImageError('Ukuran gambar terlalu besar. Maksimal 2MB.');
            e.target.value = '';
            return;
        }

        // Set file and preview
        setImageFile(file);
        setFormData({ ...formData, image: file });
        
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.onerror = () => {
            setImageError('Gagal membaca file gambar.');
        };
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        setImagePreview(null);
        setImageFile(null);
        setFormData({ ...formData, image: null });
        setImageError(null);
        // Reset file input
        const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
        if (fileInput) {
            fileInput.value = '';
        }
    };

    return (
        <AdminLayout>
            <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-gray-200">
                <h2 className="text-3xl font-bold text-primary">
                    Kelola Ruangan
                </h2>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 transition-colors"
                >
                    <FaPlus />
                    Tambah Ruangan
                </button>
            </div>

            {/* Rooms Grid */}
            {rooms.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {rooms.map((room) => (
                        <div key={room.id} className="relative">
                            <RoomCard
                                room={room}
                                showActions={false}
                            />
                            <div className="mt-3 flex gap-2">
                                <button
                                    onClick={() => handleEditRoom(room)}
                                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark font-semibold text-sm"
                                >
                                    Edit
                                </button>
                                <button
                                    onClick={() => handleToggleStatus(room)}
                                    className={`flex-1 px-4 py-2 rounded-lg font-semibold text-sm transition-all hover:scale-105 active:scale-95 ${
                                        room.status === 'maintenance'
                                            ? 'bg-secondary text-white hover:bg-green-600'
                                            : 'bg-warning text-white hover:bg-orange-600'
                                    }`}
                                >
                                    {room.status === 'maintenance' ? 'Aktifkan' : 'Maintenance'}
                                </button>
                                <button
                                    onClick={() => handleDeleteRoom(room)}
                                    className="px-4 py-2 bg-danger text-white rounded-lg hover:bg-red-600 font-semibold text-sm transition-all hover:scale-105 active:scale-95"
                                >
                                    Hapus
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-custom p-12 text-center">
                    <p className="text-gray-500 mb-4">Belum ada ruangan</p>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="px-6 py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600"
                    >
                        Tambah Ruangan Pertama
                    </button>
                </div>
            )}

            {/* Add Room Modal */}
            <Modal
                show={showAddModal}
                onClose={() => {
                    setShowAddModal(false);
                    setFormData({
                        name: '',
                        capacity: '',
                        facilities: '',
                        status: 'available',
                        description: '',
                        image: null,
                    });
                    setImagePreview(null);
                    setImageFile(null);
                    setImageError(null);
                }}
                title="Tambah Ruangan Baru"
                maxWidth="xl"
            >
                <form onSubmit={handleAddRoom} className="space-y-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Nama Ruangan <span className="text-danger">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.name ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Contoh: Ruang Meeting A"
                            required
                        />
                        {errors?.name && (
                            <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                <FaExclamationCircle />
                                {errors.name}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Kapasitas <span className="text-danger">*</span>
                        </label>
                        <input
                            type="number"
                            value={formData.capacity}
                            onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.capacity ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Contoh: 10"
                            min="1"
                            max="1000"
                            required
                        />
                        {errors?.capacity && (
                            <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                <FaExclamationCircle />
                                {errors.capacity}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Fasilitas <span className="text-danger">*</span>
                        </label>
                        <textarea
                            rows={3}
                            value={formData.facilities}
                            onChange={(e) => setFormData({ ...formData, facilities: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.facilities ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Contoh: Projector, Whiteboard, AC, WiFi"
                            required
                        ></textarea>
                        {errors?.facilities && (
                            <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                <FaExclamationCircle />
                                {errors.facilities}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Status <span className="text-danger">*</span>
                        </label>
                        <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            required
                        >
                            <option value="available">Tersedia</option>
                            <option value="maintenance">Maintenance</option>
                        </select>
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Gambar Ruangan (Opsional)
                        </label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-primary transition-colors">
                            <input
                                type="file"
                                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                                onChange={handleImageChange}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.image || imageError ? 'border-red-500' : 'border-gray-300'
                                }`}
                            />
                            <p className="text-xs text-gray-500 mt-2">
                                Format: JPEG, PNG, GIF, atau WebP. Maksimal 2MB.
                            </p>
                        </div>
                        
                        {/* Error Messages */}
                        {imageError && (
                            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-red-600 text-sm flex items-center gap-2">
                                    <FaExclamationCircle />
                                    {imageError}
                                </p>
                            </div>
                        )}
                        {errors?.image && !imageError && (
                            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-red-600 text-sm flex items-center gap-2">
                                    <FaExclamationCircle />
                                    {errors.image}
                                </p>
                            </div>
                        )}

                        {/* Image Preview */}
                        {imagePreview && imageFile && (
                            <div className="mt-4 relative">
                                <p className="text-sm font-semibold text-gray-700 mb-2">Preview Gambar:</p>
                                <div className="relative group">
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className="w-full h-64 object-cover rounded-lg border-2 border-primary shadow-md"
                                    />
                                    <button
                                        type="button"
                                        onClick={removeImage}
                                        className="absolute top-2 right-2 bg-danger text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-lg"
                                        title="Hapus gambar"
                                    >
                                        <FaTimes className="text-sm" />
                                    </button>
                                </div>
                                <div className="mt-2 text-xs text-gray-600">
                                    <p>Nama file: {imageFile.name}</p>
                                    <p>Ukuran: {(imageFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Deskripsi (Opsional)
                        </label>
                        <textarea
                            rows={2}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Deskripsi tambahan tentang ruangan..."
                        ></textarea>
                    </div>
                    <div className="flex gap-2 justify-end pt-4">
                        <button
                            type="button"
                            onClick={() => {
                                setShowAddModal(false);
                                setFormData({
                                    name: '',
                                    capacity: '',
                                    facilities: '',
                                    status: 'available',
                                    description: '',
                                    image: null,
                                });
                                setImagePreview(null);
                                setImageFile(null);
                                setImageError(null);
                            }}
                            className="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 font-semibold transition-all hover:scale-105 active:scale-95"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-green-600 font-semibold transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                        >
                            Simpan Ruangan
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Edit Room Modal */}
            {selectedRoom && (
                <Modal
                    show={showEditModal}
                    onClose={() => {
                        setShowEditModal(false);
                        setSelectedRoom(null);
                        setFormData({
                            name: '',
                            capacity: '',
                            facilities: '',
                            status: 'available',
                            description: '',
                            image: null,
                        });
                        setImagePreview(null);
                        setImageFile(null);
                        setImageError(null);
                    }}
                    title={`Edit ${selectedRoom.name}`}
                    maxWidth="xl"
                >
                    <form onSubmit={handleUpdateRoom} className="space-y-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Nama Ruangan <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.name ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            {errors?.name && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.name}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Kapasitas <span className="text-danger">*</span>
                            </label>
                            <input
                                type="number"
                                value={formData.capacity}
                                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.capacity ? 'border-red-500' : 'border-gray-300'
                                }`}
                                min="1"
                                max="1000"
                                required
                            />
                            {errors?.capacity && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.capacity}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Fasilitas <span className="text-danger">*</span>
                            </label>
                            <textarea
                                rows={3}
                                value={formData.facilities}
                                onChange={(e) => setFormData({ ...formData, facilities: e.target.value })}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.facilities ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            ></textarea>
                            {errors?.facilities && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.facilities}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Status <span className="text-danger">*</span>
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                required
                            >
                                <option value="available">Tersedia</option>
                                <option value="maintenance">Maintenance</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Gambar Ruangan (Opsional)
                            </label>
                            
                            {/* Current Image (from server) */}
                            {imagePreview && !imageFile && selectedRoom?.image && (
                                <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    <p className="text-sm font-semibold text-gray-700 mb-2">Gambar Saat Ini:</p>
                                    <div className="relative group">
                                        <img
                                            src={imagePreview}
                                            alt="Current"
                                            className="w-full h-64 object-cover rounded-lg border-2 border-gray-300"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* File Input */}
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-primary transition-colors">
                                <input
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                                    onChange={handleImageChange}
                                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                        errors?.image || imageError ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                />
                                <p className="text-xs text-gray-500 mt-2">
                                    Pilih gambar baru untuk mengganti, atau kosongkan untuk tetap menggunakan gambar saat ini.
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Format: JPEG, PNG, GIF, atau WebP. Maksimal 2MB.
                                </p>
                            </div>

                            {/* Error Messages */}
                            {imageError && (
                                <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <p className="text-red-600 text-sm flex items-center gap-2">
                                        <FaExclamationCircle />
                                        {imageError}
                                    </p>
                                </div>
                            )}
                            {errors?.image && !imageError && (
                                <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <p className="text-red-600 text-sm flex items-center gap-2">
                                        <FaExclamationCircle />
                                        {errors.image}
                                    </p>
                                </div>
                            )}

                            {/* New Image Preview (when new file selected) */}
                            {imagePreview && imageFile && (
                                <div className="mt-4 relative">
                                    <p className="text-sm font-semibold text-gray-700 mb-2">Preview Gambar Baru:</p>
                                    <div className="relative group">
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-64 object-cover rounded-lg border-2 border-primary shadow-md"
                                        />
                                        <button
                                            type="button"
                                            onClick={removeImage}
                                            className="absolute top-2 right-2 bg-danger text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-lg"
                                            title="Hapus gambar baru"
                                        >
                                            <FaTimes className="text-sm" />
                                        </button>
                                    </div>
                                    <div className="mt-2 text-xs text-gray-600">
                                        <p>Nama file: {imageFile.name}</p>
                                        <p>Ukuran: {(imageFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Deskripsi (Opsional)
                            </label>
                            <textarea
                                rows={2}
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Deskripsi tambahan tentang ruangan..."
                            ></textarea>
                        </div>
                        <div className="flex gap-2 justify-end pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowEditModal(false);
                                    setSelectedRoom(null);
                                    setFormData({
                                        name: '',
                                        capacity: '',
                                        facilities: '',
                                        status: 'available',
                                        description: '',
                                        image: null,
                                    });
                                    setImagePreview(null);
                                    setImageFile(null);
                                    setImageError(null);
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
                title="Hapus Ruangan?"
                message={`Apakah Anda yakin ingin menghapus ruangan "${roomToDelete?.name}"? Tindakan ini tidak dapat dibatalkan.`}
                confirmText="Ya, Hapus"
                cancelText="Batal"
                type="danger"
                onConfirm={confirmDelete}
                onCancel={() => {
                    setShowDeleteDialog(false);
                    setRoomToDelete(null);
                }}
            />
        </AdminLayout>
    );
}

