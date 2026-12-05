"use client";

import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, subtitle, actions }: {
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p className="page-subtitle">{subtitle}</p></div>
      {actions && <div className="head-actions">{actions}</div>}
    </div>
  );
}

export function StatusPill({ value }: { value: string }) {
  const className = value.toLowerCase().replaceAll(" ", "-");
  return <span className={`status status-${className}`}>{value}</span>;
}

export function PriorityLabel({ value }: { value: string }) {
  return <span className="priority"><i className={`priority-mark ${value.toLowerCase()}`} />{value}</span>;
}

export function Modal({ title, onClose, children, wide = false }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal" style={wide ? { width: "min(680px, 100%)" } : undefined} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-button" style={{ color: "#637680" }} onClick={onClose} aria-label="Close dialog">×</button></div>
        <div className="modal-content">{children}</div>
      </section>
    </div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><strong>{title}</strong><p>{detail}</p></div>;
}

export function LoadingState({ label = "Loading records…" }: { label?: string }) {
  return <div className="loading-box"><div style={{ display: "flex", alignItems: "center", gap: 9 }}><span className="spinner" />{label}</div></div>;
}

export function ErrorBanner({ message }: { message: string }) {
  return <div className="error-banner" role="alert">{message}</div>;
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? `Request failed (${response.status})`);
  return result as T;
}

export const dateLabel = (value?: string | Date | null) => value
  ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value))
  : "—";

export const dateTimeLabel = (value?: string | Date | null) => value
  ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value))
  : "—";
