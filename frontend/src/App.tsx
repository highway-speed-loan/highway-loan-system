import { Link, Navigate, Route, Routes } from "react-router";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />

      <Route
        path="/admin"
        element={
          <main>
            <h1>A02 · Dashboard</h1>
            <p>Highway Speed Loan — Admin workspace</p>
            <Link to="/mobile">Open field officer interface</Link>
          </main>
        }
      />

      <Route
        path="/mobile"
        element={
          <main>
            <h1>M02 · Home dashboard</h1>
            <p>Highway Speed Loan — Field operations</p>
            <Link to="/admin">Open admin workspace</Link>
          </main>
        }
      />

      <Route
        path="*"
        element={
          <main>
            <h1>Page not found</h1>
            <Link to="/admin">Go to dashboard</Link>
          </main>
        }
      />
    </Routes>
  );
}
