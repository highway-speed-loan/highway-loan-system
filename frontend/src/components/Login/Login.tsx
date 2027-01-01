import { useEffect, useState, type FormEvent } from "react";
import { ShieldCheck, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../../auth/useAuth";
import { useNavigate } from "react-router";
import logo from "../../assets/highway-speed-loan-logo.jpeg";
import { isBackendConfigured } from "../../services/apiClient";
import "./Login.css";

export default function Login() {
  const { error: authError, login, status } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showDevAdminBypass = !isBackendConfigured();

  useEffect(() => {
    if (status === "authenticated") {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [navigate, status]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setSubmitting(true);
    try {
      await login(email, password, remember);
      navigate("/admin/dashboard", { replace: true });
    } catch (loginError) {
      setMessage(
        loginError instanceof Error
          ? loginError.message
          : "Could not sign in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminBypass = () => {
    localStorage.setItem(
      "hsl_demo_user",
      JSON.stringify({
        name: "Dinesh Perera",
        role: "Administrator",
        branch: "Colombo Branch",
      })
    );
    navigate("/admin/dashboard");
  };

  return (
    <main className="login-page">

      {/* LEFT BRANDING PANEL */}
      <section className="login-brand-panel">

        <div className="login-brand">

          <img
            src={logo}
            alt="Highway Speed Loan logo"
            className="login-logo"
          />

          <div>
            <h2>Highway Speed Loan</h2>
            <span>SRI LANKA</span>
          </div>

        </div>

        <div className="login-brand-content">

          <h1>A clear view of every loan.</h1>

          <p>
            Your daily workspace for customers, repayments
            and responsible lending.
          </p>

          <div className="login-accent-line" />

        </div>

        <div className="login-brand-footer">
          <p>Colombo branch</p>
          <span>Staff access only · All amounts in LKR</span>
        </div>

      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="login-form-panel">

        <div className="login-content">

          <div className="login-card">

            <div className="login-card-heading">
              <h1>Welcome back</h1>
              <p>Sign in to your staff account.</p>
            </div>

            <form onSubmit={handleSubmit}>

              {/* EMAIL */}
              <div className="login-field">

                <label htmlFor="email">
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />

              </div>

              {/* PASSWORD */}
              <div className="login-field">

                <label htmlFor="password">
                  Password
                </label>

                <div className="password-input-wrapper">

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>

                </div>

              </div>

              {/* REMEMBER / FORGOT */}
              <div className="login-options">

                <label className="remember-option">

                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />

                  <span>Remember me</span>

                </label>

                <button
                  type="button"
                  className="forgot-password"
                  onClick={() =>
                    setMessage("Please contact your administrator to reset your password.")
                  }
                >
                  Forgot password?
                </button>

              </div>

              {(message || (status === "error" ? authError : "")) && (
                <p className="login-message" role="alert">
                  {message || authError}
                </p>
              )}

              {/* SIGN IN */}
              <button type="submit" className="login-submit" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign in"}
              </button>

              {showDevAdminBypass && (
                <button
                  type="button"
                  className="login-bypass"
                  onClick={handleAdminBypass}
                >
                  <span>Continue as Admin (Demo)</span>
                  <ArrowRight size={16} />
                </button>
              )}

            </form>

            {/* SECURITY NOTICE */}
            <div className="login-security">

              <ShieldCheck size={19} />

              <p>
                Access is based on your assigned role.
                Contact your administrator if you need
                help signing in.
              </p>

            </div>

          </div>

          <footer className="login-copyright">
            © 2026 Highway Speed Loan
          </footer>

        </div>

      </section>

    </main>
  );
}
