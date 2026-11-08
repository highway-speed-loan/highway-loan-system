import { Link, Navigate, Route, Routes } from "react-router";
import LoanManagement from "./pages/admin/LoanManagement";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin/loans" replace />} />

      <Route path="/admin" element={<Navigate to="/admin/loans" replace />} />

      <Route path="/admin/loans" element={<LoanManagement />} />

      <Route
        path="/mobile"
        element={
          <main className="loan-page">
            <h1>M02 · Home dashboard</h1>
            <p>Highway Speed Loan — Field operations</p>
            <Link to="/admin/loans">Open loan management</Link>
          </main>
        }
      />

      <Route
        path="*"
        element={
          <main className="loan-page">
            <h1>Page not found</h1>
            <Link to="/admin/loans">Go to loans</Link>
          </main>
        }
      />
    </Routes>
  );
}
