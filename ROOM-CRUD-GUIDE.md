# 🏢 Room CRUD Guide

## ✅ CRUD Kelola Ruangan Telah Diimplementasikan!

Sistem CRUD lengkap untuk mengelola ruangan meeting di sisi admin.

## 🎯 Fitur yang Tersedia

### 1. **Create (Tambah Ruangan)** ✅
- ✅ Form tambah ruangan dengan validation
- ✅ Field: Nama, Kapasitas, Fasilitas, Status, Deskripsi
- ✅ Real-time validation errors
- ✅ Success/error toast notifications

### 2. **Read (Lihat Daftar Ruangan)** ✅
- ✅ Grid layout responsive
- ✅ Room cards dengan informasi lengkap
- ✅ Status badges (Available/Maintenance)
- ✅ Empty state jika belum ada ruangan

### 3. **Update (Edit Ruangan)** ✅
- ✅ Form edit dengan data pre-filled
- ✅ Update semua field
- ✅ Validation errors
- ✅ Success/error notifications

### 4. **Delete (Hapus Ruangan)** ✅
- ✅ Confirmation dialog dengan animasi
- ✅ Delete dengan safety check
- ✅ Success/error notifications

### 5. **Status Toggle** ✅
- ✅ Toggle status Available ↔ Maintenance
- ✅ One-click status update
- ✅ Success notification

## 📁 File Structure

```
app/Models/
└── Room.php                          # Room model

app/Http/Controllers/Admin/
└── RoomController.php                # CRUD controller

app/Http/Requests/Admin/
├── StoreRoomRequest.php              # Validation untuk create
└── UpdateRoomRequest.php             # Validation untuk update

database/migrations/
└── *_create_rooms_table.php          # Rooms table migration

database/seeders/
└── RoomSeeder.php                    # Sample rooms seeder

resources/js/Pages/Admin/
└── ManageRooms.tsx                   # Frontend CRUD page

routes/web.php                        # Room routes
```

## 🗄️ Database Schema

### **Rooms Table:**
```sql
- id (bigint, primary key)
- name (string, required)
- capacity (integer, required, min:1, max:1000)
- facilities (text, required, max:1000)
- status (enum: available|booked|maintenance, default: available)
- image (string, nullable)
- description (text, nullable, max:2000)
- created_at (timestamp)
- updated_at (timestamp)
```

## 🔧 API Endpoints

### **GET /admin/rooms**
- **Description:** List semua ruangan
- **Response:** Inertia page dengan rooms data

### **POST /admin/rooms**
- **Description:** Tambah ruangan baru
- **Body:**
  ```json
  {
    "name": "Ruang Meeting A",
    "capacity": 10,
    "facilities": "Projector, Whiteboard, AC, WiFi",
    "status": "available",
    "description": "Deskripsi ruangan"
  }
  ```
- **Response:** Redirect dengan success/error message

### **PUT /admin/rooms/{room}**
- **Description:** Update ruangan
- **Body:** Same as POST
- **Response:** Redirect dengan success/error message

### **DELETE /admin/rooms/{room}**
- **Description:** Hapus ruangan
- **Response:** Redirect dengan success/error message

### **POST /admin/rooms/{room}/status**
- **Description:** Toggle status (available ↔ maintenance)
- **Response:** Redirect dengan success message

## 🎨 UI Components

### **Room Card**
- Room name
- Capacity badge
- Facilities list
- Status badge (color-coded)
- Action buttons (Edit, Status Toggle, Delete)

### **Add/Edit Modal**
- Form dengan validation
- Real-time error messages
- Required field indicators
- Cancel & Submit buttons

### **Delete Confirmation Dialog**
- Warning icon
- Room name display
- Confirm & Cancel buttons
- Danger styling

## 📋 Validation Rules

### **Create/Update:**
- **name:** Required, string, max 255 chars
- **capacity:** Required, integer, min 1, max 1000
- **facilities:** Required, string, max 1000 chars
- **status:** Required, enum (available|booked|maintenance)
- **description:** Optional, string, max 2000 chars
- **image:** Optional, string, max 255 chars

### **Error Messages (Bahasa Indonesia):**
- "Nama ruangan wajib diisi."
- "Kapasitas wajib diisi."
- "Kapasitas minimal 1 orang."
- "Kapasitas maksimal 1000 orang."
- "Fasilitas wajib diisi."
- "Status wajib dipilih."

## 🧪 Testing

### **Test 1: Create Room**
```bash
# Login sebagai admin
# Navigate ke /admin/rooms
# Click "Tambah Ruangan"
# Fill form:
  - Name: "Ruang Test"
  - Capacity: 15
  - Facilities: "Projector, AC"
  - Status: "Available"
# Click "Simpan Ruangan"
# Expected: Success toast, room appears in list
```

### **Test 2: Update Room**
```bash
# Click "Edit" on any room
# Change name to "Ruang Test Updated"
# Click "Simpan Perubahan"
# Expected: Success toast, room updated
```

### **Test 3: Delete Room**
```bash
# Click "Hapus" on any room
# Confirm in dialog
# Expected: Success toast, room removed
```

### **Test 4: Toggle Status**
```bash
# Click "Maintenance" on available room
# Expected: Status changes to maintenance, success toast
# Click "Aktifkan" on maintenance room
# Expected: Status changes to available, success toast
```

### **Test 5: Validation**
```bash
# Try to submit empty form
# Expected: Validation errors appear
# Try capacity = 0 or > 1000
# Expected: Validation error
```

## 📊 Sample Data

Seeder sudah membuat 6 sample rooms:
1. **Ruang Meeting A** - 10 capacity, Available
2. **Ruang Meeting B** - 8 capacity, Available
3. **Ruang Meeting C** - 15 capacity, Available
4. **Ruang Meeting D** - 20 capacity, Available
5. **Ruang Training** - 30 capacity, Available
6. **Ruang Rapat Kecil** - 5 capacity, Maintenance

## 🚀 Setup

### **1. Run Migration:**
```bash
php artisan migrate
```

### **2. Seed Sample Data:**
```bash
php artisan db:seed --class=RoomSeeder
```

### **3. Access:**
```
URL: http://localhost:8000/admin/rooms
Login: admin@kantor.com / Secret123
```

## 🎯 Features

### **Responsive Design:**
- ✅ Mobile-friendly grid (1 column)
- ✅ Tablet-friendly grid (2 columns)
- ✅ Desktop-friendly grid (3 columns)
- ✅ Responsive modals
- ✅ Touch-friendly buttons

### **Animations:**
- ✅ Scale-in animations
- ✅ Hover effects
- ✅ Button click animations
- ✅ Toast slide-in
- ✅ Modal animations

### **User Experience:**
- ✅ Loading states
- ✅ Error handling
- ✅ Success feedback
- ✅ Confirmation dialogs
- ✅ Form validation
- ✅ Auto-close modals on success

## 🔒 Security

- ✅ Admin-only access (middleware protection)
- ✅ CSRF protection
- ✅ Input validation
- ✅ SQL injection protection (Eloquent ORM)
- ✅ XSS protection (Inertia.js)

## 🐛 Troubleshooting

### **Issue: Rooms tidak muncul**
**Solution:**
```bash
php artisan db:seed --class=RoomSeeder
```

### **Issue: Validation errors tidak muncul**
**Check:**
1. ✅ Form fields have `name` attributes
2. ✅ Form has `onSubmit` handler
3. ✅ Errors passed from backend
4. ✅ Error display component exists

### **Issue: Delete tidak bekerja**
**Check:**
1. ✅ Route registered correctly
2. ✅ CSRF token included
3. ✅ Room exists in database
4. ✅ No foreign key constraints

### **Issue: Status toggle tidak bekerja**
**Check:**
1. ✅ Route: `POST /admin/rooms/{room}/status`
2. ✅ Controller method exists
3. ✅ Status enum values correct

## 📝 Code Examples

### **Create Room (Frontend):**
```tsx
const handleAddRoom = (e: FormEvent) => {
    e.preventDefault();
    router.post('/admin/rooms', {
        name: formData.name,
        capacity: parseInt(formData.capacity),
        facilities: formData.facilities,
        status: formData.status,
        description: formData.description,
    }, {
        onSuccess: () => {
            setShowAddModal(false);
            resetForm();
        },
    });
};
```

### **Update Room (Backend):**
```php
public function update(UpdateRoomRequest $request, Room $room): RedirectResponse
{
    try {
        $room->update($request->validated());
        return redirect()
            ->route('admin.rooms')
            ->with('success', 'Ruangan berhasil diupdate!');
    } catch (\Exception $e) {
        return redirect()
            ->back()
            ->with('error', 'Gagal mengupdate ruangan: ' . $e->getMessage())
            ->withInput();
    }
}
```

## ✅ Checklist

- [x] Migration created
- [x] Model created
- [x] Controller created
- [x] Form requests created
- [x] Routes registered
- [x] Frontend page updated
- [x] Validation implemented
- [x] Error handling
- [x] Success notifications
- [x] Delete confirmation
- [x] Status toggle
- [x] Seeder created
- [x] Responsive design
- [x] Animations
- [x] Documentation

## 🎉 Status

**✅ FULLY FUNCTIONAL!**

- 🏢 Room CRUD complete
- 🎨 Beautiful UI
- 📱 Mobile responsive
- ✨ Smooth animations
- 🔒 Secure & validated
- 📊 Sample data ready

---

**CRUD Kelola Ruangan siap digunakan!** 🚀

Silakan test dengan login sebagai admin dan akses `/admin/rooms`.

