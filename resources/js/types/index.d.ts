export interface User {
    id: number;
    name: string;
    email?: string;
    personal_number?: string;
    role: 'admin' | 'user';
}

export interface Room {
    id: number;
    name: string;
    capacity: number;
    facilities: string;
    status: 'available' | 'booked' | 'maintenance';
    image?: string;
    description?: string;
}

export interface Booking {
    id: number;
    user_id: number;
    booker_name?: string;
    department?: string;
    room_id: number;
    participants_count?: number;
    title: string;
    description?: string;
    date: string;
    start_time: string;
    end_time: string;
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
    participants?: string;
    participants_list?: string;
    purpose?: string;
    remarks?: string;
    user?: User;
    room?: Room;
    additional_items?: AdditionalItem[];
}

export interface AdditionalItem {
    id: number;
    booking_id: number;
    item_name: string;
    quantity: number;
    notes?: string;
    is_prepared: boolean;
}

export interface Stats {
    total_bookings?: number;
    active_bookings?: number;
    pending_bookings?: number;
    pending_remarks?: number;
    total_rooms?: number;
    available_rooms?: number;
    my_bookings?: number;
    confirmed_bookings?: number;
    today_bookings?: number;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: User;
    };
};

