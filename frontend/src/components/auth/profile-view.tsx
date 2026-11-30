"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  DoorOpen,
  History,
  KeyRound,
  Mail,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { FormField, inputClassName } from "@/components/ui/form-field";
import { toast } from "@/components/ui/toast";
import { customerProfileSchema, type CustomerProfileValues } from "@/lib/auth-validation";
import { LatestRequestGate } from "@/lib/latest-request";
import { apiErrorMessage, applyZodIssues, formatDateDDMMYYYY } from "@/lib/sh09-validation";
import { apiClient, getAccessToken } from "@/services/apiClient";
import { useAuthStore } from "@/stores/auth-store";
import type { DatPhong, KhachHang, TaiKhoan, VaiTroTaiKhoan } from "@/types/sweethome";

const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const ROLE_LABELS: Record<VaiTroTaiKhoan, string> = {
  ADMIN: "Chủ homestay (ADMIN)",
  STAFF: "Nhân viên lễ tân (STAFF)",
  CUSTOMER: "Khách hàng (CUSTOMER)",
};

export function ProfileView() {
  const storeUser = useAuthStore((state) => state.user);
  const storeToken = useAuthStore((state) => state.token);
  const setSession = useAuthStore((state) => state.setSession);

  const [account, setAccount] = useState<TaiKhoan | null>(storeUser);
  const [customer, setCustomer] = useState<KhachHang | null>(storeUser?.khachHang ?? null);
  const [history, setHistory] = useState<DatPhong[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const requestGate = useRef(new LatestRequestGate());

  const form = useForm<CustomerProfileValues>({
    defaultValues: {
      hoTen: storeUser?.khachHang?.hoTen ?? "",
      soDienThoai: storeUser?.khachHang?.soDienThoai ?? "",
      email: storeUser?.khachHang?.email ?? "",
    },
  });
  const resetForm = form.reset;
  const errors = form.formState.errors;

  const loadAccountData = useCallback(
    async (manual = false) => {
      const requestId = requestGate.current.begin();
      setLoading(true);
      setLoadError(null);
      setProfileError(null);
      setHistoryError(null);

      try {
        const meRes = await apiClient.getMe();
        if (!requestGate.current.isCurrent(requestId)) return;

        const me = meRes.data;
        setAccount(me);
        setSession(me, getAccessToken() ?? storeToken ?? "");

        if (me.vaiTro === "CUSTOMER") {
          const [profileResult, historyResult] = await Promise.allSettled([
            apiClient.getCustomerProfile(),
            apiClient.getMyHistory(),
          ]);

          if (!requestGate.current.isCurrent(requestId)) return;

          if (profileResult.status === "fulfilled") {
            const kh = profileResult.value.data;
            setCustomer(kh);
            resetForm({
              hoTen: kh.hoTen,
              soDienThoai: kh.soDienThoai,
              email: kh.email,
            });
          } else {
            const fallbackKh = me.khachHang ?? null;
            setCustomer(fallbackKh);
            if (fallbackKh) {
              resetForm({
                hoTen: fallbackKh.hoTen,
                soDienThoai: fallbackKh.soDienThoai,
                email: fallbackKh.email,
              });
            }
            setProfileError(apiErrorMessage(profileResult.reason));
          }

          if (historyResult.status === "fulfilled") {
            setHistory(historyResult.value.data);
          } else {
            setHistory([]);
            setHistoryError(apiErrorMessage(historyResult.reason));
          }
        } else {
          setCustomer(me.khachHang ?? null);
          setHistory([]);
        }

        if (manual) {
          toast.success("Đã cập nhật thông tin tài khoản mới nhất.", "Làm mới thành công");
        }
      } catch (error) {
        if (!requestGate.current.isCurrent(requestId)) return;
        const message = apiErrorMessage(error);
        setLoadError(message);
        if (manual) {
          toast.error(message, "Không thể làm mới tài khoản");
        }
      } finally {
        if (requestGate.current.isCurrent(requestId)) {
          setLoading(false);
        }
      }
    },
    [resetForm, setSession, storeToken],
  );

  useEffect(() => {
    void loadAccountData(false);
  }, [loadAccountData]);

  const submitProfile = form.handleSubmit(async (values) => {
    form.clearErrors();
    setSaveError(null);
    setSaveSuccess(null);

    const parsed = customerProfileSchema.safeParse(values);
    if (!parsed.success) {
      applyZodIssues(form, parsed.error.issues);
      return;
    }

    try {
      const response = await apiClient.updateCustomerProfile(parsed.data);
      const updatedCustomer = response.data;
      setCustomer(updatedCustomer);
      resetForm({
        hoTen: updatedCustomer.hoTen,
        soDienThoai: updatedCustomer.soDienThoai,
        email: updatedCustomer.email,
      });

      if (account) {
        const updatedAccount: TaiKhoan = { ...account, khachHang: updatedCustomer };
        setAccount(updatedAccount);
        setSession(updatedAccount, getAccessToken() ?? storeToken ?? "");
      }

      const msg = response.message || "Đã cập nhật hồ sơ khách hàng thành công.";
      setSaveSuccess(msg);
      toast.success(msg, "Cập nhật hồ sơ");
    } catch (error) {
      const message = apiErrorMessage(error);
      setSaveError(message);
      toast.error(message, "Cập nhật thất bại");
    }
  });

  const activeAccount = account ?? storeUser;
  const changePasswordHref =
    activeAccount?.vaiTro === "ADMIN"
      ? "/admin/change-password"
      : activeAccount?.vaiTro === "STAFF"
        ? "/staff/change-password"
        : "/change-password";
  const managementHref =
    activeAccount?.vaiTro === "ADMIN"
      ? { href: "/admin", label: "Về trang quản trị" }
      : activeAccount?.vaiTro === "STAFF"
        ? { href: "/staff/rooms", label: "Về bảng làm việc lễ tân" }
        : null;

  return (
    <section className="mx-auto max-w-[1120px] space-y-8 px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#065F46]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>UC0.3 · Hồ sơ tài khoản</span>
          </span>
          <h1 className="mt-2.5 text-[28px] font-bold tracking-tight text-slate-900">
            Thông tin tài khoản
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Xem thông tin tài khoản đăng nhập, cập nhật hồ sơ liên hệ và theo dõi lịch sử đặt phòng của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAccountData(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 text-[#065F46] ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{loading ? "Đang tải…" : "Làm mới"}</span>
          </button>

          <Link
            href={changePasswordHref}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4 text-[#065F46]" aria-hidden="true" />
            <span>Đổi mật khẩu</span>
          </Link>

          {managementHref ? (
            <Link
              href={managementHref.href}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#065F46] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
            >
              <span>{managementHref.label}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {loadError ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          <p className="font-semibold text-rose-900">Không tải được thông tin tài khoản</p>
          <p className="mt-1">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadAccountData(true)}
            className="mt-4 rounded-lg border border-rose-300 bg-white px-4 py-2 font-medium text-rose-900 hover:bg-rose-100"
          >
            Thử lại
          </button>
        </div>
      ) : null}

      {loading && !activeAccount ? (
        <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
          Đang tải thông tin tài khoản…
        </div>
      ) : activeAccount ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Account Summary (GET /api/auth/me) */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <BadgeCheck className="h-5 w-5 text-[#065F46]" aria-hidden="true" />
                <span>Tài khoản hệ thống</span>
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  activeAccount.trangThai === "ACTIVE"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {activeAccount.trangThai === "ACTIVE" ? "Đang hoạt động" : "Đã khóa"}
              </span>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Mã tài khoản</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900">
                  {activeAccount.maTaiKhoan}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Tên đăng nhập</dt>
                <dd className="font-mono font-semibold text-[#065F46]">{activeAccount.username}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Vai trò</dt>
                <dd className="font-semibold text-slate-900">{ROLE_LABELS[activeAccount.vaiTro]}</dd>
              </div>
              {customer ? (
                <>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500">Mã khách hàng</dt>
                    <dd className="font-mono text-xs font-semibold text-slate-900">
                      {customer.maKH}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500">Số CCCD</dt>
                    <dd className="font-mono font-medium text-slate-900">
                      {customer.soCCCD || "Chưa cập nhật (nhập khi Check-in)"}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
          </article>

          {/* Customer Profile Form (GET/PUT /api/customers/profile) */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <User className="h-5 w-5 text-[#065F46]" aria-hidden="true" />
                <span>
                  {activeAccount.vaiTro === "CUSTOMER"
                    ? "Hồ sơ khách hàng"
                    : "Thông tin định danh nội bộ"}
                </span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {activeAccount.vaiTro === "CUSTOMER"
                  ? "Thông tin này được tự động điền khi bạn đặt phòng trực tuyến tại SweetHome."
                  : "Tài khoản vận hành nội bộ không sử dụng hồ sơ khách hàng đặt phòng."}
              </p>
            </div>

            {activeAccount.vaiTro !== "CUSTOMER" ? (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                Bạn đang đăng nhập với quyền <strong>{ROLE_LABELS[activeAccount.vaiTro]}</strong>. Để
                cập nhật mật khẩu, chọn <strong>Đổi mật khẩu</strong> hoặc quay lại khu vực làm việc.
              </div>
            ) : (
              <form onSubmit={submitProfile} noValidate className="mt-5 space-y-4">
                {profileError ? (
                  <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    Không tải được đầy đủ hồ sơ từ máy chủ ({profileError}). Đang hiển thị thông tin phiên hiện tại.
                  </p>
                ) : null}

                <FormField id="hoTen" label="Họ và tên *" error={errors.hoTen?.message}>
                  <span className="relative block">
                    <User
                      className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="hoTen"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.hoTen)}
                      aria-describedby={errors.hoTen ? "hoTen-error" : undefined}
                      className={`${inputClassName} h-11 rounded-lg border-slate-200 bg-[#FAF9F6] pl-10 focus:bg-white`}
                      placeholder="Nguyễn Minh Anh"
                      {...form.register("hoTen")}
                    />
                  </span>
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="soDienThoai"
                    label="Số điện thoại *"
                    error={errors.soDienThoai?.message}
                    hint="10 chữ số, bắt đầu bằng 0."
                  >
                    <span className="relative block">
                      <Phone
                        className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="soDienThoai"
                        inputMode="numeric"
                        autoComplete="tel"
                        aria-invalid={Boolean(errors.soDienThoai)}
                        aria-describedby={errors.soDienThoai ? "soDienThoai-error" : "soDienThoai-hint"}
                        className={`${inputClassName} h-11 rounded-lg border-slate-200 bg-[#FAF9F6] pl-10 font-mono focus:bg-white`}
                        placeholder="0901234567"
                        {...form.register("soDienThoai")}
                      />
                    </span>
                  </FormField>

                  <FormField id="email" label="Email *" error={errors.email?.message}>
                    <span className="relative block">
                      <Mail
                        className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        className={`${inputClassName} h-11 rounded-lg border-slate-200 bg-[#FAF9F6] pl-10 focus:bg-white`}
                        placeholder="minhanh@gmail.com"
                        {...form.register("email")}
                      />
                    </span>
                  </FormField>
                </div>

                {saveError ? (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                    {saveError}
                  </p>
                ) : null}

                {saveSuccess ? (
                  <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#065F46]" aria-hidden="true" />
                    <span>{saveSuccess}</span>
                  </p>
                ) : null}

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#065F46] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{form.formState.isSubmitting ? "Đang lưu…" : "Lưu thay đổi hồ sơ"}</span>
                  </button>
                </div>
              </form>
            )}
          </article>
        </div>
      ) : null}

      {/* Customer Booking History (GET /api/bookings/my-history) */}
      {activeAccount?.vaiTro === "CUSTOMER" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <History className="h-5 w-5 text-[#065F46]" aria-hidden="true" />
                <span>Lịch sử đặt phòng của tôi</span>
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Các đơn đặt phòng được liên kết với hồ sơ thành viên của bạn.
              </p>
            </div>
            <Link
              href="/booking/lookup"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:underline"
            >
              <span>Tra cứu hoặc hủy đơn</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {historyError ? (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
              Không tải được lịch sử đặt phòng: {historyError}
            </div>
          ) : loading ? (
            <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              Đang tải lịch sử đặt phòng…
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-10 text-center">
              <p className="text-sm text-slate-600">Bạn chưa có đơn đặt phòng nào gắn với tài khoản này.</p>
              <Link
                href="/"
                className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#065F46] px-4 text-sm font-semibold text-white hover:bg-emerald-900"
              >
                <span>Tìm phòng ngay</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((booking) => (
                <article
                  key={booking.maDatPhong}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-mono text-sm font-bold text-[#065F46]">
                        Đơn {booking.maDatPhong}
                      </h3>
                      {booking.ngayDat ? (
                        <span className="text-xs text-slate-500">
                          Đặt ngày {formatDateDDMMYYYY(booking.ngayDat)}
                        </span>
                      ) : null}
                    </div>
                    <StatusBadge status={booking.trangThai} />
                  </div>

                  <div className="my-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <DoorOpen className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
                        Phòng
                      </p>
                      <p className="font-semibold text-slate-900">
                        {booking.phong?.soPhong ? `Phòng ${booking.phong.soPhong}` : booking.maPhong}
                        {booking.phong?.loaiPhong?.tenLoaiPhong
                          ? ` · ${booking.phong.loaiPhong.tenLoaiPhong}`
                          : ""}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
                        Lịch trình
                      </p>
                      <p className="font-medium text-slate-900">
                        {formatDateDDMMYYYY(booking.ngayNhan)} – {formatDateDDMMYYYY(booking.ngayTra)}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <Users className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
                        Số khách
                      </p>
                      <p className="font-medium text-slate-900">{booking.soKhach} khách</p>
                    </div>

                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <CreditCard className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
                        Tổng tiền · Cọc
                      </p>
                      <p className="font-bold tabular-nums text-[#065F46]">
                        {currency.format(booking.tongTienDuKien)}
                      </p>
                      <p className="text-xs font-medium tabular-nums text-slate-600">
                        Cọc: {currency.format(booking.tienCoc)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-3">
                    <Link
                      href={`/booking/${encodeURIComponent(booking.maDatPhong)}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100"
                    >
                      <span>Xem phiếu xác nhận</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </section>
  );
}
