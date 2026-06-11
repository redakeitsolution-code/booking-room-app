export interface User {
    id: number;
    name: string;
    email?: string;
    personal_number?: string;
    role: 'admin' | 'user';
    events_access?: 'none' | 'view' | 'participate' | 'manage';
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

export interface AdditionalItem {
    id: number;
    booking_id: number;
    item_name: string;
    quantity: number;
    notes?: string;
    is_prepared: boolean;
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

export type CalendarItem =
    | { kind: 'booking'; booking: Booking }
    | {
          kind: 'event';
          calendar_key: string;
          batch_id: number;
          event_id?: number;
          enrollment_id?: number;
          is_enrolled?: boolean;
          date: string;
          start_time: string;
          end_time: string;
          title: string;
          subtitle: string;
          enrollment_status: string | null;
          material?: string | null;
          specialty?: string | null;
          sessions_count?: number;
          confirmed_count?: number | null;
          max_participants?: number | null;
          is_unlimited?: boolean;
      };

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

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
    first_page_url: string | null;
    last_page_url: string | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    path?: string;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: User;
    };
    appTimezone?: string;
    appTimezoneLabel?: string;
};

