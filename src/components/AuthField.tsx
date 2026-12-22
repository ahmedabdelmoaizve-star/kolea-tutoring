"use client";

import type { ReactNode } from "react";

const ICONS = {
  mail: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  lock: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  ),
  user: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  ),
  school: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M3 9l9-5 9 5-9 5-9-5Z" />
      <path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
    </svg>
  ),
  year: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M4 19h16M7 16V8M12 16V5M17 16v-6" />
    </svg>
  ),
};

export type AuthIcon = keyof typeof ICONS;

export function AuthField({
  label,
  icon,
  kind = "input",
  hint,
  children,
}: {
  label: string;
  icon?: AuthIcon;
  kind?: "input" | "select";
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`auth-field ${kind === "select" ? "auth-field--select" : ""} ${icon ? "" : "auth-field--no-icon"}`}>
      {icon && <span className="auth-field-icon">{ICONS[icon]}</span>}
      <div className="auth-field-control">{children}</div>
      <label className="auth-field-label">{label}</label>
      <span className="auth-field-line" />
      {hint && <div className="auth-field-hint">{hint}</div>}
    </div>
  );
}
