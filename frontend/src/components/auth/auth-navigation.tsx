"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { User } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { apiClient, ApiError, getAccessToken } from "@/services/apiClient";
import { LogoutButton } from "@/components/auth/logout-button";
import { toast } from "@/components/ui/toast";

export function AuthNavigation() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const restore = useAuthStore((state) => state.restore);
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    if (status === "unknown") void restore();
  }, [restore, status]);

  async function handleOpenProfile() {
    if (loadingProfile) return;
    setLoadingProfile(true);
    try {
      const response = await apiClient.getMe();
      setSession(response.data, getAccessToken() ?? token ?? "");
      router.push("/profile");
    } catch (error) {
      if (error instanceof ApiError && (error.statusCode === 401 || error.statusCode === 403)) {
        clearSession();
        toast.error(error.message, "Phiên đăng nhập không hợp lệ");
        router.push("/login?next=%2Fprofile");
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Không thể tải thông tin tài khoản.",
        "Lỗi tải hồ sơ",
      );
      router.push("/profile");
    } finally {
      setLoadingProfile(false);
    }
  }

  if (status === "authenticated" && user) {
    const changePasswordHref =
      user.vaiTro === "ADMIN"
        ? "/admin/change-password"
        : user.vaiTro === "STAFF"
          ? "/staff/change-password"
          : "/change-password";
    const displayName = user.khachHang?.hoTen ?? user.username;
    const isProfilePage = pathname.startsWith("/profile");

    return (
      <div className="flex items-center gap-2.5 text-sm sm:gap-3">
        <button
          type="button"
          onClick={() => void handleOpenProfile()}
          disabled={loadingProfile}
          aria-current={isProfilePage ? "page" : undefined}
          title="Xem thông tin tài khoản"
          className={[
            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] disabled:opacity-60 sm:px-3",
            isProfilePage
              ? "border-[#065F46] bg-emerald-50 text-[#065F46]"
              : "border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/70 hover:text-[#065F46]",
          ].join(" ")}
        >
          <User className="h-4 w-4 shrink-0 text-[#065F46]" aria-hidden="true" />
          <span className="hidden text-slate-500 sm:inline">Xin chào,</span>
          <span className="max-w-[130px] truncate font-semibold sm:max-w-[180px]">
            {loadingProfile ? "Đang tải…" : displayName}
          </span>
        </button>
        <Link href={changePasswordHref} className="rounded-md border px-3 py-2 font-medium hover:bg-muted">
          Đổi mật khẩu
        </Link>
        <LogoutButton />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <Link href="/login" className="font-medium text-slate-700 transition-colors hover:text-[#065F46]">
        Đăng nhập
      </Link>
      <Link
        href="/register"
        className="inline-flex h-9 items-center justify-center rounded-lg bg-[#065F46] px-4 font-medium text-white shadow-sm transition-colors hover:bg-emerald-900"
      >
        Đăng ký
      </Link>
    </div>
  );
}
