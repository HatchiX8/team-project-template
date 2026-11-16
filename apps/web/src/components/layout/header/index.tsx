"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  LuBell,
  LuChevronDown,
  LuClipboardCheck,
  LuGlobe,
  LuLogOut,
  LuUserRound,
} from "react-icons/lu";

type HeaderAccount = Readonly<{
  /** 姓名（users.name），不含公司。 */
  name: string;
  /** 公司顯示名稱，與姓名組成「公司顯示名稱-姓名」。 */
  companyName: string;
  roleLabel: string;
  /** 自己的 LINE 頭像網址；未提供或載入失敗時顯示姓名首字。 */
  pictureUrl?: string;
}>;

type HeaderLabels = Readonly<{
  language: string;
  notifications: string;
  accountMenu: string;
  profile: string;
  logout: string;
}>;

type HeaderProps = Readonly<{
  title: string;
  account: HeaderAccount;
  labels: HeaderLabels;
  unreadCount?: number;
  onNotifications?: () => void;
  onProfile?: () => void;
  onLogout?: () => void;
  actions?: ReactNode;
}>;

export function Header({
  title,
  account,
  labels,
  unreadCount = 0,
  onNotifications,
  onProfile,
  onLogout,
  actions,
}: HeaderProps) {
  const [accountOpen, setAccountOpen] = useState(false);
  // 記錄載入失敗的網址；網址改變時自然重新嘗試，不需 Effect 重設。
  const [failedPictureUrl, setFailedPictureUrl] = useState<string>();
  const accountRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const count = Number.isFinite(unreadCount)
    ? Math.max(0, Math.floor(unreadCount))
    : 0;
  const initial = Array.from(account.name.trim())[0];
  const displayName = [account.companyName.trim(), account.name.trim()]
    .filter(Boolean)
    .join("-");
  const showPicture =
    !!account.pictureUrl && account.pictureUrl !== failedPictureUrl;

  // 同步文件層級的外部點擊／鍵盤事件，選單關閉與卸載時移除監聽。
  useEffect(() => {
    if (!accountOpen) return;

    panelRef.current?.focus();
    function closeOutside(event: PointerEvent | FocusEvent) {
      if (
        event.target instanceof Node &&
        !accountRef.current?.contains(event.target)
      ) {
        setAccountOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setAccountOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-divider bg-surface px-6 max-md:px-4 mobile:gap-2">
      <Link
        href="/"
        className="flex min-w-0 items-center gap-2.5 rounded-md text-lg font-bold text-primary-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring mobile:text-base"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
          <LuClipboardCheck className="size-5" aria-hidden="true" />
        </span>
        <span className="truncate">{title}</span>
      </Link>
      <div className="flex shrink-0 items-center gap-1">
        {/* 第一階段固定繁體中文，以文字呈現，不提供無作用的語言切換。 */}
        <span className="flex min-h-12 items-center gap-2 px-4 font-semibold text-text-secondary max-md:hidden">
          <LuGlobe className="size-4.5" aria-hidden="true" />
          {labels.language}
        </span>
        <button
          type="button"
          aria-label={labels.notifications}
          disabled={!onNotifications}
          onClick={onNotifications}
          className="relative flex size-12 items-center justify-center rounded-md text-text-secondary enabled:cursor-pointer enabled:hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed"
        >
          <LuBell className="size-5.5" aria-hidden="true" />
          {count > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-medium text-white"
            >
              {count > 99 ? "99+" : count}
            </span>
          )}
        </button>
        <div ref={accountRef} className="relative">
          <button
            ref={toggleRef}
            type="button"
            aria-label={labels.accountMenu}
            aria-expanded={accountOpen}
            aria-controls={panelId}
            onClick={() => setAccountOpen((open) => !open)}
            className="flex h-12 cursor-pointer items-center gap-2.5 rounded-full pr-2 pl-1.5 text-text-primary hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-200 font-bold text-primary-800"
            >
              {showPicture ? (
                <img
                  src={account.pictureUrl}
                  alt=""
                  className="size-full object-cover"
                  onError={() => setFailedPictureUrl(account.pictureUrl)}
                />
              ) : (
                initial || <LuUserRound className="size-5" />
              )}
            </span>
            <span className="flex max-w-40 flex-col items-start text-left leading-tight max-md:hidden">
              <span className="max-w-full truncate text-sm font-medium">
                {displayName}
              </span>
              <span className="max-w-full truncate text-xs text-text-secondary">
                {account.roleLabel}
              </span>
            </span>
            <LuChevronDown
              aria-hidden="true"
              className={`size-4 text-text-secondary transition-transform max-md:hidden ${accountOpen ? "rotate-180" : ""}`}
            />
          </button>
          {accountOpen && (
            <div
              ref={panelRef}
              id={panelId}
              role="group"
              aria-label={labels.accountMenu}
              tabIndex={-1}
              className="absolute top-full right-0 mt-1 w-58 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-2 shadow-xl shadow-primary-900/15 outline-none"
            >
              <div className="mb-1.5 flex flex-col gap-0.5 border-b border-divider px-3 pt-2.5 pb-3">
                <span className="truncate text-sm font-medium">
                  {displayName}
                </span>
              </div>
              <button
                type="button"
                disabled={!onProfile}
                onClick={() => {
                  setAccountOpen(false);
                  onProfile?.();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left enabled:cursor-pointer enabled:hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:text-disabled-text"
              >
                <LuUserRound className="size-4.5" aria-hidden="true" />
                {labels.profile}
              </button>
              <button
                type="button"
                disabled={!onLogout}
                onClick={() => {
                  setAccountOpen(false);
                  onLogout?.();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-danger enabled:cursor-pointer enabled:hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LuLogOut className="size-4.5" aria-hidden="true" />
                {labels.logout}
              </button>
            </div>
          )}
        </div>
        {actions}
      </div>
    </header>
  );
}
