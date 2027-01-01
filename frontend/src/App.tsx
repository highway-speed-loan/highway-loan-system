import logo from "./assets/highway-speed-loan-logo.jpeg";
import Login from "./components/Login/Login";
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerAccount from './pages/CustomerAccount';
import EditCustomer from './pages/EditCustomer';
import Payments from './pages/Payments';
import ReceiptsPrinter from './pages/ReceiptsPrinter';
import OverdueAccounts from './pages/OverdueAccounts';
import DebtRecovery from './pages/DebtRecovery';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Settings from './pages/Settings';
import FieldLogin from './pages/field/FieldLogin';
import FieldProfile from './pages/field/FieldProfile';
import RecordPayment from './pages/RecordPayment';
import ReviewPayment from './pages/ReviewPayment';
import SavingPayment from './pages/SavingPayment';
import PaymentSuccess from './pages/PaymentSuccess';
import MobileReceipt from './pages/MobileReceipt';
import PendingSyncPayment from './pages/PendingSyncPayment';
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import { useAuth } from "./auth/useAuth";
import { isBackendConfigured } from "./services/apiClient";

type Loan = {
  id: string;
  customer: string;
  principal: number;
  term: number;
  total: number;
  balance: number;
  status: "Current" | "Overdue" | "Settled";
};
type Request = {
  id: string;
  customer: string;
  customerId: string;
  principal: number;
  term: number;
  activeLoans: number;
  submitted: string;
  state: "pending" | "approved" | "returned";
  reason?: string;
};
type Store = { loans: Loan[]; requests: Request[]; nextRequest: number };

const seed: Store = {
  loans: [
    {
      id: "LN-1048",
      customer: "Nimal Perera",
      principal: 60000,
      term: 2,
      total: 72000,
      balance: 48000,
      status: "Current",
    },
    {
      id: "LN-1047",
      customer: "Kumari Jayasinghe",
      principal: 45000,
      term: 1,
      total: 49500,
      balance: 24750,
      status: "Overdue",
    },
    {
      id: "LN-1046",
      customer: "Mohamed Rizwan",
      principal: 90000,
      term: 3,
      total: 117000,
      balance: 94900,
      status: "Overdue",
    },
    {
      id: "LN-1045",
      customer: "Sanduni Silva",
      principal: 30000,
      term: 1,
      total: 33000,
      balance: 11000,
      status: "Current",
    },
    {
      id: "LN-1044",
      customer: "Sunil Fernando",
      principal: 50000,
      term: 2,
      total: 60000,
      balance: 39000,
      status: "Current",
    },
    {
      id: "LN-1043",
      customer: "Nimal Perera",
      principal: 20000,
      term: 1,
      total: 22000,
      balance: 0,
      status: "Settled",
    },
  ],
  requests: [
    {
      id: "REQ-0021",
      customer: "Nimal Perera",
      customerId: "CUS-001",
      principal: 30000,
      term: 2,
      activeLoans: 1,
      submitted: "Submitted today",
      state: "pending",
    },
    {
      id: "REQ-0022",
      customer: "Dilini Fernando",
      customerId: "CUS-004",
      principal: 20000,
      term: 1,
      activeLoans: 0,
      submitted: "Submitted today",
      state: "pending",
    },
  ],
  nextRequest: 23,
};

function getStored(): Store {
  try {
    const value = localStorage.getItem("highway-loan-demo");
    return value ? (JSON.parse(value) as Store) : seed;
  } catch {
    return seed;
  }
}
const money = (amount: number) =>
  `LKR ${amount.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const compact = (amount: number) => `LKR ${amount.toLocaleString("en-LK")}`;
const installmentCount = (term: number) => term * 30 + 1;
const repayment = (principal: number, term: number) =>
  principal * (1 + term * 0.1);

function App() {
  const [store, setStore] = useState<Store>(getStored);
  useEffect(() => {
    localStorage.setItem("highway-loan-demo", JSON.stringify(store));
    window.dispatchEvent(new Event("loan-store-updated"));
  }, [store]);
  const addRequest = (request: Omit<Request, "id" | "submitted" | "state">) => {
    const id = `REQ-${String(store.nextRequest).padStart(4, "0")}`;
    setStore((current) => ({
      ...current,
      nextRequest: current.nextRequest + 1,
      requests: [
        ...current.requests,
        { ...request, id, submitted: "Submitted today", state: "pending" },
      ],
    }));
    return id;
  };
  const changeRequest = (id: string, update: Partial<Request>) =>
    setStore((current) => ({
      ...current,
      requests: current.requests.map((request) =>
        request.id === id ? { ...request, ...update } : request,
      ),
    }));
  const approveRequest = (request: Request) =>
    changeRequest(request.id, { state: "approved" });
  return (
    <Routes>
<Route path="/" element={<Navigate to="/login" replace />} />
<Route path="/login" element={<Login />} />
      <Route path="/field" element={<Navigate to="/field/login" replace />} />
      <Route path="/field/login" element={<FieldLogin />} />
      <Route path="/field/profile" element={<FieldProfile />} />
<Route element={<RequireAuth />}>
      <Route path="/admin/users" element={<Shell><Users /></Shell>} />
      <Route path="/admin/settings" element={<Shell><Settings /></Shell>} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route
        path="/admin/dashboard"
        element={
          <Shell>
            <Dashboard />
          </Shell>
        }
      />
      <Route
     path="/admin/customers"
     element={
       <Shell>
         <Customers />
       </Shell>
     }
     />
     <Route
        path="/admin/customers/new"
        element={
          <Shell>
            <EditCustomer/>
          </Shell>
        }
      />
      <Route
        path="/admin/customers/:id"
        element={
          <Shell>
            <CustomerAccount/>
          </Shell>
        }
      />
      <Route
        path="/admin/customers/:id/edit"
        element={
          <Shell>
            <EditCustomer/>
          </Shell>
        }
      /> 
      <Route
        path="/admin/payments"
        element={
          <Shell>
            <Payments />
          </Shell>
        }
      />
      <Route
        path="/admin/payments/receipts"
        element={
          <Shell>
            <ReceiptsPrinter key="printer-connected" />
          </Shell>
        }
      />
      <Route
        path="/admin/payments/receipts/unavailable"
        element={
          <Shell>
            <ReceiptsPrinter key="printer-unavailable" />
          </Shell>
        }
      />
      <Route
        path="/admin/overdue"
        element={
          <Shell>
            <OverdueAccounts />
          </Shell>
        }
      />
      <Route
        path="/admin/recovery"
        element={
          <Shell>
            <DebtRecovery />
          </Shell>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <Shell>
            <Reports />
          </Shell>
        }
      />     
     <Route
        path="/admin/loans"
        element={
          <Shell>
            <LoanList store={store} />
          </Shell>
        }
      />
      <Route
        path="/admin/loans/new"
        element={
          <Shell>
            <CreateLoan onCreate={addRequest} />
          </Shell>
        }
      />
      <Route
        path="/admin/approvals"
        element={
          <Shell>
            <Approvals store={store} />
          </Shell>
        }
      />
      <Route
        path="/admin/approvals/:id"
        element={
          <Shell>
            <Review store={store} onApprove={approveRequest} />
          </Shell>
        }
      />
      <Route
        path="/admin/approvals/:id/approved"
        element={
          <Shell>
            <Approved store={store} />
          </Shell>
        }
      />
      <Route
        path="/admin/approvals/:id/return"
        element={
          <Shell>
            <ReturnCorrection store={store} onReturn={changeRequest} />
          </Shell>
        }
      />
      <Route path="/mobile/payments/record" element={<RecordPayment />} />
      <Route path="/mobile/payments/review" element={<ReviewPayment />} />
      <Route path="/mobile/payments/saving" element={<SavingPayment />} />
      <Route path="/mobile/payments/success" element={<PaymentSuccess />} />
      <Route path="/mobile/payments/receipt" element={<MobileReceipt />} />
      <Route path="/mobile/payments/pending-sync" element={<PendingSyncPayment />} />
      <Route path="/mobile/pending-sync" element={<Navigate to="/mobile/payments/pending-sync" replace />} />
      <Route path="/mobile/payments/saved" element={<Navigate to="/mobile/payments/pending-sync" replace />} />
      <Route path="/mobile/payment-receipt" element={<Navigate to="/mobile/payments/receipt" replace />} />
      <Route path="/mobile/payment-success" element={<Navigate to="/mobile/payments/success" replace />} />
      <Route path="/mobile/saving-payment" element={<Navigate to="/mobile/payments/saving" replace />} />
      <Route path="/mobile/review-payment" element={<Navigate to="/mobile/payments/review" replace />} />
      <Route path="/mobile/payments" element={<Navigate to="/mobile/payments/record" replace />} />
      <Route path="/mobile/record-payment" element={<Navigate to="/mobile/payments/record" replace />} />
      <Route path="/mobile" element={<Navigate to="/mobile/payments/record" replace />} />
      <Route
        path="*"
        element={
          <Shell>
            <main className="content">
              <h1>Page not found</h1>
              <Link to="/admin/loans">Go to loans</Link>
            </main>
          </Shell>
        }
      />
      </Route>
    </Routes>
  );
}

function RequireAuth() {
  const { status, user } = useAuth();
  const hasDemoSession =
    !isBackendConfigured() && Boolean(localStorage.getItem("hsl_demo_user"));

  if (status === "loading") {
    return <main className="content">Checking your sign-in...</main>;
  }
  if (!hasDemoSession && (status !== "authenticated" || !user)) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const isDashboard = pathname === "/admin/dashboard";
  const isCustomers = pathname.startsWith("/admin/customers");
  const isPayments = pathname.startsWith("/admin/payments");
  const isOverdue = pathname.startsWith("/admin/overdue");
  const isRecovery = pathname.startsWith("/admin/recovery");
  const isReports = pathname.startsWith("/admin/reports");
  const isUsers = pathname === "/admin/users";
  const isSettings = pathname === "/admin/settings";
  const isLoansSection =
    !isDashboard &&
    !isCustomers &&
    !isPayments &&
    !isOverdue &&
    !isRecovery &&
    !isReports &&
    !isUsers &&
    !isSettings;

  const sectionLabel = isUsers
    ? "Users"
    : isSettings
    ? "Settings"
    : isDashboard
    ? "Dashboard"
    : isCustomers
      ? "Customers"
      : isPayments
        ? "Payments"
        : isOverdue
          ? "Overdue"
          : isRecovery
            ? "Debt recovery"
            : isReports
              ? "Reports"
              : pathname.startsWith("/admin/approvals")
                ? "Approvals"
                : "Loans";

  const handleLogout = async () => {
    setLogoutError("");
    if (
      !user &&
      !isBackendConfigured() &&
      localStorage.getItem("hsl_demo_user")
    ) {
      localStorage.removeItem("hsl_demo_user");
      navigate("/login", { replace: true });
      return;
    }

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Could not sign out.",
      );
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/admin/dashboard">
          <img
            src={logo}
            alt="Highway Speed Loan logo"
            className="brand-mark"
            style={{ border: "2px solid #eee", objectFit: "cover" }}
          />
          <span>
            <b>Highway Speed</b>
            <small>LOAN MANAGEMENT</small>
          </span>
        </Link>
        <nav className="side-nav">
          <Link
            className={isDashboard ? "active" : ""}
            to="/admin/dashboard"
          >
            <span>▦</span>Dashboard
          </Link>
          <Link
            className={isCustomers ? "active" : ""}
            to="/admin/customers"
          >
            <span>♧</span>Customers
          </Link>
          <Link
            className={isLoansSection ? "active" : ""}
            to="/admin/loans"
          >
            <span>♙</span>Loans
          </Link>
          <Link className="sub-link" to="/admin/approvals">
            Approvals · <PendingCount />
          </Link>
          <Link
            className={isPayments ? "active" : ""}
            to="/admin/payments"
          >
            <span>▣</span>Payments
          </Link>
          <Link className="sub-link" to="/admin/payments/receipts">
            Receipts &amp; printer
          </Link>
          <Link
            className={isOverdue ? "active" : ""}
            to="/admin/overdue"
          >
            <span>◷</span>Overdue
          </Link>
          <Link
            className={isRecovery ? "active" : ""}
            to="/admin/recovery"
          >
            <span>♧</span>Recovery
          </Link>
          <Link
            className={isReports ? "active" : ""}
            to="/admin/reports"
          >
            <span>▥</span>Reports
          </Link>
          <Link className={isUsers ? "active" : ""} to="/admin/users">
            <span>♙</span>Users
          </Link>
          <Link className={isSettings ? "active" : ""} to="/admin/settings">
            <span>⚙</span>Settings
          </Link>
        </nav>
        <div className="branch">
          <small>COLOMBO BRANCH</small>
          <span>Sri Lanka · LKR</span>
          <span>Secure staff workspace</span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div>Highway Speed Loan / {sectionLabel}</div>
          <div className="profile">
            <span>21 Oct 2026 · End of day</span>
            <i>{user?.email.slice(0, 2).toUpperCase() ?? "AD"}</i>
            <span>
              <b>{user?.email}</b>
              <small>{user?.role === "admin" ? "Administrator" : user?.role}</small>
            </span>
            {logoutError && <span role="alert">{logoutError}</span>}
            <button
              type="button"
              className="text-button profile-signout"
              onClick={() => void handleLogout()}
            >
              Sign out
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
function PendingCount() {
  const [count, setCount] = useState(
    () =>
      getStored().requests.filter((item) => item.state === "pending").length,
  );
  useEffect(() => {
    const update = () =>
      setCount(
        getStored().requests.filter((item) => item.state === "pending").length,
      );
    window.addEventListener("storage", update);
    window.addEventListener("loan-store-updated", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("loan-store-updated", update);
    };
  }, []);
  return count;
}
function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
function PrimaryLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="primary-button" to={to}>
      {children}
    </Link>
  );
}

function LoanList({ store }: { store: Store }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [duration, setDuration] = useState("All durations");
  const [tab, setTab] = useState("active");
  const visible = useMemo(
    () =>
      store.loans.filter(
        (loan) =>
          (tab === "active"
            ? loan.status !== "Settled"
            : loan.status === "Settled") &&
          `${loan.id} ${loan.customer}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (status === "All statuses" || loan.status === status) &&
          (duration === "All durations" || `${loan.term} mo` === duration),
      ),
    [store.loans, tab, search, status, duration],
  );
  const activeLoans = store.loans.filter((loan) => loan.status !== "Settled");
  const pending = store.requests.filter(
    (request) => request.state === "pending",
  );
  return (
    <main className="content">
      <Heading
        title="Loans"
        subtitle="Track loan schedules, repayments and outstanding balances."
      >
        <PrimaryLink to="/admin/loans/new">
          <b>＋</b> Create loan
        </PrimaryLink>
      </Heading>
      <div className="tabs">
        <button
          className={tab === "active" ? "selected" : ""}
          onClick={() => setTab("active")}
        >
          Active loans
        </button>
        <Link className="tab-link" to="/admin/approvals">
          Pending approvals&nbsp; <b>{pending.length}</b>
        </Link>
      </div>
      <div className="metric-row">
        <div>
          <b>
            Total principal issued:{" "}
            {compact(
              store.loans.reduce((sum, loan) => sum + loan.principal, 0),
            )}
          </b>
        </div>
        <div>
          <b>
            Outstanding:{" "}
            {compact(store.loans.reduce((sum, loan) => sum + loan.balance, 0))}
          </b>
        </div>
      </div>
      <section className="card register">
        <div className="filters">
          <input
            className="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="⌕  Search loan ID or customer"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option>All statuses</option>
            <option>Current</option>
            <option>Overdue</option>
            <option>Settled</option>
          </select>
          <select
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          >
            <option>All durations</option>
            {[1, 2, 3, 4, 5].map((month) => (
              <option key={month}>{month} mo</option>
            ))}
          </select>
          <select defaultValue="Start date">
            <option>Start date</option>
            <option>Newest first</option>
            <option>Oldest first</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Loan / Customer</th>
                <th>Principal (LKR)</th>
                <th>Term</th>
                <th>Total (LKR)</th>
                <th>Balance (LKR)</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((loan) => (
                <tr key={loan.id}>
                  <td>
                    <b>{loan.id}</b>
                    <small>{loan.customer}</small>
                  </td>
                  <td>{money(loan.principal)}</td>
                  <td>{loan.term} mo</td>
                  <td>{money(loan.total)}</td>
                  <td>{money(loan.balance)}</td>
                  <td>
                    <span
                      className={`status status-${loan.status.toLowerCase()}`}
                    >
                      {loan.status}
                    </span>
                  </td>
                  <td>
                    <button className="text-button" onClick={() => {}}>
                      View →
                    </button>
                  </td>
                </tr>
              ))}
              {!visible.length && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    No loans match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="register-footer">
          <span>
            Showing {visible.length} of {store.loans.length} loans ·{" "}
            {activeLoans.length} active, including{" "}
            {store.loans.filter((loan) => loan.status === "Overdue").length}{" "}
            overdue
          </span>
          <span>
            Previous&nbsp;&nbsp;&nbsp; <b>1</b>&nbsp;&nbsp;&nbsp; Next
          </span>
        </div>
      </section>
      <section className="terms">
        <b>Standard loan terms</b>
        <p>
          Configurable monthly flat interest · 1–5 calendar months · Due every
          day, starting the next day · Maximum 2 active loans.
        </p>
      </section>
    </main>
  );
}

function CreateLoan({
  onCreate,
}: {
  onCreate: (request: Omit<Request, "id" | "submitted" | "state">) => string;
}) {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState("Nimal Perera");
  const [principal, setPrincipal] = useState("30000");
  const [term, setTerm] = useState(2);
  const [date, setDate] = useState("2026-10-21");
  const amount = Math.max(0, Number(principal) || 0);
  const total = repayment(amount, term);
  const count = installmentCount(term);
  const daily = total / count;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onCreate({
      customer,
      customerId:
        customer === "Nimal Perera"
          ? "CUS-001"
          : customer === "Dilini Fernando"
            ? "CUS-004"
            : "CUS-006",
      principal: amount,
      term,
      activeLoans: customer === "Nimal Perera" ? 1 : 0,
    });
    navigate("/admin/approvals");
  };
  return (
    <main className="content">
      <div className="breadcrumb">
        <Link to="/admin/loans">← &nbsp;Loans</Link> / Create loan
      </div>
      <Heading
        title="Create loan"
        subtitle="Review the loan terms and calculated repayment schedule before saving."
      >
        <span className="draft-label">Unsaved draft</span>
      </Heading>
      <form onSubmit={submit} className="create-layout">
        <div className="create-left">
          <section className="card loan-info">
            <h2>Loan information</h2>
            <p className="muted">
              Required fields are marked with an asterisk.
            </p>
            <label>
              Customer *
              <select
                value={customer}
                onChange={(event) => setCustomer(event.target.value)}
              >
                <option>Nimal Perera</option>
                <option>Dilini Fernando</option>
                <option>Kumari Jayasinghe</option>
              </select>
            </label>
            <p className="eligibility">
              <b>Eligible</b> &nbsp;{" "}
              {customer === "Nimal Perera"
                ? "1 / 2 active loans · This would be the second."
                : "0 / 2 active loans · This would be the first."}
            </p>
            <div className="form-grid">
              <label>
                Principal amount (LKR) *
                <input
                  type="number"
                  min="1000"
                  step="100"
                  value={principal}
                  onChange={(event) => setPrincipal(event.target.value)}
                  required
                />
              </label>
              <label>
                Duration *
                <select
                  value={term}
                  onChange={(event) => setTerm(Number(event.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((month) => (
                    <option key={month} value={month}>
                      {month} {month === 1 ? "month" : "months"}
                    </option>
                  ))}
                </select>
                <small>Allowed: 1–5 months</small>
              </label>
              <label>
                Monthly FLAT interest
                <input value="10% · Fixed" readOnly />
              </label>
              <label>
                Start / disbursement date *
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
            </div>
          </section>
          <div className="notice">
            <b>ⓘ &nbsp; Daily schedule convention</b>
            <p>
              Calendar months. Collect every day, including holidays, starting
              the next day. This draft has {count} installments:{" "}
              {new Date(
                new Date(`${date}T00:00:00`).setDate(
                  new Date(`${date}T00:00:00`).getDate() + 1,
                ),
              ).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
              –
              {new Date(
                new Date(`${date}T00:00:00`).setDate(
                  new Date(`${date}T00:00:00`).getDate() + count,
                ),
              ).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
              .
            </p>
          </div>
          <div className="action-row">
            <button className="primary-button" type="submit">
              Submit for approval
            </button>
            <Link className="secondary-button" to="/admin/loans">
              Cancel
            </Link>
          </div>
        </div>
        <div className="create-right">
          <section className="card calc-card">
            <div className="card-title">
              <h2>Repayment calculation</h2>
              <span className="status status-current">Calculated</span>
            </div>
            <div className="daily-box">
              <small>Daily installment</small>
              <strong>{money(daily)}</strong>
              <span>
                Final installment: {money(total - daily * (count - 1))}
              </span>
            </div>
            <div className="total-box">
              <b>Total repayment</b>
              <strong>{money(total)}</strong>
            </div>
            <dl className="calc-rows">
              <div>
                <dt>Principal</dt>
                <dd>{money(amount)}</dd>
              </div>
              <div>
                <dt>Monthly rate × duration</dt>
                <dd>10% × {term} months</dd>
              </div>
              <div>
                <dt>Total interest</dt>
                <dd>{money(amount * term * 0.1)}</dd>
              </div>
              <small>
                {amount.toLocaleString()} × 10% × {term} ={" "}
                {(amount * term * 0.1).toLocaleString()}
              </small>
              <div>
                <dt>Scheduled daily installments</dt>
                <dd>{count}</dd>
              </div>
              <div>
                <dt>First collection</dt>
                <dd>
                  {new Date(
                    new Date(`${date}T00:00:00`).setDate(
                      new Date(`${date}T00:00:00`).getDate() + 1,
                    ),
                  ).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </dd>
              </div>
              <div>
                <dt>Final collection</dt>
                <dd>
                  {new Date(
                    new Date(`${date}T00:00:00`).setDate(
                      new Date(`${date}T00:00:00`).getDate() + count,
                    ),
                  ).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </dd>
              </div>
            </dl>
          </section>
          <p className="calc-footnote">
            Requests enter the portfolio only after approval and disbursement.
            The schedule uses the actual disbursement date; any rounding
            adjustment is applied to the final installment.
          </p>
        </div>
      </form>
    </main>
  );
}

function Approvals({ store }: { store: Store }) {
  const requests = store.requests.filter((item) => item.state === "pending");
  return (
    <main className="content">
      <Heading
        title="Loan approvals"
        subtitle="Review the customer and repayment terms before authorising a loan."
      />
      <div className="tabs approvals-tabs">
        <button className="selected">
          Pending review&nbsp; {requests.length}
        </button>
        <Link className="tab-link" to="/admin/loans">
          Active loans
        </Link>
        <Link className="tab-link" to="/admin/loans/new">
          Create loan request
        </Link>
      </div>
      <section className="card approvals-card">
        <div className="approval-head">
          <h2>
            {requests.length === 1
              ? "One request awaiting review"
              : "Awaiting your review"}
          </h2>
          <span>Admin only</span>
        </div>
        {requests.length ? (
          <>
            <div className="approval-grid approval-labels">
              <span>Customer / Request</span>
              <span>Principal</span>
              <span>Term</span>
              <span>Active loans</span>
              <span>Next action</span>
            </div>
            {requests.map((request) => (
              <div className="approval-grid approval-row" key={request.id}>
                <div>
                  <b>{request.customer}</b>
                  <small>
                    {request.id} · {request.submitted}
                  </small>
                </div>
                <strong>{compact(request.principal)}</strong>
                <span>
                  {request.term} {request.term === 1 ? "month" : "months"}
                </span>
                <span>{request.activeLoans} of 2</span>
                <Link
                  className="review-link"
                  to={`/admin/approvals/${request.id}`}
                >
                  Review {request.id}
                </Link>
              </div>
            ))}
          </>
        ) : (
          <div className="empty-approvals">
            No requests are waiting for review.{" "}
            <Link to="/admin/loans/new">Create a loan request</Link>
          </div>
        )}
      </section>
      <section className="approval-note">
        <h2>Approve with a clear record.</h2>
        <p>
          Only administrators can approve a loan. The reviewer, decision time
          and any correction reason remain in the audit history. Approval does
          not record a disbursement.
        </p>
      </section>
    </main>
  );
}

function Review({
  store,
  onApprove,
}: {
  store: Store;
  onApprove: (request: Request) => void;
}) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const request = store.requests.find((item) => item.id === id);
  if (!request)
    return (
      <main className="content">
        <h1>Request not found</h1>
        <Link to="/admin/approvals">Back to approvals</Link>
      </main>
    );
  if (request.state === "approved")
    return <Navigate to={`/admin/approvals/${id}/approved`} replace />;
  if (request.state === "returned")
    return <Navigate to="/admin/approvals" replace />;
  const total = repayment(request.principal, request.term);
  const count = installmentCount(request.term);
  const d = new Date("2026-10-21T00:00:00");
  const first = new Date(d);
  first.setDate(first.getDate() + 1);
  const last = new Date(d);
  last.setDate(last.getDate() + count);
  const approve = () => {
    onApprove(request);
    navigate(`/admin/approvals/${id}/approved`);
  };
  return (
    <main className="content">
      <Heading
        title="Review loan request"
        subtitle={`${request.id} · ${request.customer} · ${request.customerId} · Pending approval`}
      />
      <div className="review-layout">
        <section className="card review-summary">
          <h2>{compact(request.principal)}</h2>
          <p>Principal · Proposed disbursement 21 Oct 2026</p>
          <hr />
          <div>
            <span>Monthly flat interest</span>
            <b>10%</b>
          </div>
          <div>
            <span>Term</span>
            <b>
              {request.term} calendar {request.term === 1 ? "month" : "months"}
            </b>
          </div>
          <div>
            <span>Interest amount</span>
            <b>{compact(total - request.principal)}</b>
          </div>
          <div>
            <span>Total repayable</span>
            <b>{compact(total)}</b>
          </div>
          <hr />
          <div>
            <span>First collection</span>
            <b>
              {first.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </b>
          </div>
          <div>
            <span>Last collection</span>
            <b>
              {last.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </b>
          </div>
          <div>
            <span>Daily installments</span>
            <b>{count}</b>
          </div>
          <p className="installment-copy">
            Installments 1–{count - 1}: {money(total / count)} each. Final
            installment: {money(total - (total / count) * (count - 1))}.
          </p>
        </section>
        <section className="card before-approval">
          <h2>Before approval</h2>
          <span className="ready-chip">Ready for review</span>
          <p>01 &nbsp; Verify identity and borrower photograph</p>
          <p>
            02 &nbsp; {request.activeLoans} active{" "}
            {request.activeLoans === 1 ? "loan" : "loans"}; this would be the{" "}
            {request.activeLoans === 1 ? "second" : "first"}
          </p>
          <p>03 &nbsp; Check dates and repayment schedule</p>
          <hr />
          <p className="muted">
            The schedule is finalised at disbursement. Collections include every
            calendar day.
          </p>
          <button className="primary-button full-width" onClick={approve}>
            Approve request
          </button>
          <Link
            className="secondary-button full-width"
            to={`/admin/approvals/${id}/return`}
          >
            Return for correction
          </Link>
        </section>
      </div>
    </main>
  );
}

function Approved({ store }: { store: Store }) {
  const { id = "" } = useParams();
  const request = store.requests.find((item) => item.id === id);
  if (!request) return <Navigate to="/admin/approvals" replace />;
  return (
    <main className="content">
      <Heading
        title="Request approved"
        subtitle={`${id} · Decision recorded by M. H. B. Premerathna`}
      />
      <section className="card approved-card">
        <span className="ready-chip">Approved</span>
        <h2>Ready for the next step.</h2>
        <p className="approved-lede">
          {request.customer}’s {compact(request.principal)} loan request is
          approved. No funds have been recorded as disbursed.
        </p>
        <hr />
        <div>
          <span>Request reference</span>
          <b>{id}</b>
        </div>
        <div>
          <span>Principal approved</span>
          <b>{compact(request.principal)}</b>
        </div>
        <div>
          <span>Status</span>
          <b>Awaiting disbursement</b>
        </div>
        <p className="muted">
          When disbursement is confirmed, the system generates the daily
          schedule from the actual disbursement date.
        </p>
        <div className="action-row">
          <Link className="primary-button" to="/admin/approvals">
            Back to approvals
          </Link>
          <Link className="secondary-button" to="/admin/loans">
            View loan register
          </Link>
        </div>
      </section>
    </main>
  );
}

function ReturnCorrection({
  store,
  onReturn,
}: {
  store: Store;
  onReturn: (id: string, update: Partial<Request>) => void;
}) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [reason, setReason] = useState(
    "Please confirm the customer’s current address before resubmitting.",
  );
  const request = store.requests.find((item) => item.id === id);
  if (!request || request.state !== "pending")
    return <Navigate to="/admin/approvals" replace />;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onReturn(id, { state: "returned", reason });
    navigate("/admin/approvals");
  };
  return (
    <main className="content">
      <Heading
        title="Return for correction"
        subtitle={`${id} · Explain what must change before approval.`}
      />
      <form className="card return-card" onSubmit={submit}>
        <label>
          Reason *
          <textarea
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <p className="muted">
          The request remains unapproved. Your reason is visible to the staff
          member who submitted it.
        </p>
        <div className="action-row">
          <button className="primary-button" type="submit">
            Return to staff
          </button>
          <Link className="secondary-button" to={`/admin/approvals/${id}`}>
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}

export default App;
