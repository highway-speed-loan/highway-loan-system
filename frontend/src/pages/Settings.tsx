import { useState, type FormEvent } from "react";
import { ACTIVITIES } from "../data/activityData";
import "./Settings.css";

const KEY = "highway-loan-settings";
const DEFAULTS = { rate: "10", maxLoans: "2", minMonths: "1", maxMonths: "5" };
const PAGE_SIZE = 5;

function stored() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") } as typeof DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export default function Settings() {
  const [settings, setSettings] = useState(stored);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(ACTIVITIES.length / PAGE_SIZE));
  const rows = ACTIVITIES.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const field = (key: keyof typeof DEFAULTS, min: number, max: number, step = 1) => (
    <input
      type="number" required min={min} max={max} step={step} value={settings[key]}
      onChange={(e) => { setMessage(""); setSettings({ ...settings, [key]: e.target.value }); }}
    />
  );

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (Number(settings.minMonths) > Number(settings.maxMonths))
      return setMessage("Minimum duration cannot be longer than maximum duration.");
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
      setMessage("Settings saved in this browser.");
    } catch {
      setMessage("Settings could not be saved. Check your browser storage.");
    }
  };

  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Settings &amp; activity logs</h1>
          <p className="muted">Loan rules, reminder thresholds and an audit trail of staff activity.</p>
        </div>
        <button className="primary-button" type="submit" form="loan-settings">Save settings</button>
      </div>
      {message && <p className="settings-message" role="status">{message}</p>}

      <div className="settings-grid">
        <form id="loan-settings" className="card settings-card" onSubmit={save}>
          <h2>Loan settings</h2>
          <div className="settings-fields">
            <label>Monthly FLAT interest (%){field("rate", 0, 100, 0.01)}</label>
            <label>Maximum active loans / customer{field("maxLoans", 1, 10)}</label>
            <label>Minimum duration (months){field("minMonths", 1, 60)}</label>
            <label>Maximum duration (months){field("maxMonths", 1, 60)}</label>
            <label>Repayment calendar<input readOnly value="Calendar months" /></label>
          </div>
          <p className="muted">Interest = principal × monthly rate × calendar months. Total payable = principal + interest. Daily installment = total ÷ actual repayment days.</p>
          <p className="muted">Every calendar day, including holidays. First due: next day. Round to 2 decimals and adjust the final installment. Maximum {settings.maxLoans} active loans.</p>
        </form>

        <section className="card settings-card">
          <div className="settings-title">
            <h2>Notifications</h2>
            <span className="status status-current">Enabled</span>
          </div>
          <div className="settings-title"><b>Day 4 reminder</b><span className="status status-settled">Day 4 · End of day</span></div>
          <p className="muted">Email to customer; send SMS instead if no email is available.</p>
          <div className="settings-title"><b>Day 5 escalation</b><span className="status status-settled">Day 5 · End of day</span></div>
          <p className="muted">Recipients: owner and customer · Sent at day-5 threshold</p>
          <dl>
            <div><dt>Owner</dt><dd>Dinesh Perera</dd></div>
            <div><dt>Owner SMS number</dt><dd>077 123 4567</dd></div>
          </dl>
          <p className="muted">Count from the oldest unpaid due date. Partial payments do not clear remaining arrears. Send each alert once per overdue episode.</p>
        </section>
      </div>

      <section className="card register">
        <div className="settings-title log-head">
          <div><h2>Activity logs</h2><p className="muted">21 October 2026 · Latest first</p></div>
          <span className="status status-settled">Admin access only</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Staff member</th><th>Activity</th><th>Reference</th><th>Result</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.reference}>
                  <td><b>{a.time}</b></td><td>{a.staff}</td><td>{a.activity}</td><td>{a.reference}</td>
                  <td><span className="status status-current">{a.result}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="register-footer">
          <span>Showing {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + rows.length} of {ACTIVITIES.length} activities for 21 Oct 2026</span>
          <span>
            <button className="text-button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <b className="log-page">{page + 1}</b>
            <button className="text-button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
          </span>
        </div>
      </section>
    </main>
  );
}
