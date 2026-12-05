"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const navigation = [
  { section: "Workspace", items: [
    { href: "/", label: "Overview", icon: "◫" },
    { href: "/incidents", label: "Incidents", icon: "◉" },
    { href: "/requests", label: "Requests & approvals", icon: "✓" },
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
  const router = useRouter();
  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const searchPages = [
    { href: "/incidents", label: "Incidents", icon: "◉" },
    { href: "/requests", label: "Requests & approvals", icon: "✓" },
    { href: "/catalog", label: "Service catalog", icon: "▦" },
    { href: "/changes", label: "Change calendar", icon: "▤" },
    { href: "/cmdb", label: "Configuration items", icon: "▣" },
  ];
  const submitSearch = (href = "/incidents") => {
    const query = searchText.trim();
    setSearchOpen(false);
    if (query) router.push(`${href}?q=${encodeURIComponent(query)}`);
  };
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Northstar Service Desk home">
          <span className="brand-mark">n.</span>
          <span className="brand-text"><span className="brand-name">Northstar</span><span className="demo-tag">LOCAL DEMO</span></span>
        </Link>
        <div className="global-search">
          <label className="top-search" aria-label="Search">
            <span aria-hidden="true">⌕</span>
            <input
              placeholder="Search records, services, and assets"
              value={searchText}
              onChange={(event) => { setSearchText(event.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => { if (event.key === "Enter") submitSearch(); if (event.key === "Escape") setSearchOpen(false); }}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchOpen}
              aria-controls="global-search-list"
            />
            <span aria-hidden="true">↵</span>
          </label>
          {searchOpen && searchText.trim() && <div className="global-search-results">
            <div className="global-search-caption">Search “{searchText.trim()}” in</div>
            <div role="listbox" id="global-search-list" aria-label="Search destinations">{searchPages.map((item) => <button key={item.href} role="option" aria-selected="false" onMouseDown={(event) => event.preventDefault()} onClick={() => submitSearch(item.href)}><span>{item.icon}</span>{item.label}<span className="search-arrow">→</span></button>)}</div>
          </div>}
        </div>
        <div className="top-actions">
          <div className="help-wrap">
            <button className="icon-button" aria-label="Help" aria-expanded={helpOpen} onClick={() => setHelpOpen((open) => !open)}>?</button>
            {helpOpen && <div className="help-popover"><strong>Workspace help</strong><span>Use the left navigation to manage fictional local service records.</span><Link href="/catalog" onClick={() => setHelpOpen(false)}>Browse the service catalog →</Link></div>}
          </div>
          <Link className="icon-button" href="/requests" aria-label="Notifications and approvals">♧</Link>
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
