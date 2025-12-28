import { useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import RoomCard from '@/Components/RoomCard';
import Modal from '@/Components/Modal';
import { PageProps, Room } from '@/types';
import { FaSearch } from 'react-icons/fa';

interface RoomsProps extends PageProps {
    rooms: Room[];
}

export default function Rooms({ rooms = [] }: RoomsProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
    const [showBookingModal, setShowBookingModal] = useState(false);

    const filteredRooms = rooms.filter(room =>
        room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        room.facilities.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleBookRoom = (room: Room) => {
        setSelectedRoom(room);
        setShowBookingModal(true);
    };

    return (
        <UserLayout>
            <h2 className="text-3xl font-bold text-primary mb-6 pb-4 border-b-2 border-gray-200">
                Daftar Ruangan
            </h2>

            {/* Search Bar */}
            <div className="bg-white rounded-xl shadow-custom p-4 mb-6">
                <div className="relative">
                    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Cari ruangan berdasarkan nama atau fasilitas..."
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                </div>
            </div>

            {/* Rooms Grid */}
            {filteredRooms.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRooms.map((room) => (
                        <RoomCard
                            key={room.id}
                            room={room}
                            onAction={handleBookRoom}
                            actionLabel="Booking"
                            showActions={true}
                        />
                    ))}
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-custom p-12 text-center">
                    <p className="text-gray-500">Tidak ada ruangan ditemukan</p>
                </div>
            )}

            {/* Booking Modal */}
            <Modal
                show={showBookingModal}
                onClose={() => {
                    setShowBookingModal(false);
                    setSelectedRoom(null);
                }}
                title={`Booking ${selectedRoom?.name}`}
                maxWidth="xl"
            >
                <div className="space-y-4">
                    <p className="text-gray-600 mb-4">
                        Form booking untuk ruangan <strong>{selectedRoom?.name}</strong> akan ditambahkan di sini.
                    </p>
                    
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-700 mb-2">Informasi Ruangan:</h4>
                        <ul className="space-y-1 text-sm text-gray-600">
                            <li>• Kapasitas: {selectedRoom?.capacity} orang</li>
                            <li>• Fasilitas: {selectedRoom?.facilities}</li>
                            <li>• Status: {selectedRoom?.status === 'available' ? 'Tersedia' : 'Tidak Tersedia'}</li>
                        </ul>
                    </div>

                    <div className="flex gap-2 justify-end mt-6">
                        <button
                            onClick={() => {
                                setShowBookingModal(false);
                                setSelectedRoom(null);
                            }}
                            className="px-4 py-2 bg-gray-300 rounded-lg hover:bg-gray-400"
                        >
                            Batal
                        </button>
                        <button
                            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
                        >
                            Lanjutkan Booking
                        </button>
                    </div>
                </div>
            </Modal>
        </UserLayout>
    );
}

