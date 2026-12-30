export interface User {
    id: number;
    name: string;
    email?: string;
    personal_number?: string;
    role: 'admin' | 'sub_admin' | 'user';
    events_access?: 'none' | 'view' | 'participate' | 'manage';
    /** Hanya ada di auth.user (shared props) */
    can_manage_vouchers?: boolean;
    managed_department_ids?: number[];
}

export interface Department {
    id: number;
    code: string;
    name: string;
    is_active: boolean;
}

/** Departemen aktif yang dikirim ke dropdown form (tanpa id/status). */
export type DepartmentOption = Pick<Department, 'code' | 'name'>;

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


// ---------------------------------------------------------------------------
// Voucher
// ---------------------------------------------------------------------------

export type VoucherStatus = 'pending' | 'on_progress' | 'done' | 'cancelled';

export type VoucherType = 'physical' | 'electric';

/** Satu perjalanan: satu lembar Fisik, atau satu voucher Elektrik. */
export interface VoucherSheet {
    /** null untuk Elektrik dan request Fisik lama yang belum bernomor. */
    serial_id: number | null;
    /** Nomor seri (Fisik) atau Nomor Request (Elektrik). */
    number: string | null;
    usage_date: string;
    location_from: string;
    location_to: string;
    /** null selama belum Done, dan di request lama beberapa lembar yang hanya punya nominal total. */
    nominal: number | null;
    hull_number: string | null;
    driver_name: string | null;
    photo_url: string | null;
}

/** Lembar Fisik yang dibatalkan tanpa membatalkan seluruh request. */
export interface CancelledVoucherSheet extends VoucherSheet {
    cancelled_at: string;
    cancelled_by_name: string | null;
    cancelled_by_owner: boolean;
    cancel_reason: string | null;
}

export interface VoucherRequestRow {
    id: number;
    status: VoucherStatus;
    status_label: string;
    type: VoucherType;
    type_label: string;
    /** Jumlah lembar Fisik yang masih berlaku; Elektrik selalu 1. */
    quantity: number;
    /** Nominal voucher elektrik yang diajukan (Rupiah); null untuk Fisik. */
    amount: number | null;
    /** Nomor seri tiap lembar Fisik; kosong untuk Elektrik dan request lama yang belum bernomor. */
    serial_numbers: string[];
    /** Nomor Request voucher Elektrik; null untuk Fisik. */
    request_number: string | null;
    period: { id: number; name: string };
    department: { id: number; code: string; name: string };
    user: { id: number; name: string; personal_number: string | null; email: string | null };
    /** Tanggal & rute perjalanan pertama; lengkapnya di `sheets`. */
    usage_date: string;
    location_from: string;
    location_to: string;
    created_at: string | null;
    validated_at: string | null;
    validated_by_name: string | null;
    /** Total semua lembar. */
    nominal: number | null;
    /** Minimal satu, urut sesuai lembar. */
    sheets: VoucherSheet[];
    /** Lembar yang dibatalkan sebagian; tidak termasuk di `sheets` dan `quantity`. */
    cancelled_sheets: CancelledVoucherSheet[];
    completed_at: string | null;
    completed_by_name: string | null;
    completed_by_owner: boolean;
    cancelled_at: string | null;
    cancelled_by_name: string | null;
    cancelled_by_owner: boolean;
    cancel_reason: string | null;
}

export interface VoucherPeriodSummary {
    id: number;
    name: string;
    start_date: string;
    /** Sehari sebelum periode berikutnya; null = masih berjalan. */
    end_date: string | null;
}

export interface VoucherQuotaUsage {
    department_id: number;
    code: string;
    name: string;
    quota: number;
    pending: number;
    on_progress: number;
    done: number;
    used: number;
    remaining: number;
    electric_budget: number;
    electric_used: number;
    electric_count: number;
    electric_remaining: number;
    /** Nomor seri voucher Fisik yang disediakan Admin. */
    serials: string[];
    /** Nomor yang sudah dipakai request yang masih berlaku. */
    used_serials: string[];
    /** Kuota Fisik lama yang belum punya nomor seri (lembar). */
    physical_missing: number;
}
