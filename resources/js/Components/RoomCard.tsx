import { Room } from '@/types';
import { FaUsers } from 'react-icons/fa';

interface RoomCardProps {
    room: Room;
    onAction?: (room: Room) => void;
    actionLabel?: string;
    showActions?: boolean;
}

export default function RoomCard({ room, onAction, actionLabel = 'Booking', showActions = true }: RoomCardProps) {
    const statusClasses = {
        available: 'bg-green-100 text-secondary',
        booked: 'bg-red-100 text-danger',
        maintenance: 'bg-orange-100 text-warning',
    };

    const statusLabels = {
        available: 'Tersedia',
        booked: 'Sedang Digunakan',
        maintenance: 'Maintenance',
    };

    return (
        <div className="bg-white rounded-xl shadow-custom overflow-hidden border border-gray-200 hover-lift animate-scale-in">
            <div className="h-44 bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-gray-500 font-semibold relative overflow-hidden group">
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                {room.image ? (
                    <img 
                        src={room.image.startsWith('http') ? room.image : `/storage/${room.image}`} 
                        alt={room.name} 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                                parent.innerHTML = '<span>Gambar tidak ditemukan</span>';
                            }
                        }}
                    />
                ) : (
                    <span>Gambar Ruangan</span>
                )}
            </div>
            
            <div className="p-5">
                <h3 className="text-primary font-bold text-xl mb-2">{room.name}</h3>
                
                <div className="flex items-center text-gray-600 text-sm mb-1">
                    <FaUsers className="mr-2" />
                    <span>Kapasitas: {room.capacity} orang</span>
                </div>
                
                <p className="text-gray-500 text-sm mb-4 leading-relaxed">
                    {room.facilities}
                </p>
                
                <div className="flex items-center justify-between">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusClasses[room.status]}`}>
                        {statusLabels[room.status]}
                    </span>
                    
                    {showActions && room.status === 'available' && (
                        <button
                            onClick={() => onAction?.(room)}
                            className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary-dark transition-all hover:scale-105 active:scale-95"
                        >
                            {actionLabel}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

