import { useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { ChevronRight, CloudOff, Handshake, House, LogOut, RefreshCw, ShieldCheck, UserRound, UsersRound, Wallet } from "lucide-react";
import "./Field.css";

const subscribe = (update: () => void) => {
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  };
};

// Demo queue: replace with the real offline store when sync is built.
const PENDING = "1 payment · LKR 1,000";
const TABS = [
  { label: "Home", Icon: House },
  { label: "Customers", Icon: UsersRound },
  { label: "Collections", Icon: Wallet },
  { label: "Recovery", Icon: Handshake },
];

export default function FieldProfile() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  const navigate = useNavigate();
  const [message, setMessage] = useState("");

  const retry = () =>
    setMessage(online ? "The sync service is not connected yet. Your payment is still waiting." : "You are offline. Connect to the internet and try again.");
  const logout = () => {
    if (window.confirm("1 payment has not synced. Log out anyway?")) navigate("/field/login");
  };

  return (
    <main className="field field-profile">
      <h1>Profile &amp; settings</h1>
      <p className="field-banner">
        <CloudOff size={15} /> {online ? "Online" : "Offline"} · 1 payment waiting to sync
      </p>
      <div className="field-body">
        <section className="field-card">
          <div className="field-person">
            <span><UserRound /></span>
            <div><h2>Kasun Jayasinghe</h2><p className="field-muted">Field Officer · FO-017</p></div>
          </div>
          <hr />
          <div className="field-row"><span>Assigned route</span><b>Maharagama</b></div>
          <div className="field-row"><span>Mobile</span><b>077 890 1234</b></div>
        </section>

        <h2>Offline &amp; sync</h2>
        <section className="field-card">
          <div className="field-row"><b>Connection</b><span className={`status ${online ? "status-current" : "field-offline"}`}>{online ? "Online" : "Offline"}</span></div>
          <div className="field-row"><span>Last synced</span><b>Today, 10:30</b></div>
          <div className="field-row"><span>Waiting to sync</span><b>{PENDING}</b></div>
          <p className="field-muted">Stored securely on this device. Sync resumes automatically when connected.</p>
          <button className="field-outline" onClick={retry}><RefreshCw size={18} /> Retry sync</button>
          {message && <p className="field-error" role="status">{message}</p>}
        </section>

        <section className="field-card">
          <button className="field-row" disabled><span>Language</span><b>English <ChevronRight size={14} /></b></button>
          <button className="field-row" disabled><span>Change password</span><ChevronRight size={14} /></button>
        </section>

        <div className="field-note">
          <ShieldCheck size={18} />
          <p>Sync your pending payment before logging out to keep your collection record up to date.</p>
        </div>
        <button className="field-outline" onClick={logout}><LogOut size={18} /> Log out</button>
      </div>
      <nav className="field-tabs" aria-label="Main">
        {TABS.map(({ label, Icon }) => (
          <button key={label} disabled><Icon size={20} />{label}</button>
        ))}
        <button className="active" aria-current="page"><UserRound size={20} />Profile</button>
      </nav>
    </main>
  );
}
