"use client";

import { FormEvent, useEffect, useState } from "react";
import { EmptyState, ErrorBanner, fetchJson, LoadingState, Modal, PageHeader } from "@/components/ui";

type CatalogItem = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  icon: string;
  estimatedDelivery: string;
  price: number;
};
type CreatedRequest = { number: string };

export function CatalogWorkspace() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState("");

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
      if (category !== "All") params.set("category", category);
      try {
        setItems(await fetchJson<CatalogItem[]>(`/api/catalog?${params}`, { signal: controller.signal }));
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Unable to load catalog.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 140);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, category]);

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setFormError("");
    const formElement = event.currentTarget;
    const values = Object.fromEntries(new FormData(formElement).entries());
    try {
      const created = await fetchJson<CreatedRequest>("/api/requests", {
        method: "POST",
        body: JSON.stringify({ ...values, catalogItemId: selected._id }),
      });
      setSelected(null);
      setConfirmation(`${created.number} submitted for approval.`);
      formElement.reset();
    } catch (caught) { setFormError(caught instanceof Error ? caught.message : "Unable to submit request."); }
    finally { setSaving(false); }
  };

  return (
    <div className="page-wrap">
      <PageHeader eyebrow="Employee services / service catalog" title="Service catalog" subtitle="Find the equipment, access, and workplace services you need." actions={<span className="filter-chip">▦ {items.length} available services</span>} />
      {error && <ErrorBanner message={error} />}
      {confirmation && <div className="notice" role="status" style={{ marginBottom: 14 }}>{confirmation} <button className="table-link" onClick={() => setConfirmation("")}>Dismiss</button></div>}
      <section className="panel" style={{ marginBottom: 14 }}>
        <div className="toolbar">
          <div className="toolbar-left"><label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search services" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products and services…" /></label><select className="select-field" aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All</option><option>Hardware</option><option>Software</option><option>Access</option><option>Workplace</option><option>Accounts</option></select></div>
          <div className="toolbar-right"><span className="filter-chip">◉ Available to request</span></div>
        </div>
      </section>
      {loading ? <section className="panel"><LoadingState label="Loading service catalog…" /></section> : items.length === 0 ? <section className="panel"><EmptyState title="No services found" detail="Try another search or category." /></section> : (
        <div className="catalog-grid">
          {items.map((item) => <article className="panel catalog-card" key={item._id}>
            <div className="catalog-icon" aria-hidden="true">{item.icon}</div>
            <div className="catalog-name">{item.name}</div>
            <div className="catalog-description">{item.description}</div>
            <div className="catalog-meta"><span className="catalog-category">{item.category} · {item.estimatedDelivery}</span><span className="catalog-price">{item.price ? `$${item.price.toLocaleString("en-US")}` : "No charge"}</span></div>
            <button className="button button-primary" style={{ marginTop: 13, alignSelf: "flex-start" }} onClick={() => { setFormError(""); setSelected(item); }}>Request service</button>
          </article>)}
        </div>
      )}
      <p className="footer-note">Catalog entries are fictional demo services. Submitting a request stores it locally for review.</p>

      {selected && <Modal title={`Request · ${selected.name}`} onClose={() => setSelected(null)}>
        <div className="notice" style={{ marginBottom: 14 }}>Estimated delivery: {selected.estimatedDelivery}. Approval may be required.</div>
        <form onSubmit={submitRequest}>
          <div className="form-grid">
            <div className="form-field"><label htmlFor="cat-requester">Requested for *</label><input id="cat-requester" name="requestedFor" className="input-field" defaultValue="Jordan Davis" required /></div>
            <div className="form-field"><label htmlFor="cat-quantity">Quantity</label><input id="cat-quantity" name="quantity" className="input-field" type="number" min="1" max="99" defaultValue="1" /></div>
            <div className="form-field full"><label htmlFor="cat-neededby">Needed by</label><input id="cat-neededby" name="neededBy" className="input-field" type="date" /></div>
            <div className="form-field full"><label htmlFor="cat-justification">Business justification *</label><textarea id="cat-justification" name="description" className="textarea-field" required maxLength={2000} placeholder="How will this service be used?" /></div>
          </div>
          {formError && <p className="inline-error" role="alert">{formError}</p>}
          <div className="modal-actions"><button type="button" className="button" onClick={() => setSelected(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Submitting…" : "Submit request"}</button></div>
        </form>
      </Modal>}
    </div>
  );
}
