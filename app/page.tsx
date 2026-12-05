import Link from "next/link";
import { PriorityLabel, StatusPill } from "@/components/ui";
import { connectToDatabase } from "@/lib/db";
import { dashboardSummary } from "@/lib/services/records";

export const dynamic = "force-dynamic";

const updatedLabel = (value: Date | string) => new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
}).format(new Date(value));

export default async function HomePage() {
  let summary: Awaited<ReturnType<typeof dashboardSummary>> | null = null;
  let connectionError = "";
  try {
    await connectToDatabase();
    summary = await dashboardSummary();
  } catch {
    connectionError = "Dashboard data is unavailable. Start local MongoDB and refresh.";
  }
  const recentIncidents = summary?.recentIncidents ?? [];
  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <div className="eyebrow">IT service management / workspace</div>
          <h1>Good morning, Jordan</h1>
          <p className="page-subtitle">Here’s the latest across your service desk.</p>
        </div>
        <div className="head-actions"><Link className="button" href="/catalog">Browse services</Link><Link className="button button-primary" href="/incidents?new=1">＋ New incident</Link></div>
      </div>
      {connectionError && <div className="error-banner" role="alert">{connectionError}</div>}
      <section className="grid grid-4" aria-label="Service desk metrics">
        <article className="panel metric" style={{ "--metric-color": "#1683c5" } as React.CSSProperties}><div className="metric-label">Open incidents</div><div className="metric-value">{summary?.openIncidents ?? "—"}</div><div className="metric-note">Across {summary?.totalIncidents ?? 0} incident records</div></article>
        <article className="panel metric" style={{ "--metric-color": "#4c9b64" } as React.CSSProperties}><div className="metric-label">SLA met this month</div><div className="metric-value">96.8%</div><div className="metric-note">Demo indicator · target 95%</div></article>
        <article className="panel metric" style={{ "--metric-color": "#d99b37" } as React.CSSProperties}><div className="metric-label">Requests awaiting approval</div><div className="metric-value">{summary?.waitingRequests ?? "—"}</div><div className="metric-note">{summary?.approvedRequests ?? 0} approved requests</div></article>
        <article className="panel metric" style={{ "--metric-color": "#7955a2" } as React.CSSProperties}><div className="metric-label">Changes this week</div><div className="metric-value">{summary?.changesThisWeek ?? "—"}</div><div className="metric-note">{summary?.scheduledChanges ?? 0} scheduled or implementing</div></article>
      </section>
      <div className="dashboard-lower">
        <section className="panel">
          <div className="panel-head"><span className="panel-title">Recently updated incidents</span><Link className="table-link" href="/incidents">View all →</Link></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Number</th><th>Short description</th><th>Priority</th><th>State</th><th>Assigned to</th><th>Updated</th></tr></thead>
              <tbody>{recentIncidents.map((incident) => <tr key={String(incident._id)}><td><Link className="record-id" href="/incidents">{incident.number}</Link></td><td>{incident.shortDescription}</td><td><PriorityLabel value={incident.priority} /></td><td><StatusPill value={incident.state} /></td><td>{incident.assignedTo}</td><td className="muted">{updatedLabel(incident.updatedAt)}</td></tr>)}</tbody>
            </table>
            {summary && recentIncidents.length === 0 && <div className="empty-state"><strong>No incidents yet</strong><p>Create an incident to see activity here.</p></div>}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head"><span className="panel-title">Service level performance</span><span className="panel-meta">Last 30 days</span></div>
          <div className="sla-score"><div className="sla-ring"><strong>96.8%</strong></div><div className="sla-copy"><strong>Within target</strong><span>First response and resolution goals are being met.</span></div></div>
          <div className="panel-body" style={{ paddingTop: 7 }}>
            <div className="activity-row"><span className="activity-dot" style={{ background: "#4b9b65" }} /><div className="activity-copy"><strong>First response</strong><br /><span className="muted">Goal 95% · actual 98.2%</span></div></div>
            <div className="activity-row"><span className="activity-dot" style={{ background: "#d8a144" }} /><div className="activity-copy"><strong>Resolution target</strong><br /><span className="muted">Goal 95% · actual 95.4%</span></div></div>
          </div>
        </section>
      </div>
      <div className="quick-links">
        <Link className="quick-link" href="/incidents"><span className="quick-icon">◉</span><span><strong>Incident queue</strong><small>Review and resolve issues</small></span></Link>
        <Link className="quick-link" href="/requests"><span className="quick-icon">✓</span><span><strong>Approvals</strong><small>{summary?.waitingRequests ?? "—"} items need review</small></span></Link>
        <Link className="quick-link" href="/changes"><span className="quick-icon">▤</span><span><strong>Change calendar</strong><small>Coordinate planned work</small></span></Link>
        <Link className="quick-link" href="/cmdb"><span className="quick-icon">▣</span><span><strong>Configuration items</strong><small>Browse the asset register</small></span></Link>
      </div>
      <p className="footer-note">Northstar is a fictional local demo. Records are stored in your local MongoDB instance only.</p>
    </div>
  );
}
