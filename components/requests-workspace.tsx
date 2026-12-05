"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { dateLabel, dateTimeLabel, EmptyState, ErrorBanner, fetchJson, LoadingState, Modal, PageHeader, StatusPill } from "@/components/ui";

type CatalogItem = { _id: string; slug: string; name: string; category: string; description: string; estimatedDelivery: string; price: number };
type RequestRecord = {
  _id: string; number: string; catalogItemId: string; itemName: string; requestedFor: string; requestedBy: string;
  description: string; quantity: number; state: string; approvalState: string; approvalNotes: string; neededBy?: string;
  approvedBy?: string; approvedAt?: string; createdAt: string;
};

export function RequestsWorkspace() {
  const [records, setRecords] = useState<RequestRecord[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<RequestRecord | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notes, setNotes] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editQuantity, setEditQuantity] = useState(1);

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) {
      const frame = window.requestAnimationFrame(() => setQuery(initialQuery));
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (filter !== "All") params.set("approvalState", filter);
      try {
        const [requestRows, catalogRows] = await Promise.all([
          fetchJson<RequestRecord[]>(`/api/requests?${params}`, { signal: controller.signal }),
          fetchJson<CatalogItem[]>("/api/catalog", { signal: controller.signal }),
        ]);
        if (active) { setRecords(requestRows); setCatalog(catalogRows); }
      } catch (caught) {
        if (active && !controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Unable to load requests.");
      } finally { if (active) setLoading(false); }
    }, 140);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [query, filter]);

  const pendingCount = useMemo(() => records.filter((row) => row.approvalState === "Requested").length, [records]);
  const showRecord = (record: RequestRecord) => {
    setFormError("");
    setNotes(record.approvalNotes ?? "");
    setEditDescription(record.description);
    setEditQuantity(record.quantity);
    setSelected(record);
  };
  const decide = async (decision: "approve" | "reject") => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      const updated = await fetchJson<RequestRecord>(`/api/requests/${selected._id}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision, notes }),
      });
      setRecords((rows) => rows.map((row) => row._id === updated._id ? updated : row));
      setSelected(updated);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to save approval."); }
    finally { setSaving(false); }
  };
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const formElement = event.currentTarget;
    const values = Object.fromEntries(new FormData(formElement).entries());
    try {
      const created = await fetchJson<RequestRecord>("/api/requests", { method: "POST", body: JSON.stringify(values) });
      setRecords((rows) => [created, ...rows]);
      setShowCreate(false);
      formElement.reset();
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to create request."); }
    finally { setSaving(false); }
  };
  const saveEdits = async () => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      const updated = await fetchJson<RequestRecord>(`/api/requests/${selected._id}`, {
        method: "PATCH",
        body: JSON.stringify({ description: editDescription, quantity: editQuantity }),
      });
      setRecords((rows) => rows.map((row) => row._id === updated._id ? updated : row));
      setSelected(updated);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to update request."); }
    finally { setSaving(false); }
  };
  const fulfill = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await fetchJson<RequestRecord>(`/api/requests/${selected._id}`, { method: "PATCH", body: JSON.stringify({ state: "Fulfilled" }) });
      setRecords((rows) => rows.map((row) => row._id === updated._id ? updated : row));
      setSelected(updated);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to fulfill request."); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!selected || !window.confirm(`Delete ${selected.number}? This cannot be undone.`)) return;
    setSaving(true);
    try {
      await fetchJson(`/api/requests/${selected._id}`, { method: "DELETE" });
      setRecords((rows) => rows.filter((row) => row._id !== selected._id));
      setSelected(null);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to delete request."); }
    finally { setSaving(false); }
  };

  return (
    <div className="page-wrap">
      <PageHeader eyebrow="Service operations / service requests" title="Requests & approvals" subtitle="Review approvals, track fulfillment, and manage employee requests." actions={<button className="button button-primary" onClick={() => { setFormError(""); setShowCreate(true); }}>＋ New request</button>} />
      {error && <ErrorBanner message={error} />}
      <div className="grid grid-3" style={{ marginBottom: 14 }}>
        <article className="panel metric" style={{ "--metric-color": "#d99b37" } as React.CSSProperties}><div className="metric-label">Awaiting approval</div><div className="metric-value">{pendingCount}</div><div className="metric-note">Requests needing a decision</div></article>
        <article className="panel metric" style={{ "--metric-color": "#4c9b64" } as React.CSSProperties}><div className="metric-label">Approved</div><div className="metric-value">{records.filter((row) => row.approvalState === "Approved").length}</div><div className="metric-note">Approved requests in this view</div></article>
        <article className="panel metric" style={{ "--metric-color": "#1683c5" } as React.CSSProperties}><div className="metric-label">Total requests</div><div className="metric-value">{records.length}</div><div className="metric-note">Local demo request records</div></article>
      </div>
      <section className="panel">
        <div className="panel-head"><span className="panel-title">Service request queue</span><span className="panel-meta">{records.length} records</span></div>
        <div className="toolbar">
          <div className="toolbar-left"><label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search requests" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search number, item, requester…" /></label><select className="select-field" aria-label="Filter by approval" value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>Requested</option><option>Approved</option><option>Rejected</option></select></div>
          <div className="toolbar-right"><span className="filter-chip">✓ Approval workflow</span></div>
        </div>
        {loading ? <LoadingState label="Loading requests…" /> : records.length === 0 ? <EmptyState title="No requests found" detail="Try changing your filters or create a request from the service catalog." /> : (
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Number</th><th>Catalog item</th><th>Requested for</th><th>Requested by</th><th>Approval</th><th>State</th><th>Needed by</th><th>Created</th><th /></tr></thead>
            <tbody>{records.map((record) => <tr key={record._id}>
              <td><button className="table-link record-id" onClick={() => showRecord(record)}>{record.number}</button></td><td>{record.itemName}</td><td>{record.requestedFor}</td><td>{record.requestedBy}</td><td><StatusPill value={record.approvalState} /></td><td><StatusPill value={record.state} /></td><td>{dateLabel(record.neededBy)}</td><td className="muted">{dateTimeLabel(record.createdAt)}</td><td><button className="button button-small" onClick={() => showRecord(record)}>Review</button></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
      <p className="footer-note">Approvals are simulated locally. No real approvers or notifications are contacted.</p>

      {showCreate && <Modal title="Create service request" onClose={() => setShowCreate(false)} wide>
        <form onSubmit={create}><div className="form-grid">
          <div className="form-field full"><label htmlFor="req-item">Catalog item *</label><select id="req-item" name="catalogItemId" className="select-field" required defaultValue=""><option value="" disabled>Select a service</option>{catalog.map((item) => <option value={item._id} key={item._id}>{item.name} · {item.category}</option>)}</select></div>
          <div className="form-field"><label htmlFor="req-for">Requested for *</label><input id="req-for" name="requestedFor" className="input-field" required defaultValue="Jordan Davis" /></div>
          <div className="form-field"><label htmlFor="req-qty">Quantity</label><input id="req-qty" name="quantity" type="number" min="1" max="99" defaultValue="1" className="input-field" /></div>
          <div className="form-field"><label htmlFor="req-date">Needed by</label><input id="req-date" name="neededBy" type="date" className="input-field" /></div>
          <div className="form-field full"><label htmlFor="req-desc">Business justification *</label><textarea id="req-desc" name="description" className="textarea-field" required maxLength={2000} placeholder="Why is this service needed?" /></div>
        </div>
        {formError && <p className="inline-error" role="alert">{formError}</p>}
        <div className="modal-actions"><button type="button" className="button" onClick={() => setShowCreate(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Submitting…" : "Submit request"}</button></div></form>
      </Modal>}

      {selected && <Modal title={`${selected.number} · Request details`} onClose={() => setSelected(null)} wide>
        <div className="detail-grid">
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">{selected.itemName}</span><StatusPill value={selected.approvalState} /></div>
            <div className="detail-content">
              <div className="detail-row"><span className="detail-label">Requested for</span><span className="detail-value">{selected.requestedFor}</span></div>
              <div className="detail-row"><span className="detail-label">Requested by</span><span className="detail-value">{selected.requestedBy}</span></div>
              <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{dateTimeLabel(selected.createdAt)}</span></div>
              <div className="detail-row"><span className="detail-label">Needed by</span><span className="detail-value">{dateLabel(selected.neededBy)}</span></div>
              <div className="form-field section-spacer"><label htmlFor="req-edit-desc">Business justification</label><textarea id="req-edit-desc" className="textarea-field" value={editDescription} onChange={(event) => setEditDescription(event.target.value)} /></div>
              <div className="form-field section-spacer"><label htmlFor="req-edit-qty">Quantity</label><input id="req-edit-qty" className="input-field" type="number" min="1" max="99" value={editQuantity} onChange={(event) => setEditQuantity(Number(event.target.value))} /></div>
              <div className="modal-actions">
                <button className="button button-danger" onClick={() => void remove()} disabled={saving}>Delete</button>
                <button className="button" onClick={() => void saveEdits()} disabled={saving}>Save changes</button>
                {selected.approvalState === "Approved" && selected.state !== "Fulfilled" && <button className="button button-primary" onClick={() => void fulfill()} disabled={saving}>Mark fulfilled</button>}
              </div>
            </div>
          </div>
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">Approval</span><span className="panel-meta">{selected.approvedBy ? `By ${selected.approvedBy}` : "Decision required"}</span></div>
            <div className="detail-content">
              <div className="notice">Approval actions update this local demo record only. No external message is sent.</div>
              {selected.approvalState === "Requested" ? <>
                <div className="form-field section-spacer"><label htmlFor="req-notes">Approval notes</label><textarea id="req-notes" className="textarea-field" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional decision notes" /></div>
                <div className="modal-actions"><button className="button button-danger" onClick={() => void decide("reject")} disabled={saving}>Reject</button><button className="button button-primary" onClick={() => void decide("approve")} disabled={saving}>{saving ? "Saving…" : "Approve request"}</button></div>
              </> : <div className="detail-row section-spacer"><span className="detail-label">Decision notes</span><span className="detail-value">{selected.approvalNotes || "No notes recorded."}</span></div>}
              {formError && <p className="inline-error" role="alert">{formError}</p>}
            </div>
          </div>
        </div>
      </Modal>}
    </div>
  );
}
