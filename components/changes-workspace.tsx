"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { dateTimeLabel, EmptyState, ErrorBanner, fetchJson, LoadingState, Modal, PageHeader, StatusPill } from "@/components/ui";

type ChangeRecord = {
  _id: string; number: string; shortDescription: string; description: string; type: string; state: string;
  approvalState: string; risk: string; impact: string; requestedBy: string; assignmentGroup: string;
  startDate: string; endDate: string; approvalNotes: string; approvedBy?: string; createdAt: string;
};

const states = ["Requested", "Assess", "Scheduled", "Implement", "Review", "Closed", "Rejected"];
const risks = ["Low", "Moderate", "High"];
const impacts = ["Low", "Medium", "High"];
const toDateTimeInput = (value: string) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const defaultDate = (hours: number) => {
  const date = new Date(Date.now() + hours * 3_600_000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function ChangesWorkspace() {
  const [records, setRecords] = useState<ChangeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [view, setView] = useState<"Calendar" | "List">("Calendar");
  const [selected, setSelected] = useState<ChangeRecord | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notes, setNotes] = useState("");
  const [edit, setEdit] = useState({ shortDescription: "", description: "", startDate: "", endDate: "", assignmentGroup: "", type: "Normal", risk: "Moderate", impact: "Medium" });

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
      if (stateFilter !== "All") params.set("state", stateFilter);
      try {
        setRecords(await fetchJson<ChangeRecord[]>(`/api/changes?${params}`, { signal: controller.signal }));
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Unable to load changes.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 140);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, stateFilter]);

  const pending = useMemo(() => records.filter((row) => row.approvalState === "Requested").length, [records]);
  const openRecord = (record: ChangeRecord) => {
    setFormError("");
    setNotes(record.approvalNotes ?? "");
    setEdit({
      shortDescription: record.shortDescription,
      description: record.description,
      startDate: toDateTimeInput(record.startDate),
      endDate: toDateTimeInput(record.endDate),
      assignmentGroup: record.assignmentGroup,
      type: record.type,
      risk: record.risk,
      impact: record.impact,
    });
    setSelected(record);
  };
  const refreshSelected = async (id: string) => {
    const rows = await fetchJson<ChangeRecord[]>("/api/changes");
    setRecords(rows);
    const current = rows.find((row) => row._id === id);
    if (current) setSelected(current);
  };
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const formElement = event.currentTarget;
    try {
      const created = await fetchJson<ChangeRecord>("/api/changes", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(formElement).entries())) });
      setRecords((rows) => [created, ...rows]);
      setShowCreate(false);
      formElement.reset();
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to create change."); }
    finally { setSaving(false); }
  };
  const update = async (patch: Record<string, unknown>) => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      await fetchJson(`/api/changes/${selected._id}`, { method: "PATCH", body: JSON.stringify(patch) });
      await refreshSelected(selected._id);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to update change."); }
    finally { setSaving(false); }
  };
  const decide = async (decision: "approve" | "reject") => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      await fetchJson(`/api/changes/${selected._id}/decision`, { method: "POST", body: JSON.stringify({ decision, notes }) });
      await refreshSelected(selected._id);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to save decision."); }
    finally { setSaving(false); }
  };
  const deleteRecord = async () => {
    if (!selected || !window.confirm(`Delete ${selected.number}? This cannot be undone.`)) return;
    setSaving(true);
    try {
      await fetchJson(`/api/changes/${selected._id}`, { method: "DELETE" });
      setRecords((rows) => rows.filter((row) => row._id !== selected._id));
      setSelected(null);
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to delete change."); }
    finally { setSaving(false); }
  };

  return (
    <div className="page-wrap">
      <PageHeader eyebrow="Service operations / change management" title="Change calendar" subtitle="Plan maintenance windows and coordinate approved service changes." actions={<button className="button button-primary" onClick={() => { setFormError(""); setShowCreate(true); }}>＋ New change</button>} />
      {error && <ErrorBanner message={error} />}
      <div className="grid grid-3" style={{ marginBottom: 14 }}>
        <article className="panel metric" style={{ "--metric-color": "#1683c5" } as React.CSSProperties}><div className="metric-label">Changes this week</div><div className="metric-value">{records.filter((row) => row.state !== "Closed" && row.state !== "Rejected").length}</div><div className="metric-note">Planned and active records</div></article>
        <article className="panel metric" style={{ "--metric-color": "#d99b37" } as React.CSSProperties}><div className="metric-label">Awaiting approval</div><div className="metric-value">{pending}</div><div className="metric-note">Needs change review</div></article>
        <article className="panel metric" style={{ "--metric-color": "#4c9b64" } as React.CSSProperties}><div className="metric-label">Scheduled / implementing</div><div className="metric-value">{records.filter((row) => ["Scheduled", "Implement"].includes(row.state)).length}</div><div className="metric-note">Approved change windows</div></article>
      </div>
      <section className="panel">
        <div className="panel-head"><span className="panel-title">Planned changes</span><div className="toolbar-right"><button className={`button button-small${view === "Calendar" ? " button-primary" : ""}`} onClick={() => setView("Calendar")}>Calendar</button><button className={`button button-small${view === "List" ? " button-primary" : ""}`} onClick={() => setView("List")}>List</button></div></div>
        <div className="toolbar">
          <div className="toolbar-left"><label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search changes" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search number, change, group…" /></label><select className="select-field" aria-label="Filter by state" value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}><option>All</option>{states.map((state) => <option key={state}>{state}</option>)}</select></div>
          <div className="toolbar-right"><span className="filter-chip">◷ Change advisory schedule</span></div>
        </div>
        {loading ? <LoadingState label="Loading change schedule…" /> : records.length === 0 ? <EmptyState title="No change requests found" detail="Try changing your filters or create a change request." /> : view === "Calendar" ? (
          <div className="panel-body"><div className="calendar-list">{records.map((record) => <button className="calendar-item" key={record._id} style={{ textAlign: "left", cursor: "pointer" }} onClick={() => openRecord(record)}>
            <span className="calendar-date">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(record.startDate))}</span>
            <span className="calendar-copy"><strong>{record.number} · {record.shortDescription}</strong><span>{dateTimeLabel(record.startDate)} — {dateTimeLabel(record.endDate)} · {record.assignmentGroup} · <StatusPill value={record.state} /></span></span>
          </button>)}</div></div>
        ) : (
          <div className="table-wrap"><table className="data-table"><thead><tr><th>Number</th><th>Change</th><th>Type</th><th>Risk</th><th>State</th><th>Approval</th><th>Start</th><th>Assignment group</th><th /></tr></thead>
            <tbody>{records.map((record) => <tr key={record._id}><td><button className="table-link record-id" onClick={() => openRecord(record)}>{record.number}</button></td><td>{record.shortDescription}</td><td>{record.type}</td><td>{record.risk}</td><td><StatusPill value={record.state} /></td><td><StatusPill value={record.approvalState} /></td><td>{dateTimeLabel(record.startDate)}</td><td>{record.assignmentGroup}</td><td><button className="button button-small" onClick={() => openRecord(record)}>Open</button></td></tr>)}</tbody>
          </table></div>
        )}
      </section>
      <p className="footer-note">Change approvals and schedules are local demo records; no external systems are contacted.</p>

      {showCreate && <Modal title="Create change request" onClose={() => setShowCreate(false)} wide>
        <form onSubmit={create}><div className="form-grid">
          <div className="form-field full"><label htmlFor="chg-short">Short description *</label><input id="chg-short" name="shortDescription" className="input-field" required maxLength={160} /></div>
          <div className="form-field"><label htmlFor="chg-type">Type</label><select id="chg-type" name="type" className="select-field"><option>Normal</option><option>Standard</option><option>Emergency</option></select></div>
          <div className="form-field"><label htmlFor="chg-risk">Risk</label><select id="chg-risk" name="risk" className="select-field" defaultValue="Moderate">{risks.map((risk) => <option key={risk}>{risk}</option>)}</select></div>
          <div className="form-field"><label htmlFor="chg-impact">Impact</label><select id="chg-impact" name="impact" className="select-field" defaultValue="Medium"><option>Low</option><option>Medium</option><option>High</option></select></div>
          <div className="form-field"><label htmlFor="chg-group">Assignment group *</label><input id="chg-group" name="assignmentGroup" className="input-field" required defaultValue="Infrastructure" /></div>
          <div className="form-field"><label htmlFor="chg-start">Start *</label><input id="chg-start" name="startDate" type="datetime-local" className="input-field" required defaultValue={defaultDate(24)} /></div>
          <div className="form-field"><label htmlFor="chg-end">End *</label><input id="chg-end" name="endDate" type="datetime-local" className="input-field" required defaultValue={defaultDate(26)} /></div>
          <div className="form-field full"><label htmlFor="chg-desc">Implementation plan *</label><textarea id="chg-desc" name="description" className="textarea-field" required maxLength={3000} /></div>
        </div>
        {formError && <p className="inline-error" role="alert">{formError}</p>}
        <div className="modal-actions"><button type="button" className="button" onClick={() => setShowCreate(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Submitting…" : "Submit for approval"}</button></div></form>
      </Modal>}

      {selected && <Modal title={`${selected.number} · Change request`} onClose={() => setSelected(null)} wide>
        <div className="detail-grid">
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">{selected.shortDescription}</span><StatusPill value={selected.state} /></div>
            <div className="detail-content">
              <div className="detail-row"><span className="detail-label">Requested by</span><span className="detail-value">{selected.requestedBy}</span></div>
              <div className="detail-row"><span className="detail-label">Approval state</span><span className="detail-value"><StatusPill value={selected.approvalState} /></span></div>
              <div className="form-grid section-spacer">
                <div className="form-field full"><label htmlFor="chg-edit-short">Short description</label><input id="chg-edit-short" className="input-field" value={edit.shortDescription} onChange={(event) => setEdit({ ...edit, shortDescription: event.target.value })} /></div>
                <div className="form-field"><label htmlFor="chg-edit-type">Type</label><select id="chg-edit-type" className="select-field" value={edit.type} onChange={(event) => setEdit({ ...edit, type: event.target.value })}><option>Standard</option><option>Normal</option><option>Emergency</option></select></div>
                <div className="form-field"><label htmlFor="chg-edit-state">State</label><select id="chg-edit-state" className="select-field" value={selected.state} onChange={(event) => void update({ state: event.target.value })}>{states.map((state) => <option key={state}>{state}</option>)}</select></div>
                <div className="form-field"><label htmlFor="chg-edit-risk">Risk</label><select id="chg-edit-risk" className="select-field" value={edit.risk} onChange={(event) => setEdit({ ...edit, risk: event.target.value })}>{risks.map((risk) => <option key={risk}>{risk}</option>)}</select></div>
                <div className="form-field"><label htmlFor="chg-edit-impact">Impact</label><select id="chg-edit-impact" className="select-field" value={edit.impact} onChange={(event) => setEdit({ ...edit, impact: event.target.value })}>{impacts.map((impact) => <option key={impact}>{impact}</option>)}</select></div>
                <div className="form-field"><label htmlFor="chg-edit-start">Start</label><input id="chg-edit-start" type="datetime-local" className="input-field" value={edit.startDate} onChange={(event) => setEdit({ ...edit, startDate: event.target.value })} /></div>
                <div className="form-field"><label htmlFor="chg-edit-end">End</label><input id="chg-edit-end" type="datetime-local" className="input-field" value={edit.endDate} onChange={(event) => setEdit({ ...edit, endDate: event.target.value })} /></div>
                <div className="form-field full"><label htmlFor="chg-edit-group">Assignment group</label><input id="chg-edit-group" className="input-field" value={edit.assignmentGroup} onChange={(event) => setEdit({ ...edit, assignmentGroup: event.target.value })} /></div>
                <div className="form-field full"><label htmlFor="chg-edit-desc">Implementation plan</label><textarea id="chg-edit-desc" className="textarea-field" value={edit.description} onChange={(event) => setEdit({ ...edit, description: event.target.value })} /></div>
              </div>
              <div className="modal-actions"><button className="button button-danger" onClick={() => void deleteRecord()} disabled={saving}>Delete</button><button className="button button-primary" onClick={() => void update(edit)} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
              {formError && <p className="inline-error" role="alert">{formError}</p>}
            </div>
          </div>
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">Change approval</span><span className="panel-meta">{selected.approvedBy ? `By ${selected.approvedBy}` : "Decision required"}</span></div>
            <div className="detail-content">
              <div className="notice">Approval records are stored in the local demo. No change advisory board is contacted.</div>
              <div className="detail-row section-spacer"><span className="detail-label">Window</span><span className="detail-value">{dateTimeLabel(selected.startDate)} — {dateTimeLabel(selected.endDate)}</span></div>
              {selected.approvalState === "Requested" ? <>
                <div className="form-field section-spacer"><label htmlFor="chg-notes">Review notes</label><textarea id="chg-notes" className="textarea-field" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional approval notes" /></div>
                <div className="modal-actions"><button className="button button-danger" onClick={() => void decide("reject")} disabled={saving}>Reject</button><button className="button button-primary" onClick={() => void decide("approve")} disabled={saving}>{saving ? "Saving…" : "Approve & schedule"}</button></div>
              </> : <div className="detail-row"><span className="detail-label">Decision notes</span><span className="detail-value">{selected.approvalNotes || "No notes recorded."}</span></div>}
            </div>
          </div>
        </div>
      </Modal>}
    </div>
  );
}
