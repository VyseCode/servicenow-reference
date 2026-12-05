"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { section: "Workspace", items: [
    { href: "/", label: "Overview", icon: "◫" },
    { href: "/incidents", label: "Incidents", icon: "◉", count: "12" },
    { href: "/requests", label: "My approvals", icon: "✓", count: "3" },
  ] },
  { section: "Services", items: [
    { href: "/catalog", label: "Service catalog", icon: "▦" },
    { href: "/changes", label: "Change calendar", icon: "▤" },
  ] },
  { section: "Configuration", items: [
    { href: "/cmdb", label: "Configuration items", icon: "▣" },
  ] },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Northstar Service Desk home">
          <span className="brand-mark">n.</span>
          <span className="brand-text"><span className="brand-name">Northstar</span><span className="demo-tag">LOCAL DEMO</span></span>
        </Link>
        <label className="top-search" aria-label="Search">
          <span aria-hidden="true">⌕</span>
          <input placeholder="Search records, services, and assets" />
          <span aria-hidden="true">⌘K</span>
        </label>
        <div className="top-actions">
          <button className="icon-button" aria-label="Help">?</button>
          <button className="icon-button" aria-label="Notifications">♧</button>
          <span className="avatar">JD</span>
          <span className="top-user">Jordan Davis</span>
        </div>
      </header>
      <aside className="sidebar">
        {navigation.map((group) => (
          <div key={group.section}>
            <div className="nav-caption">{group.section}</div>
            {group.items.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link className={`nav-link${active ? " active" : ""}`} href={item.href} key={item.href}>
                  <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                  {item.count && <span className="nav-count">{item.count}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="side-footer">
          <strong>IT Service Workspace</strong><br />
          Demo instance · v1.0<br />
          Local data only
        </div>
      </aside>
      <main className="main-area">{children}</main>
    </div>
  );
}
