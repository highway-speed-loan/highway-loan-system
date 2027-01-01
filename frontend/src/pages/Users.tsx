import { useState, type FormEvent } from "react";
import { INITIAL_USERS, type Role, type User } from "../data/usersData";
import "./Users.css";

const ROLES: Role[] = ["Admin", "Collections", "Recovery"];
const TITLES: Record<Role, string> = {
  Admin: "Administrator",
  Collections: "Collections officer",
  Recovery: "Recovery officer",
};
const PERMISSIONS: Record<Role, string> = {
  Admin: "Manage customers, loans, payments, receipts, overdue accounts, recovery, reports, users and settings.",
  Collections: "View customers and loans; record payments; print and reprint receipts. No user, settings or report access.",
  Recovery: "View customers, loans and overdue accounts; update assigned recovery cases and follow-up notes only.",
};
const CURRENT_EMAIL = "dinesh@highwayspeed.lk";
const EMPTY: User = { name: "", title: "", email: "", role: "Collections", active: true, lastAccess: "Never" };

export default function Users() {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("All roles");
  const [status, setStatus] = useState("All statuses");
  // original is null while creating a new user
  const [editing, setEditing] = useState<{ original: string | null; draft: User } | null>(null);
  const [error, setError] = useState("");

  const visible = users.filter(
    (u) =>
      `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()) &&
      (role === "All roles" || u.role === role) &&
      (status === "All statuses" || u.active === (status === "Active")),
  );
  const open = (user?: User) => {
    setError("");
    setEditing({ original: user?.email ?? null, draft: { ...(user ?? EMPTY) } });
  };
  const change = (update: Partial<User>) =>
    setEditing((e) => e && { ...e, draft: { ...e.draft, ...update } });

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const { original } = editing;
    const draft = { ...editing.draft, name: editing.draft.name.trim(), email: editing.draft.email.trim().toLowerCase() };
    if (!draft.name) return setError("Enter the staff member’s name.");
    if (users.some((u) => u.email === draft.email && u.email !== original))
      return setError("Another account already uses this email.");
    const previous = users.find((u) => u.email === original);
    if (!previous || previous.role !== draft.role) draft.title = TITLES[draft.role];
    setUsers((list) =>
      original ? list.map((u) => (u.email === original ? draft : u)) : [...list, draft],
    );
    setEditing(null);
  };
  const isSelf = editing?.original === CURRENT_EMAIL;

  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Users</h1>
          <p className="muted">Manage staff accounts, roles and access to the Colombo branch.</p>
        </div>
        <button className="primary-button" onClick={() => open()}>+ New user</button>
      </div>

      {editing && (
        <form className="card user-form" onSubmit={save}>
          <h2>{editing.original ? "Edit user" : "New user"}</h2>
          <label>Name
            <input required autoFocus value={editing.draft.name} onChange={(e) => change({ name: e.target.value })} />
          </label>
          <label>Email
            <input required type="email" readOnly={isSelf} value={editing.draft.email} onChange={(e) => change({ email: e.target.value })} />
          </label>
          <label>Role
            <select disabled={isSelf} value={editing.draft.role} onChange={(e) => change({ role: e.target.value as Role })}>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label>Status
            <select disabled={isSelf} value={editing.draft.active ? "Active" : "Inactive"} onChange={(e) => change({ active: e.target.value === "Active" })}>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </label>
          {error && <p className="user-error" role="alert">{error}</p>}
          <div className="action-row">
            <button className="primary-button" type="submit">Save user</button>
            <button className="secondary-button" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <section className="card register">
        <div className="filters">
          <input className="search" aria-label="Search staff" placeholder="Search staff name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option>All roles</option>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Staff member</th><th>Email</th><th>Role</th><th>Status</th><th>Last access</th><th>Action</th></tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.email}>
                  <td><b>{u.name}</b><small>{u.title}</small></td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td><span className={`status ${u.active ? "status-current" : "status-settled"}`}>{u.active ? "Active" : "Inactive"}</span></td>
                  <td>{u.lastAccess}</td>
                  <td><button className="text-button" onClick={() => open(u)}>Edit →</button></td>
                </tr>
              ))}
              {!visible.length && <tr><td colSpan={6} className="empty-row">No users match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="register-footer">
          <span>Showing {visible.length} of {users.length} users · {users.filter((u) => u.active).length} active accounts</span>
        </div>
      </section>

      <section className="card roles-card">
        <h2>Roles &amp; permissions</h2>
        <p className="muted">Admin has full access. Other roles are restricted to the work below.</p>
        {ROLES.map((r) => (
          <div className="role-row" key={r}>
            <b>{r}</b>
            <span className={`status ${r === "Admin" ? "status-current" : "status-settled"}`}>{r === "Admin" ? "Full access" : "Restricted"}</span>
            <p className="muted">{PERMISSIONS[r]}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
