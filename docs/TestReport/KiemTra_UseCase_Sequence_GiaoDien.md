# Báo Cáo Đối Chiếu Use Case, Sequence Diagram và Giao Diện / Mã Nguồn (SweetHome v2 — Sau cập nhật trên nhánh `tempBr`)

- **Nhánh kiểm tra:** `tempBr`
- **Phạm vi kiểm tra:**
  - **Tài liệu & Sơ đồ gốc:** [`DacTaChucNang_v2.md`](file:///d:/Documents/OOAD/SweetHome/docs/DacTaChucNang_v2.md), [`BUSINESS_RULES.md`](file:///d:/Documents/OOAD/SweetHome/docs/BUSINESS_RULES.md), [`API_CONTRACT_v1.md`](file:///d:/Documents/OOAD/SweetHome/docs/API_CONTRACT_v1.md), bộ sơ đồ Use Case [`docs/diagrams/ver2/UseCase/`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/UseCase) (`Usecase_v2_diagram.xml`, `Usecase_TongQuat_v2.xml`, `Usecase_UC0..UC6_v2.xml`), bộ sơ đồ tuần tự [`docs/diagrams/ver2/SequenceDiagrams/Sequence_Diagrams_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/SequenceDiagrams/Sequence_Diagrams_v2.xml) (`SD_DN`, `SD_DK`, `SD01`–`SD06`), và [`BaoCaoOOAD_BanChinhSua.docx`](file:///d:/Documents/OOAD/SweetHome/docs/MainReport/BaoCaoOOAD_BanChinhSua.docx) (Chương 2).
  - **Mã nguồn thực tế:** Frontend Next.js (`frontend/src/app/`, `frontend/src/components/`, `frontend/src/services/apiClient.ts`) và Backend NestJS (`backend/src/modules/`).
- **Kiểm chứng kỹ thuật sau chỉnh sửa cuối:** `typecheck`, `lint`, `check:sh18`, `check:auth-users`, `next build` (27/27 routes) đều PASS.

---

## 1. Tóm Tắt Kết Quả Tổng Quan

| Hạng mục kiểm tra | Tổng số | PASS hoàn toàn | PARTIAL / Khớp có điều kiện | FAIL hoàn toàn |
| :--- | :---: | :---: | :---: | :---: |
| **Use Cases (`UC0.1` – `UC6.3`)** | 25 | 22 | 3 | 0 |
| **Sequence Diagrams (`SD_DN`, `SD_DK`, `SD01` – `SD06`)** | 8 | 7 | 1 | 0 |
| **Màn hình giao diện (`S-01` – `S-21` + `/profile`)** | 22 | — | Đã khắc phục xong `UC0.3` (`/profile` + nút tên trên navbar gọi `GET /api/auth/me`) và `UC6.3` (đổi vai trò tại `/admin/users`); còn 1 input ở `SD03` (`ghiChuCheckIn`) và giới hạn khách vãng lai ở `UC4.2`/`UC5.1` | — |

---

## 2. Phần PASS (Khớp Giữa Use Case, Sequence Diagram, Giao Diện & Backend)

### 2.1. Các Use Case đạt **PASS** (22/25 UC)

| Mã UC | Tên Use Case | Giao diện / Route (`frontend`) | Backend Endpoint & Service (`backend`) | Ghi chú đối chiếu |
| :--- | :--- | :--- | :--- | :--- |
| **UC0.1** | Đăng ký tài khoản | `/register` (`RegisterForm`) | `POST /api/auth/register` (`AuthController`, `AuthService.register`) | Form, Zod schema, hash bcrypt (12 rounds), ép `vaiTro='CUSTOMER'`, auto-login khớp `SD_DK`. |
| **UC0.2** | Đăng nhập | `/login` (`LoginForm`) | `POST /api/auth/login` (`AuthController`, `AuthService.login`) | BFF HttpOnly signed session cookie + JWT, chặn `LOCKED` (403), điều hướng theo vai trò khớp `SD_DN`. |
| **UC0.3** | Xem thông tin tài khoản | Nút tên tài khoản trên Navbar ([`auth-navigation.tsx`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/auth/auth-navigation.tsx)) → `/profile` ([`profile-view.tsx`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/auth/profile-view.tsx)) | `GET /api/auth/me`, `GET/PUT /api/customers/profile`, `GET /api/bookings/my-history` | **Đã fix PASS:** Nhấn nút tên gọi `apiClient.getMe()` (`GET /api/auth/me`) rồi mở `/profile` hiển thị `TaiKhoan`, cập nhật hồ sơ `KhachHang` và xem lịch sử đặt phòng. *(Xem ghi chú nhỏ cho `ManagementSidebar` ở Mục 3.4)*. |
| **UC0.4** | Đổi mật khẩu | `/change-password`, `/staff/change-password`, `/admin/change-password` (`ChangePasswordForm`) | `PATCH /api/auth/change-password` (`AuthController`, `AuthService.changePassword`) | Giao diện cho cả 3 vai trò, kiểm tra mật khẩu cũ và mật khẩu mới khác mật khẩu cũ. |
| **UC1.1** | Quản lý thông tin Homestay | `/admin/homestay` (`HomestayManagement`) | `GET /api/homestay`, `PUT /api/homestay` (`@Roles('ADMIN')`) | Đọc/cập nhật đầy đủ tên, địa chỉ, hotline, email, quy định chung. |
| **UC1.2** | Quản lý loại phòng & tiện nghi | `/admin/room-types` (`RoomTypeManagement`), `/admin/amenities` (`AmenityManagement`) | CRUD `/api/room-types`, `/api/amenities` (`@Roles('ADMIN')`) | Khai báo hạng phòng, sức chứa, giá ngày thường/cuối tuần và danh mục tiện nghi. |
| **UC1.3** | Quản lý phòng & thiết lập bảng giá | `/admin/rooms` (`RoomManagement`) | CRUD `/api/rooms` (`@Roles('ADMIN')`, `RoomsService`) | Tạo/sửa/xóa phòng, gán `maLoaiPhong` & `maTienNghis`, giữ `soPhong` duy nhất, mặc định `TRONG`. |
| **UC1.4** | Cập nhật trạng thái phòng | `/staff/rooms` (`RoomStatusBoard`) | `PATCH /api/rooms/:id/status` (`@Roles('STAFF', 'ADMIN')`) | Nhóm tầng, 5 trạng thái, khóa chuyển thủ công khi `DA_DAT` / `DANG_SU_DUNG`, kiểm tra booking trước khi `BAO_TRI`. |
| **UC2.1** | Tra cứu & xem phòng trống | `/` (`SearchExperience`), `/rooms/[maPhong]` (`RoomDetail`) | `GET /api/rooms/available`, `GET /api/rooms/:id` | Lọc ngày, số khách, tiện nghi; loại trừ `BAO_TRI` & phòng trùng lịch; tính giá T2–T5 / T6–CN và cọc 30%. |
| **UC2.2** | Đặt phòng trực tuyến | `/booking` (`BookingCreate`) | `POST /api/bookings` (`BookingService.create`) | Serializable tx + `FOR UPDATE` chống overbooking (409), tạo `DatPhong (CHO_COC)` và mở ngay `DepositDialog` (`<<include>>` UC2.3). |
| **UC2.3** | Thanh toán đặt cọc online | `DepositDialog` (trên `/booking` & `/booking/[maDatPhong]`) | `POST /api/payments/create-qr`, `POST /api/payments/webhook` | Tạo VietQR 30%, xác thực `x-webhook-secret`, idempotency, cập nhật `DA_XAC_NHAN` & `Phong = DA_DAT`. |
| **UC2.4** | Tra cứu đơn đặt phòng | `/booking/lookup` (`BookingLookup`), `/booking/[maDatPhong]` (`BookingReceipt`), `/profile` (`ProfileView`) | `GET /api/bookings/lookup`, `GET /api/bookings/:id`, `GET /api/bookings/my-history` | **Đã bổ sung đầy đủ:** Tra cứu theo mã đơn hoặc SĐT trên `/booking/lookup` và xem lịch sử đơn cá nhân (`my-history`) trên `/profile`. |
| **UC2.5** | Yêu cầu hủy đặt & hoàn cọc | Modal hủy đơn trên `/booking/lookup` (`BookingLookup`) | `GET /api/bookings/:id/refund-preview`, `POST /api/bookings/:id/cancel` | Chính sách 100% / 50% / 0% theo mốc 14:00 (UTC+7), 2 transactions an toàn khi 503, mở lại phòng `TRONG`. |
| **UC3.2** | Ghi nhận dịch vụ phát sinh & phụ thu | `/staff/services` (`StayServices`) | `GET/POST/DELETE /api/stays/:bookingId/services` (`@Roles('STAFF', 'ADMIN')`) | Chỉ chọn đơn `DANG_LUU_TRU`, khóa `DatPhong FOR UPDATE` & `DichVu FOR SHARE`, đồng bộ hóa đơn nháp. |
| **UC3.3** | Tiếp nhận Check-out (Trả phòng) | `/staff/check-out` (`CheckOut`) | `POST /api/stays/:bookingId/check-out-invoice`, `POST /api/invoices/:id/pay` | Nhập phụ phí (>= 0), lập hóa đơn, thanh toán xong chuyển `DatPhong = HOAN_TAT` và `Phong = CHO_DON_DEP`. |
| **UC3.4** | Xác nhận hoàn tất dọn phòng | `/staff/check-out` (`CheckOut`) & `/staff/rooms` (`RoomStatusBoard`) | `POST /api/rooms/:id/complete-cleaning` (`@Roles('STAFF', 'ADMIN')`) | Chuyển phòng từ `CHO_DON_DEP` về `TRONG`. |
| **UC4.1** | Lập hóa đơn quyết toán | `/staff/check-out` (`CheckOut`) | `POST /api/stays/:bookingId/check-out-invoice` (`BillingPaymentService`) | Công thức `max(0, tienPhong + tienDichVu + phuPhi - tienCocDaTra)`, trạng thái `CHUA_THANH_TOAN`. |
| **UC4.3** | Quản lý danh mục dịch vụ & đơn giá | `/admin/services` (`ServiceManagement`) | CRUD `/api/services` (`@Roles('ADMIN')`) | Thêm/sửa/xóa dịch vụ, chặn xóa (409) nếu đã có `SuDungDichVu`. |
| **UC5.2** | Phản hồi đánh giá của khách | `/admin/reviews` (`Reviews` `admin={true}`) | `PATCH /api/reviews/:id/reply` (`@Roles('ADMIN')`) | Admin xem/lọc sao, nhập `phanHoiHost`, hiển thị công khai trên `/reviews` và `/rooms/[maPhong]`. |
| **UC6.1** | Thống kê doanh thu theo thời gian | `/admin`, `/admin/dashboard` (`DashboardStats`) | `GET /api/reports/revenue` (`@Roles('ADMIN')`) | Lọc ngày, `groupBy` (`day`/`week`/`month`/`year`), bóc tách `tienPhong`, `tienDichVu`, `phuPhi` từ hóa đơn `DA_THANH_TOAN`. |
| **UC6.2** | Báo cáo tỷ lệ lấp đầy phòng | `/admin`, `/admin/dashboard` (`DashboardStats`) | `GET /api/reports/occupancy` (`@Roles('ADMIN')`) | Tính công suất từng phòng & toàn homestay từ đơn `DANG_LUU_TRU` & `HOAN_TAT`, thống kê 5 trạng thái phòng. |
| **UC6.3** | Quản lý tài khoản & phân quyền | `/admin/users` ([`user-management.tsx`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/admin/user-management.tsx)) | `GET/POST /api/users`, `PATCH /api/users/:id/status`, `PATCH /api/users/:id/role` (`@Roles('ADMIN')`) | **Đã fix PASS:** Đủ 4 chức năng: xem/lọc danh sách, cấp tài khoản `STAFF`/`ADMIN`, khóa/mở khóa (`ACTIVE`/`LOCKED`), và đổi vai trò (`ADMIN`/`STAFF`/`CUSTOMER`) kèm chặn tự khóa/tự hạ quyền. |

### 2.2. Các Sequence Diagram đạt **PASS** (7/8 SD)

| Mã SD | Tên kịch bản tuần tự | Mức độ khớp | Chi tiết kiểm chứng |
| :--- | :--- | :---: | :--- |
| **SD_DN** | Đăng nhập hệ thống | **PASS** | Đủ 15 bước: `LoginForm` validate `loginSchema` → `POST /api/auth/login` → `AuthService` bcrypt compare → `401` / `403 LOCKED` → JWT + session cookie + redirect theo vai trò. |
| **SD_DK** | Đăng ký tài khoản | **PASS** | Đủ 16 bước: `RegisterForm` validate `registerSchema` → `POST /api/auth/register` → bcrypt 12 → tạo `TaiKhoan` (`CUSTOMER`, `ACTIVE`) + `KhachHang` → `409` nếu trùng → trả JWT & auto-login. |
| **SD01** | Đặt phòng trực tuyến & Cọc QR | **PASS** | Đủ 36 bước: Tìm phòng trống (`GET /api/rooms/available`) → Tạo đơn (`POST /api/bookings` Serializable + `FOR UPDATE`) → `DepositDialog` VietQR → Webhook (`POST /api/payments/webhook` + idempotency) → `DA_XAC_NHAN` & `DA_DAT`. |
| **SD02** | Hủy đặt phòng & Hoàn cọc | **PASS** | Đủ 28 bước: `lookup` → `refund-preview` → `cancel` (Tx1 tạo `HoanCoc DANG_XU_LY` → gọi `hoanTien`, nếu lỗi giữ `503` cho phép thử lại → Tx2 cập nhật `DA_HUY`, `THANH_CONG`, mở phòng `TRONG`). |
| **SD04** | Ghi nhận dịch vụ phát sinh | **PASS** | Đủ 27 bước: Load danh sách `DANG_LUU_TRU` & menu `DichVu` → xem `GET /api/stays/:id/services` → thêm `POST /api/stays/:id/services` (`FOR UPDATE` + `FOR SHARE`, tính `thanhTien`, cập nhật tổng tạm tính). |
| **SD05** | Check-out, Hóa đơn & Dọn phòng | **PASS** | Đủ 31 bước: Lập hóa đơn (`check-out-invoice`) → Thanh toán (`invoices/:id/pay` theo thứ tự khóa `DatPhong → HoaDon → Phong`, kiểm tra lệch tiền dịch vụ `409`) → Xuất PDF (`invoices/:id/pdf`) & Dọn phòng (`complete-cleaning`). |
| **SD06** | Đánh giá & Phản hồi trải nghiệm | **PASS** | Đủ 17 bước (với khách hàng đã đăng nhập đúng chủ đơn): `BookingReview` gửi `POST /api/reviews` (chặn `403`/`400`/`409`) → `/admin/reviews` gửi `PATCH /api/reviews/:id/reply` → công khai trên `/reviews` và `/rooms/[maPhong]`. *(Xem ghi chú khách vãng lai ở Mục 3.2)*. |

---

## 3. Phần KHÔNG PASS / CHƯA KHỚP HOÀN TOÀN (Còn Tồn Tại)

### 3.1. `UC3.1` & `SD03 – Tiếp nhận Check-in` — **PARTIAL (UI thiếu ô `ghiChuCheckIn` so với SD03)**
- **Yêu cầu thiết kế:**
  - Sơ đồ [`Sequence_SD03_CheckIn_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/SequenceDiagrams/Sequence_SD03_CheckIn_v2.xml) bước 10 ghi rõ thông điệp: `POST /api/stays/:bookingId/check-in ({ soCCCD, ghiChuCheckIn })`.
  - Backend [`CheckInDto`](file:///d:/Documents/OOAD/SweetHome/backend/src/modules/stay-operations/dto/check-in.dto.ts) và [`StayService.checkIn`](file:///d:/Documents/OOAD/SweetHome/backend/src/modules/stay-operations/stay.service.ts) hỗ trợ đầy đủ cả `soCCCD` và `ghiChuCheckIn`.
- **Thực tế giao diện UI:**
  - Component [`CheckIn`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/staff/check-in.tsx) (dòng `93`, `451–473`) **chỉ có ô nhập `soCCCD`**, chưa có ô nhập `ghiChuCheckIn` và chỉ gửi `{ soCCCD: cccd }`.

---

### 3.2. `UC4.2` (Tải biên lai PDF) & `UC5.1` (Gửi đánh giá) — **PARTIAL đối với Khách vãng lai (Guest không đăng nhập)**
- **Yêu cầu thiết kế:**
  - Hệ thống cho phép khách vãng lai đặt phòng không cần đăng nhập trên `/booking`.
  - Trong [`Usecase_UC4_HoaDon_ThanhToan_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/UseCase/Usecase_UC4_HoaDon_ThanhToan_v2.xml), tác nhân `Khách hàng` nối tới `UC4.2` (xem/tải biên lai PDF).
  - Trong [`Sequence_SD06_DanhGia_PhanHoi_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/SequenceDiagrams/Sequence_SD06_DanhGia_PhanHoi_v2.xml) và [`reviews.service.ts`](file:///d:/Documents/OOAD/SweetHome/backend/src/modules/reviews/reviews.service.ts), API `POST /api/reviews` dùng `OptionalJwtAuthGuard`: cho phép đơn vãng lai chưa gắn `maTaiKhoan` gửi đánh giá theo `maDatPhong`.
- **Thực tế giao diện UI:**
  - Tại [`booking-receipt.tsx`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/booking/booking-receipt.tsx) (dòng `291`) và [`reviews.tsx`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/reviews/reviews.tsx) (dòng `109`), giao diện dùng hàm [`ownsBooking(user, booking)`](file:///d:/Documents/OOAD/SweetHome/frontend/src/lib/sh17-validation.ts#L21-L23) yêu cầu `user?.vaiTro === "CUSTOMER" && user.khachHang?.maKH === booking.maKH`.
  - **Hệ quả:**
    - Với **khách hàng đã đăng nhập `CUSTOMER`** và đặt phòng bằng đúng hồ sơ tài khoản → **PASS** (thấy cả `InvoiceReceipt` tải PDF và form `BookingReview` gửi đánh giá).
    - Với **khách vãng lai (chưa đăng nhập)** hoặc khách đã đăng nhập nhưng sửa SĐT/email khác khi đặt phòng → trên trang `/booking/[maDatPhong]` **bị ẩn hoàn toàn** cả phần hóa đơn PDF lẫn form gửi đánh giá. (Ngoài ra ở Backend, `GET /api/invoices/:id/pdf` yêu cầu `JwtAuthGuard` nên khách vãng lai cũng không tải trực tiếp PDF qua API).

---

### 3.3. Chênh lệch giữa hai bộ tài liệu đặc tả nội bộ (19 UC vs 25 UC)
- File [`DacTaChucNang_v2.md`](file:///d:/Documents/OOAD/SweetHome/docs/DacTaChucNang_v2.md) và [`Usecase_v2_diagram.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/UseCase/Usecase_v2_diagram.xml) chỉ liệt kê **19 Use Cases** (`UC1.1`–`UC6.3`) và **6 Sequence Diagrams** (`SD01`–`SD06`).
- Trong khi đó, bộ sơ đồ phân rã [`Usecase_TongQuat_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/UseCase/Usecase_TongQuat_v2.xml), [`Usecase_UC0..UC6_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/UseCase), [`Sequence_Diagrams_v2.xml`](file:///d:/Documents/OOAD/SweetHome/docs/diagrams/ver2/SequenceDiagrams/Sequence_Diagrams_v2.xml) và [`BaoCaoOOAD_BanChinhSua.docx`](file:///d:/Documents/OOAD/SweetHome/docs/MainReport/BaoCaoOOAD_BanChinhSua.docx) (Chương 2) mở rộng thành **25 Use Cases** (bổ sung `UC0.1`–`UC0.4`) và **8 Sequence Diagrams** (bổ sung `SD_DK`, `SD_DN`).

---

### 3.4. Lưu ý nhỏ bổ sung (không làm FAIL chức năng)
- **`UC0.3` tại khu vực quản trị (`STAFF`/`ADMIN`):** Trong [`management-nav-links.tsx`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/layouts/management-nav-links.tsx), sidebar quản lý hiển thị tên & vai trò và có nút `Đổi mật khẩu`, `Về trang khách` (nên Staff/Admin muốn mở `/profile` từ trang quản lý thì bấm `Về trang khách` rồi bấm nút tên trên navbar, hoặc truy cập trực tiếp `/profile`).
- **`SD05` – `ghiChuPhuPhi`:** Backend [`CreateCheckOutInvoiceDto`](file:///d:/Documents/OOAD/SweetHome/backend/src/modules/billing-payment/dto/create-check-out-invoice.dto.ts) có trường tùy chọn `ghiChuPhuPhi` (không lưu DB), còn `SD05` bước 2 và UI [`CheckOut`](file:///d:/Documents/OOAD/SweetHome/frontend/src/components/staff/check-out.tsx) đều chỉ sử dụng `phuPhi` (khớp với `SD05`).

---

## 4. Kết Luận

- **Sau khi hoàn thiện trên nhánh `tempBr`:**
  - Hai lỗi UI lớn trước đó là **`UC0.3` (Xem thông tin tài khoản)** và **`UC6.3` (Đổi vai trò tài khoản tại `/admin/users`)** đã chuyển từ **FAIL → PASS**.
  - **22/25 Use Cases** và **7/8 Sequence Diagrams** đạt **PASS hoàn toàn**.
  - Chỉ còn **3 điểm PARTIAL / khác biệt nhỏ**: thiếu ô nhập tùy chọn `ghiChuCheckIn` trên UI Check-in (`SD03` / `UC3.1`), hạn chế ẩn biên lai PDF & form đánh giá đối với khách vãng lai chưa đăng nhập (`UC4.2` / `UC5.1`), và chênh lệch số lượng UC giữa tài liệu tóm tắt cũ (`DacTaChucNang_v2.md` 19 UC) với bộ sơ đồ tách/báo cáo chính thức (25 UC).
