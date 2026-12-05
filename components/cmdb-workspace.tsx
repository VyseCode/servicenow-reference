"use client";

import { useEffect, useMemo, useState } from "react";
import { dateLabel, EmptyState, ErrorBanner, fetchJson, LoadingState, Modal, PageHeader, StatusPill } from "@/components/ui";

type Asset = {
  _id: string; assetTag: string; name: string; class: string; category: string; serialNumber: string;
  assignedTo: string; location: string; status: string; manufacturer: string; model: string;
  purchaseDate?: string; warrantyUntil?: string; cost: number; department: string;
};

const classes = ["Computer", "Server", "Network device", "Mobile device", "Software"];
const statuses = ["In use", "Available", "In maintenance", "Retired"];

export function CmdbWorkspace() {
  const [records, setRecords] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState<Asset | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [edit, setEdit] = useState({ assignedTo: "", location: "", status: "", department: "" });

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) {
      const frame = window.requestAnimationFrame(() => setQuery(initialQuery));
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (classFilter !== "All") params.set("class", classFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);
      try {
        setRecords(await fetchJson<Asset[]>(`/api/assets?${params}`, { signal: controller.signal }));
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Unable to load configuration items.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 140);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, classFilter, statusFilter]);

  const openCount = useMemo(() => records.filter((asset) => asset.status === "In use").length, [records]);
  const openRecord = (asset: Asset) => {
    setFormError("");
    setEdit({ assignedTo: asset.assignedTo ?? "", location: asset.location, status: asset.status, department: asset.department });
    setSelected(asset);
  };
  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      const updated = await fetchJson<Asset>(`/api/assets/${selected._id}`, { method: "PATCH", body: JSON.stringify(edit) });
      setRecords((rows) => rows.map((row) => row._id === updated._id ? updated : row));
      setSelected(updated);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to update configuration item."); }
    finally { setSaving(false); }
  };

  return (
    <div className="page-wrap">
      <PageHeader eyebrow="Configuration management / CMDB" title="Configuration items" subtitle="Browse managed hardware, software, and infrastructure assets." actions={<span className="filter-chip">▣ Asset register · local demo</span>} />
      {error && <ErrorBanner message={error} />}
      <div className="grid grid-3" style={{ marginBottom: 14 }}>
        <article className="panel metric" style={{ "--metric-color": "#1683c5" } as React.CSSProperties}><div className="metric-label">Configuration items</div><div className="metric-value">{records.length}</div><div className="metric-note">Assets in the current view</div></article>
        <article className="panel metric" style={{ "--metric-color": "#4c9b64" } as React.CSSProperties}><div className="metric-label">In use</div><div className="metric-value">{openCount}</div><div className="metric-note">Assigned or deployed assets</div></article>
        <article className="panel metric" style={{ "--metric-color": "#d99b37" } as React.CSSProperties}><div className="metric-label">Needs attention</div><div className="metric-value">{records.filter((asset) => asset.status === "In maintenance").length}</div><div className="metric-note">Maintenance status in this view</div></article>
      </div>
      <section className="panel">
        <div className="panel-head"><span className="panel-title">Asset register</span><span className="panel-meta">{records.length} configuration items</span></div>
        <div className="toolbar">
          <div className="toolbar-left"><label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search configuration items" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search asset tag, name, assignee…" /></label><select className="select-field" aria-label="Filter by class" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option>All</option>{classes.map((value) => <option key={value}>{value}</option>)}</select><select className="select-field" aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select></div>
          <div className="toolbar-right"><span className="filter-chip">↕ Asset tag</span></div>
        </div>
        {loading ? <LoadingState label="Loading configuration items…" /> : records.length === 0 ? <EmptyState title="No assets found" detail="Try changing your filters or search terms." /> : (
          <div className="table-wrap"><table className="data-table"><thead><tr><th>Asset tag</th><th>Name</th><th>Class</th><th>Assigned to</th><th>Location</th><th>Status</th><th>Warranty end</th><th /></tr></thead>
            <tbody>{records.map((asset) => <tr key={asset._id}>
              <td><button className="table-link record-id" onClick={() => openRecord(asset)}>{asset.assetTag}</button></td><td>{asset.name}</td><td><span className="asset-type"><span className="asset-type-icon">▣</span>{asset.class}</span></td><td>{asset.assignedTo || "—"}</td><td>{asset.location}</td><td><StatusPill value={asset.status} /></td><td>{dateLabel(asset.warrantyUntil)}</td><td><button className="button button-small" onClick={() => openRecord(asset)}>Details</button></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
      <p className="footer-note">Configuration item data is fictional and persisted only in your local MongoDB database.</p>

      {selected && <Modal title={`${selected.assetTag} · Configuration item`} onClose={() => setSelected(null)} wide>
        <div className="detail-grid">
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">{selected.name}</span><StatusPill value={edit.status} /></div>
            <div className="detail-content">
              <div className="detail-row"><span className="detail-label">Class</span><span className="detail-value">{selected.class} · {selected.category}</span></div>
              <div className="detail-row"><span className="detail-label">Manufacturer / model</span><span className="detail-value">{selected.manufacturer} · {selected.model}</span></div>
              <div className="detail-row"><span className="detail-label">Serial number</span><span className="detail-value">{selected.serialNumber}</span></div>
              <div className="detail-row"><span className="detail-label">Purchase date</span><span className="detail-value">{dateLabel(selected.purchaseDate)}</span></div>
              <div className="detail-row"><span className="detail-label">Warranty until</span><span className="detail-value">{dateLabel(selected.warrantyUntil)}</span></div>
              <div className="detail-row"><span className="detail-label">Acquisition cost</span><span className="detail-value">{selected.cost ? `$${selected.cost.toLocaleString("en-US")}` : "—"}</span></div>
            </div>
          </div>
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">Assignment & lifecycle</span></div>
            <div className="detail-content">
              <div className="form-grid">
                <div className="form-field full"><label htmlFor="asset-assignee">Assigned to</label><input id="asset-assignee" className="input-field" value={edit.assignedTo} onChange={(event) => setEdit({ ...edit, assignedTo: event.target.value })} placeholder="Unassigned" /></div>
                <div className="form-field full"><label htmlFor="asset-location">Location</label><input id="asset-location" className="input-field" value={edit.location} onChange={(event) => setEdit({ ...edit, location: event.target.value })} /></div>
                <div className="form-field full"><label htmlFor="asset-status">Status</label><select id="asset-status" className="select-field" value={edit.status} onChange={(event) => setEdit({ ...edit, status: event.target.value })}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></div>
                <div className="form-field full"><label htmlFor="asset-department">Department</label><input id="asset-department" className="input-field" value={edit.department} onChange={(event) => setEdit({ ...edit, department: event.target.value })} /></div>
              </div>
              {formError && <p className="inline-error" role="alert">{formError}</p>}
              <div className="modal-actions"><button className="button button-primary" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Update configuration item"}</button></div>
            </div>
          </div>
        </div>
      </Modal>}
    </div>
  );
}
