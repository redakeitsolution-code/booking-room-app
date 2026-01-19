import { useState, FormEvent, useEffect } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import RoomCard from '@/Components/RoomCard';
import Modal from '@/Components/Modal';
import { PageProps, Room } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { FaSearch, FaExclamationCircle, FaUsers, FaPlusCircle, FaStickyNote, FaTimes } from 'react-icons/fa';

interface RoomsProps extends PageProps {
    rooms: Room[];
}

interface AdditionalItem {
    id: number;
    item_name: string;
    quantity?: number;
    notes?: string;
}

export default function Rooms({ rooms = [] }: RoomsProps) {
    const { errors, flash } = usePage<any>().props;
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
    const [showBookingModal, setShowBookingModal] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        room_id: '',
        booker_name: '',
        department: '',
        participants_count: '',
        title: '',
        description: '',
        date: '',
        start_time: '',
        end_time: '',
        participants_list: '',
        purpose: '',
        remarks: '',
    });

    const [additionalItems, setAdditionalItems] = useState<AdditionalItem[]>([
        { id: 1, item_name: '' }
    ]);

    const filteredRooms = rooms.filter(room =>
        room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        room.facilities.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Show flash error when modal opens
    useEffect(() => {
        if (showBookingModal && flash?.error) {
            setValidationError(flash.error);
        }
    }, [showBookingModal, flash?.error]);

    const handleBookRoom = (room: Room) => {
        setSelectedRoom(room);
        setFormData({
            room_id: room.id.toString(),
            booker_name: '',
            department: '',
            participants_count: '',
            title: '',
            description: '',
            date: '',
            start_time: '',
            end_time: '',
            participants_list: '',
            purpose: '',
            remarks: '',
        });
        setAdditionalItems([{ id: 1, item_name: '' }]);
        setValidationError(null);
        setShowBookingModal(true);
    };

    const validateForm = (): boolean => {
        setValidationError(null);

        // Check if room is selected
        if (!formData.room_id) {
            setValidationError('Pilih ruangan terlebih dahulu.');
            return false;
        }

        const room = rooms.find(r => r.id.toString() === formData.room_id);
        if (!room) {
            setValidationError('Ruangan yang dipilih tidak ditemukan.');
            return false;
        }

        // Check room status
        if (room.status !== 'available') {
            setValidationError(`Ruangan tidak tersedia. Status: ${room.status === 'maintenance' ? 'Sedang dalam maintenance' : 'Tidak tersedia'}.`);
            return false;
        }

        // Check participants count vs room capacity
        const participantsCount = parseInt(formData.participants_count);
        if (participantsCount > room.capacity) {
            setValidationError(`Jumlah peserta (${participantsCount}) melebihi kapasitas ruangan (${room.capacity} orang). Silakan pilih ruangan lain atau kurangi jumlah peserta.`);
            return false;
        }

        // Check date
        if (!formData.date) {
            setValidationError('Pilih tanggal terlebih dahulu.');
            return false;
        }

        const selectedDate = new Date(formData.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selectedDate < today) {
            setValidationError('Tanggal tidak boleh di masa lalu.');
            return false;
        }

        // Check time
        if (!formData.start_time || !formData.end_time) {
            setValidationError('Pilih waktu mulai dan waktu selesai.');
            return false;
        }

        if (formData.end_time <= formData.start_time) {
            setValidationError('Waktu selesai harus setelah waktu mulai.');
            return false;
        }

        return true;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setValidationError(null);

        // Frontend validation
        if (!validateForm()) {
            return;
        }

        setProcessing(true);

        // Check availability before submitting
        try {
            // Use axios for better CSRF handling
            const availabilityResponse = await window.axios.post('/bookings/check-availability', {
                room_id: formData.room_id,
                date: formData.date,
                start_time: formData.start_time,
                end_time: formData.end_time,
            });

            const availabilityData = availabilityResponse.data;

            if (!availabilityData.available) {
                setValidationError(availabilityData.message);
                setProcessing(false);
                return;
            }
        } catch (error: any) {
            console.error('Error checking availability:', error);
            
            // Handle CSRF token mismatch
            if (error.response?.status === 419 || error.response?.data?.message?.includes('CSRF')) {
                setValidationError('Session expired. Silakan refresh halaman dan coba lagi.');
                setProcessing(false);
                return;
            }
            
            // Handle other errors
            if (error.response?.data?.message) {
                setValidationError(error.response.data.message);
                setProcessing(false);
                return;
            }
            
            // Continue with submission if check fails (server will validate anyway)
        }

        const submitData = {
            ...formData,
            participants_count: parseInt(formData.participants_count),
            additional_items: additionalItems
                .filter(item => item.item_name.trim() !== '')
                .map(item => ({
                    item_name: item.item_name,
                    quantity: item.quantity || 1,
                    notes: item.notes || '',
                })),
        };

        router.post('/bookings', submitData, {
            onFinish: () => setProcessing(false),
            onSuccess: () => {
                setShowBookingModal(false);
                setSelectedRoom(null);
                setFormData({
                    room_id: '',
                    booker_name: '',
                    department: '',
                    participants_count: '',
                    title: '',
                    description: '',
                    date: '',
                    start_time: '',
                    end_time: '',
                    participants_list: '',
                    purpose: '',
                    remarks: '',
                });
                setAdditionalItems([{ id: 1, item_name: '' }]);
                setValidationError(null);
            },
            onError: (errors) => {
                console.log('Booking errors:', errors);
                // Error will be shown via flash message
            },
        });
    };

    const addAdditionalItem = () => {
        setAdditionalItems([...additionalItems, { id: Date.now(), item_name: '' }]);
    };

    const removeAdditionalItem = (id: number) => {
        if (additionalItems.length > 1) {
            setAdditionalItems(additionalItems.filter(item => item.id !== id));
        }
    };

    const updateAdditionalItem = (id: number, field: keyof AdditionalItem, value: string | number) => {
        setAdditionalItems(additionalItems.map(item =>
            item.id === id ? { ...item, [field]: value } : item
        ));
    };

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    const departments = [
        { value: '', label: '-- Pilih Departemen --' },
        { value: 'SED', label: 'Strategic Funding Ecosystem Department (SED)' },
        { value: 'FPD', label: 'Retail Funding Product Development Department (FPD)' },
        { value: 'PPC', label: 'Partnership, Program, & Campaign Department (PPC)' },
        { value: 'FGP', label: 'Funding Strategy & Performance Department (FGP)' },
        { value: 'BCS', label: 'Business Cluster & Sales Development Department (BCS)' },
    ];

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
                    setFormData({
                        room_id: '',
                        booker_name: '',
                        department: '',
                        participants_count: '',
                        title: '',
                        description: '',
                        date: '',
                        start_time: '',
                        end_time: '',
                        participants_list: '',
                        purpose: '',
                        remarks: '',
                    });
                    setAdditionalItems([{ id: 1, item_name: '' }]);
                }}
                title="Buat Booking Baru"
                maxWidth="4xl"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Judul Meeting */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-2">
                            Judul Meeting <span className="text-danger">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.title ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Contoh: Weekly Meeting Marketing"
                            required
                        />
                        {errors?.title && (
                            <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                <FaExclamationCircle />
                                {errors.title}
                            </p>
                        )}
                    </div>

                    {/* Nama Pemesan & Departemen */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Nama Pemesan <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.booker_name}
                                onChange={(e) => setFormData({ ...formData, booker_name: e.target.value })}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.booker_name ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="Nama pemesan"
                                required
                            />
                            {errors?.booker_name && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.booker_name}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Departemen <span className="text-danger">*</span>
                            </label>
                            <select
                                value={formData.department}
                                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.department ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            >
                                {departments.map((dept) => (
                                    <option key={dept.value} value={dept.value}>
                                        {dept.label}
                                    </option>
                                ))}
                            </select>
                            {errors?.department && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.department}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Pilih Ruangan & Jumlah Peserta */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Pilih Ruangan <span className="text-danger">*</span>
                            </label>
                            <select
                                value={formData.room_id}
                                onChange={(e) => {
                                    setFormData({ ...formData, room_id: e.target.value });
                                    setValidationError(null);
                                    
                                    // Update selected room for capacity check
                                    const roomId = e.target.value;
                                    const room = rooms.find(r => r.id.toString() === roomId);
                                    if (room) {
                                        setSelectedRoom(room);
                                        // Reset participants count if exceeds new room capacity
                                        if (formData.participants_count && parseInt(formData.participants_count) > room.capacity) {
                                            setFormData({ ...formData, room_id: roomId, participants_count: '' });
                                        }
                                    }
                                }}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.room_id || validationError ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            >
                                <option value="">-- Pilih Ruangan --</option>
                                {rooms.filter(r => r.status === 'available').map((room) => (
                                    <option key={room.id} value={room.id}>
                                        {room.name} (Kapasitas: {room.capacity})
                                    </option>
                                ))}
                            </select>
                            {errors?.room_id && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.room_id}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Jumlah Peserta <span className="text-danger">*</span>
                            </label>
                            <input
                                type="number"
                                value={formData.participants_count}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setFormData({ ...formData, participants_count: value });
                                    
                                    // Real-time validation for participants count
                                    if (value && selectedRoom) {
                                        const count = parseInt(value);
                                        if (count > selectedRoom.capacity) {
                                            setValidationError(`Jumlah peserta (${count}) melebihi kapasitas ruangan (${selectedRoom.capacity} orang).`);
                                        } else {
                                            setValidationError(null);
                                        }
                                    } else {
                                        setValidationError(null);
                                    }
                                }}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.participants_count || validationError ? 'border-red-500' : 'border-gray-300'
                                }`}
                                min="1"
                                max={selectedRoom?.capacity || 1000}
                                required
                            />
                            {selectedRoom && (
                                <p className="text-xs text-gray-500 mt-1">
                                    Kapasitas ruangan: {selectedRoom.capacity} orang
                                </p>
                            )}
                            {errors?.participants_count && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.participants_count}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Tanggal & Waktu */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <label className="block font-semibold text-gray-700 mb-2">
                                Tanggal <span className="text-danger">*</span>
                            </label>
                            <input
                                type="date"
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                min={today}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.date ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            {errors?.date && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.date}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Jam Mulai <span className="text-danger">*</span>
                            </label>
                            <input
                                type="time"
                                value={formData.start_time}
                                onChange={(e) => {
                                    setFormData({ ...formData, start_time: e.target.value });
                                    setValidationError(null);
                                }}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.start_time || validationError ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            {errors?.start_time && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.start_time}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-2">
                                Jam Selesai <span className="text-danger">*</span>
                            </label>
                            <input
                                type="time"
                                value={formData.end_time}
                                onChange={(e) => {
                                    const newEndTime = e.target.value;
                                    setFormData({ ...formData, end_time: newEndTime });
                                    
                                    // Real-time validation for end time
                                    if (newEndTime && formData.start_time && newEndTime <= formData.start_time) {
                                        setValidationError('Waktu selesai harus setelah waktu mulai.');
                                    } else {
                                        setValidationError(null);
                                    }
                                }}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors?.end_time || validationError ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            {errors?.end_time && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <FaExclamationCircle />
                                    {errors.end_time}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-200 my-4"></div>

                    {/* Daftar Peserta */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                            <FaUsers className="text-primary" />
                            <label className="font-semibold text-gray-700">
                                Daftar Peserta <span className="text-danger">*</span>
                            </label>
                        </div>
                        <textarea
                            rows={4}
                            value={formData.participants_list}
                            onChange={(e) => setFormData({ ...formData, participants_list: e.target.value })}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                errors?.participants_list ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Diisi nama instansi maupun group peserta meeting"
                            required
                        ></textarea>
                        <p className="text-xs text-gray-500 mt-2">
                            Diisi nama instansi maupun group peserta meeting.
                        </p>
                        {errors?.participants_list && (
                            <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                <FaExclamationCircle />
                                {errors.participants_list}
                            </p>
                        )}
                    </div>

                    {/* Additional Items */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                            <FaPlusCircle className="text-primary" />
                            <label className="font-semibold text-gray-700">
                                Additional Items (Tambahan) - Opsional
                            </label>
                        </div>
                        <div className="space-y-3">
                            {additionalItems.map((item, index) => (
                                <div key={item.id} className="bg-white p-3 rounded-lg border border-gray-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-semibold text-gray-600">
                                            Tambahan #{index + 1}
                                        </span>
                                        {additionalItems.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeAdditionalItem(item.id)}
                                                className="text-danger hover:text-red-700 transition-colors"
                                            >
                                                <FaTimes />
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        type="text"
                                        value={item.item_name}
                                        onChange={(e) => updateAdditionalItem(item.id, 'item_name', e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        placeholder="Contoh: 5 kursi tambahan, 3 snack box, proyektor, dll."
                                    />
                                </div>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={addAdditionalItem}
                            className="mt-3 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark font-semibold text-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                        >
                            <FaPlusCircle />
                            Tambah Additional Item
                        </button>
                        <p className="text-xs text-gray-500 mt-2">
                            Tambahkan item tambahan yang diperlukan untuk meeting ini.
                        </p>
                    </div>

                    {/* Remark */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                            <FaStickyNote className="text-primary" />
                            <label className="font-semibold text-gray-700">
                                Remark / Catatan Tambahan - Opsional
                            </label>
                        </div>
                        <textarea
                            rows={3}
                            value={formData.remarks}
                            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Tambahkan catatan atau keterangan lain yang diperlukan..."
                        ></textarea>
                    </div>

                    {/* Validation Error */}
                    {validationError && (
                        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 animate-fade-in">
                            <div className="flex items-start gap-2">
                                <FaExclamationCircle className="text-red-600 mt-0.5 flex-shrink-0" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-red-800 mb-1">Validasi Gagal</p>
                                    <p className="text-sm text-red-700 whitespace-pre-line">{validationError}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Backend Error */}
                    {flash?.error && (
                        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 animate-fade-in">
                            <div className="flex items-start gap-2">
                                <FaExclamationCircle className="text-red-600 mt-0.5 flex-shrink-0" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-red-800 mb-1">Error</p>
                                    <p className="text-sm text-red-700 whitespace-pre-line">{flash.error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Info Alert */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start gap-2">
                            <FaExclamationCircle className="text-blue-600 mt-0.5" />
                            <p className="text-sm text-blue-800">
                                Booking akan langsung dikonfirmasi setelah Anda mengisi form ini. Anda dapat membatalkan booking kapan saja sebelum waktu booking dimulai.
                            </p>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => {
                                setShowBookingModal(false);
                                setSelectedRoom(null);
                                setFormData({
                                    room_id: '',
                                    booker_name: '',
                                    department: '',
                                    participants_count: '',
                                    title: '',
                                    description: '',
                                    date: '',
                                    start_time: '',
                                    end_time: '',
                                    participants_list: '',
                                    purpose: '',
                                    remarks: '',
                                });
                                setAdditionalItems([{ id: 1, item_name: '' }]);
                            }}
                            className="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 font-semibold transition-all hover:scale-105 active:scale-95"
                            disabled={processing}
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark font-semibold transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                        >
                            {processing ? 'Memproses...' : 'Buat Booking'}
                        </button>
                    </div>
                </form>
            </Modal>
        </UserLayout>
    );
}
