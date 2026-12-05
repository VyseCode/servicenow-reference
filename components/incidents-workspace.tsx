"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { fetchJson, dateTimeLabel, EmptyState, ErrorBanner, LoadingState, Modal, PageHeader, PriorityLabel, StatusPill } from "@/components/ui";

type Comment = { _id?: string; body: string; author: string; createdAt: string };
type Incident = {
  _id: string;
  number: string;
  shortDescription: string;
  description: string;
  caller: string;
  email: string;
  category: string;
  priority: string;
  state: string;
  assignedTo: string;
  assignmentGroup: string;
  comments: Comment[];
  openedAt: string;
  updatedAt: string;
};

const states = ["New", "In Progress", "On Hold", "Resolved", "Closed"];
const priorities = ["Critical", "High", "Medium", "Low"];

export function IncidentsWorkspace() {
  const [records, setRecords] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [selected, setSelected] = useState<Incident | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [comment, setComment] = useState("");
  const [assignee, setAssignee] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const shouldCreate = params.get("new") === "1";
    if (initialQuery || shouldCreate) {
      const frame = window.requestAnimationFrame(() => {
        if (initialQuery) setQuery(initialQuery);
        if (shouldCreate) setShowCreate(true);
      });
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
      if (priorityFilter !== "All") params.set("priority", priorityFilter);
      try {
        const result = await fetchJson<Incident[]>(`/api/incidents?${params}`, { signal: controller.signal });
        setRecords(result);
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Unable to load incidents.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 140);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, stateFilter, priorityFilter]);

  const openCount = useMemo(() => records.filter((record) => !["Resolved", "Closed"].includes(record.state)).length, [records]);
  const refreshSelected = async (id: string) => {
    const updated = await fetchJson<Incident>(`/api/incidents/${id}`);
    setSelected(updated);
    setRecords((current) => current.map((record) => record._id === id ? updated : record));
  };
  const update = async (id: string, patch: Record<string, unknown>): Promise<boolean> => {
    setSaving(true);
    setFormError("");
    try {
      await fetchJson(`/api/incidents/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
      await refreshSelected(id);
      return true;
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Unable to update incident.");
      return false;
    } finally { setSaving(false); }
  };
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const created = await fetchJson<Incident>("/api/incidents", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      setRecords((current) => [created, ...current]);
      setShowCreate(false);
      setSelected(created);
      formElement.reset();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Unable to create incident.");
    } finally { setSaving(false); }
  };
  const addComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !comment.trim()) return;
    if (await update(selected._id, { comment: comment.trim() })) setComment("");
  };
  const remove = async () => {
    if (!selected || !window.confirm(`Delete ${selected.number}? This cannot be undone.`)) return;
    setSaving(true);
    try {
      await fetchJson(`/api/incidents/${selected._id}`, { method: "DELETE" });
      setRecords((current) => current.filter((record) => record._id !== selected._id));
      setSelected(null);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Unable to delete incident.");
    } finally { setSaving(false); }
  };

  return (
    <div className="page-wrap">
      <PageHeader eyebrow="Service operations / incident management" title="Incidents" subtitle="Track, assign, and resolve service disruptions." actions={<button className="button button-primary" onClick={() => { setFormError(""); setShowCreate(true); }}>＋ New incident</button>} />
      {error && <ErrorBanner message={error} />}
      <section className="panel">
        <div className="panel-head"><span className="panel-title">Incident queue <span className="panel-meta">· {openCount} active in this view</span></span><span className="panel-meta">{records.length} records</span></div>
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search incidents" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search number, description, caller…" /></label>
            <select className="select-field" aria-label="Filter by state" value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}><option>All</option>{states.map((state) => <option key={state}>{state}</option>)}</select>
            <select className="select-field" aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option>All</option>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select>
          </div>
          <div className="toolbar-right"><span className="filter-chip">↕ Updated · newest first</span></div>
        </div>
        {loading ? <LoadingState label="Loading incident queue…" /> : records.length === 0 ? <EmptyState title="No incidents found" detail="Try changing your filters or create a new incident." /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Number</th><th>Short description</th><th>Caller</th><th>Priority</th><th>State</th><th>Assigned to</th><th>Updated</th><th /></tr></thead>
              <tbody>{records.map((record) => <tr key={record._id}>
                <td><button className="table-link record-id" onClick={() => { setFormError(""); setSelected(record); setAssignee(record.assignedTo); }}>{record.number}</button></td>
                <td>{record.shortDescription}</td><td>{record.caller}</td><td><PriorityLabel value={record.priority} /></td><td><StatusPill value={record.state} /></td><td>{record.assignedTo || "Unassigned"}</td><td className="muted">{dateTimeLabel(record.updatedAt)}</td>
                <td><button className="button button-small" onClick={() => { setFormError(""); setSelected(record); setAssignee(record.assignedTo); }}>Open</button></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
      <p className="footer-note">Incident records and work notes are stored in the local demo database.</p>

      {showCreate && <Modal title="Create incident" onClose={() => setShowCreate(false)} wide>
        <form onSubmit={create}>
          <div className="form-grid">
            <div className="form-field full"><label htmlFor="inc-short">Short description *</label><input id="inc-short" name="shortDescription" className="input-field" required maxLength={160} placeholder="Summarize the issue" /></div>
            <div className="form-field"><label htmlFor="inc-caller">Caller *</label><input id="inc-caller" name="caller" className="input-field" required placeholder="Full name" /></div>
            <div className="form-field"><label htmlFor="inc-email">Email *</label><input id="inc-email" name="email" type="email" className="input-field" required placeholder="name@example.test" /></div>
            <div className="form-field"><label htmlFor="inc-category">Category *</label><select id="inc-category" name="category" className="select-field" required><option value="Software">Software</option><option value="Hardware">Hardware</option><option value="Network">Network</option><option value="Access">Access</option><option value="Email">Email</option><option value="Other">Other</option></select></div>
            <div className="form-field"><label htmlFor="inc-priority">Priority</label><select id="inc-priority" name="priority" className="select-field" defaultValue="Medium">{priorities.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="form-field"><label htmlFor="inc-assignee">Assigned to</label><input id="inc-assignee" name="assignedTo" className="input-field" defaultValue="Unassigned" /></div>
            <div className="form-field"><label htmlFor="inc-group">Assignment group</label><input id="inc-group" name="assignmentGroup" className="input-field" defaultValue="Service Desk" /></div>
            <div className="form-field full"><label htmlFor="inc-description">Description *</label><textarea id="inc-description" name="description" className="textarea-field" required maxLength={4000} placeholder="Add context that will help the service desk investigate." /></div>
          </div>
          {formError && <p className="inline-error" role="alert">{formError}</p>}
          <div className="modal-actions"><button type="button" className="button" onClick={() => setShowCreate(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Creating…" : "Create incident"}</button></div>
        </form>
      </Modal>}

      {selected && <Modal title={`${selected.number} · Incident`} onClose={() => setSelected(null)} wide>
        <div className="detail-grid">
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">{selected.shortDescription}</span><StatusPill value={selected.state} /></div>
            <div className="detail-content">
              <div className="detail-row"><span className="detail-label">Caller</span><span className="detail-value">{selected.caller} · {selected.email}</span></div>
              <div className="detail-row"><span className="detail-label">Category</span><span className="detail-value">{selected.category}</span></div>
              <div className="detail-row"><span className="detail-label">Opened</span><span className="detail-value">{dateTimeLabel(selected.openedAt)}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value" style={{ lineHeight: 1.5 }}>{selected.description}</span></div>
              <div className="form-grid section-spacer">
                <div className="form-field"><label htmlFor="inc-edit-state">State</label><select id="inc-edit-state" className="select-field" value={selected.state} onChange={(event) => void update(selected._id, { state: event.target.value })}>{states.map((value) => <option key={value}>{value}</option>)}</select></div>
                <div className="form-field"><label htmlFor="inc-edit-priority">Priority</label><select id="inc-edit-priority" className="select-field" value={selected.priority} onChange={(event) => void update(selected._id, { priority: event.target.value })}>{priorities.map((value) => <option key={value}>{value}</option>)}</select></div>
                <div className="form-field"><label htmlFor="inc-edit-assignee">Assigned to</label><input id="inc-edit-assignee" className="input-field" value={assignee} onChange={(event) => setAssignee(event.target.value)} /></div>
                <div className="form-field"><label htmlFor="inc-edit-group">Assignment group</label><input id="inc-edit-group" className="input-field" defaultValue={selected.assignmentGroup} onBlur={(event) => { if (event.target.value !== selected.assignmentGroup) void update(selected._id, { assignmentGroup: event.target.value }); }} /></div>
              </div>
              <div className="modal-actions"><button className="button button-danger" onClick={() => void remove()} disabled={saving}>Delete incident</button><button className="button button-primary" onClick={() => void update(selected._id, { assignedTo: assignee })} disabled={saving}>{saving ? "Saving…" : "Save assignment"}</button></div>
              {formError && <p className="inline-error" role="alert">{formError}</p>}
            </div>
          </div>
          <div className="panel" style={{ boxShadow: "none" }}>
            <div className="panel-head"><span className="panel-title">Activity & work notes</span><span className="panel-meta">{selected.comments.length} notes</span></div>
            <div className="detail-content">
              {selected.comments.length ? selected.comments.slice().reverse().map((entry, index) => <div className="comment-item" key={entry._id ?? index}><div className="comment-meta"><strong>{entry.author}</strong><span>{dateTimeLabel(entry.createdAt)}</span></div><div className="comment-text">{entry.body}</div></div>) : <EmptyState title="No work notes yet" detail="Add a note to keep the team informed." />}
              <form className="section-spacer" onSubmit={(event) => void addComment(event)}>
                <div className="form-field"><label htmlFor="inc-comment">Add work note</label><textarea id="inc-comment" className="textarea-field" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={2000} placeholder="Write an internal update…" /></div>
                <div className="modal-actions"><button className="button button-primary button-small" disabled={saving || !comment.trim()}>{saving ? "Adding…" : "Add note"}</button></div>
              </form>
            </div>
          </div>
        </div>
      </Modal>}
    </div>
  );
}
