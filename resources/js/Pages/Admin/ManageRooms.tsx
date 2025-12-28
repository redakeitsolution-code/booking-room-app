import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import RoomCard from '@/Components/RoomCard';
import Modal from '@/Components/Modal';
import { PageProps, Room } from '@/types';
import { router } from '@inertiajs/react';
import { FaPlus } from 'react-icons/fa';

interface ManageRoomsProps extends PageProps {
    rooms: Room[];
}

export default function ManageRooms({ rooms = [] }: ManageRoomsProps) {
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);

    const handleEditRoom = (room: Room) => {
        setSelectedRoom(room);
        setShowEditModal(true);
    };

    const handleDeleteRoom = (roomId: number) => {
        if (confirm('Apakah Anda yakin ingin menghapus ruangan ini?')) {
            router.delete(`/admin/rooms/${roomId}`);
        }
    };

    const handleToggleStatus = (roomId: number, currentStatus: Room['status']) => {
        const newStatus = currentStatus === 'available' ? 'maintenance' : 'available';
        router.post(`/admin/rooms/${roomId}/status`, { status: newStatus });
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
                                    onClick={() => handleToggleStatus(room.id, room.status)}
                                    className={`flex-1 px-4 py-2 rounded-lg font-semibold text-sm ${
                                        room.status === 'maintenance'
                                            ? 'bg-secondary text-white hover:bg-green-600'
                                            : 'bg-warning text-white hover:bg-orange-600'
                                    }`}
                                >
                                    {room.status === 'maintenance' ? 'Aktifkan' : 'Maintenance'}
                                </button>
                                <button
                                    onClick={() => handleDeleteRoom(room.id)}
                                    className="px-4 py-2 bg-danger text-white rounded-lg hover:bg-red-600 font-semibold text-sm"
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
                onClose={() => setShowAddModal(false)}
                title="Tambah Ruangan Baru"
                maxWidth="xl"
            >
                <form className="space-y-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">Nama Ruangan</label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Contoh: Ruang Meeting A"
                        />
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">Kapasitas</label>
                        <input
                            type="number"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Contoh: 10"
                        />
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">Fasilitas</label>
                        <textarea
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Contoh: Projector, Whiteboard, AC, WiFi"
                        ></textarea>
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">Status</label>
                        <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
                            <option value="available">Tersedia</option>
                            <option value="maintenance">Maintenance</option>
                        </select>
                    </div>
                    <div className="flex gap-2 justify-end pt-4">
                        <button
                            type="button"
                            onClick={() => setShowAddModal(false)}
                            className="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 font-semibold"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-green-600 font-semibold"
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
                    }}
                    title={`Edit ${selectedRoom.name}`}
                    maxWidth="xl"
                >
                    <form className="space-y-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">Nama Ruangan</label>
                            <input
                                type="text"
                                defaultValue={selectedRoom.name}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">Kapasitas</label>
                            <input
                                type="number"
                                defaultValue={selectedRoom.capacity}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">Fasilitas</label>
                            <textarea
                                rows={3}
                                defaultValue={selectedRoom.facilities}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            ></textarea>
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">Status</label>
                            <select
                                defaultValue={selectedRoom.status}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            >
                                <option value="available">Tersedia</option>
                                <option value="maintenance">Maintenance</option>
                            </select>
                        </div>
                        <div className="flex gap-2 justify-end pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowEditModal(false);
                                    setSelectedRoom(null);
                                }}
                                className="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 font-semibold"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark font-semibold"
                            >
                                Simpan Perubahan
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </AdminLayout>
    );
}

