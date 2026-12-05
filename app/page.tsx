import Link from "next/link";

const incidents = [
  { id: "INC0010924", title: "Unable to connect to corporate VPN", priority: "High", state: "In Progress", assignee: "M. Chen", age: "18 min" },
  { id: "INC0010923", title: "Finance shared drive access", priority: "Medium", state: "New", assignee: "Unassigned", age: "42 min" },
  { id: "INC0010921", title: "Laptop running slowly after update", priority: "Low", state: "On Hold", assignee: "R. Patel", age: "1 hr" },
  { id: "INC0010918", title: "Email calendar not syncing", priority: "Medium", state: "In Progress", assignee: "A. Morgan", age: "2 hr" },
];

function Status({ children }: { children: string }) {
  return <span className={`status status-${children.toLowerCase().replaceAll(" ", "-")}`}>{children}</span>;
}

export default function HomePage() {
  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <div className="eyebrow">IT service management / workspace</div>
          <h1>Good morning, Jordan</h1>
          <p className="page-subtitle">Here’s the latest across your service desk.</p>
        </div>
        <div className="head-actions"><Link className="button" href="/catalog">Browse services</Link><Link className="button button-primary" href="/incidents">＋ New incident</Link></div>
      </div>
      <section className="grid grid-4" aria-label="Service desk metrics">
        <article className="panel metric" style={{ "--metric-color": "#1683c5" } as React.CSSProperties}><div className="metric-label">Open incidents</div><div className="metric-value">24</div><div className="metric-note"><span className="up">↓ 8%</span> from last week</div></article>
        <article className="panel metric" style={{ "--metric-color": "#4c9b64" } as React.CSSProperties}><div className="metric-label">SLA met this month</div><div className="metric-value">96.8%</div><div className="metric-note">Target: 95% <span className="up">· on track</span></div></article>
        <article className="panel metric" style={{ "--metric-color": "#d99b37" } as React.CSSProperties}><div className="metric-label">Requests awaiting approval</div><div className="metric-value">3</div><div className="metric-note">Oldest request · 1 day</div></article>
        <article className="panel metric" style={{ "--metric-color": "#7955a2" } as React.CSSProperties}><div className="metric-label">Changes this week</div><div className="metric-value">7</div><div className="metric-note">2 scheduled for today</div></article>
      </section>
      <div className="dashboard-lower">
        <section className="panel">
          <div className="panel-head"><span className="panel-title">Recently updated incidents</span><Link className="table-link" href="/incidents">View all →</Link></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Number</th><th>Short description</th><th>Priority</th><th>State</th><th>Assigned to</th><th>Updated</th></tr></thead>
              <tbody>{incidents.map((incident) => <tr key={incident.id}><td><Link className="record-id" href="/incidents">{incident.id}</Link></td><td>{incident.title}</td><td><span className="priority"><i className={`priority-mark ${incident.priority.toLowerCase()}`} />{incident.priority}</span></td><td><Status>{incident.state}</Status></td><td>{incident.assignee}</td><td className="muted">{incident.age}</td></tr>)}</tbody>
            </table>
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
        <Link className="quick-link" href="/requests"><span className="quick-icon">✓</span><span><strong>Approvals</strong><small>3 items need your review</small></span></Link>
        <Link className="quick-link" href="/changes"><span className="quick-icon">▤</span><span><strong>Change calendar</strong><small>Coordinate planned work</small></span></Link>
        <Link className="quick-link" href="/cmdb"><span className="quick-icon">▣</span><span><strong>Configuration items</strong><small>Browse the asset register</small></span></Link>
      </div>
      <p className="footer-note">Northstar is a fictional local demo. Records are stored in your local MongoDB instance only.</p>
    </div>
  );
}
