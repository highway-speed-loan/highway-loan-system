import { useState, type FormEvent } from "react";
import { Eye, EyeOff, ShieldCheck, UserRound } from "lucide-react";
import logo from "../../assets/highway-speed-loan-logo.jpeg";
import "./Field.css";

export default function FieldLogin() {
  const [officerId, setOfficerId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setMessage("Authentication service is not connected yet. Please contact your administrator.");
  };

  return (
    <main className="field field-login">
      <img src={logo} alt="" className="field-logo" />
      <h1>Highway<br />Speed Loan</h1>
      <p className="field-muted">FIELD OFFICER APP</p>
      <h2>Welcome back</h2>
      <p className="field-muted">Sign in to manage your daily collections.</p>
      <form onSubmit={submit}>
        <label htmlFor="officer">Officer ID</label>
        <div className="field-input">
          <input id="officer" required autoComplete="username" placeholder="FO-000" value={officerId} onChange={(e) => setOfficerId(e.target.value)} />
          <UserRound size={18} />
        </div>
        <label htmlFor="password">Password</label>
        <div className="field-input">
          <input id="password" required autoComplete="current-password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>
            {show ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>
        <button type="button" className="field-forgot" onClick={() => setMessage("Please contact your administrator to reset your password.")}>Forgot password?</button>
        {message && <p className="field-error" role="alert">{message}</p>}
        <button type="submit" className="field-submit">Sign in</button>
      </form>
      <div className="field-note">
        <ShieldCheck size={18} />
        <p>Connect to the internet to sign in. Once signed in, collections and visits can be saved offline.</p>
      </div>
      <footer>Secure access for authorized field officers</footer>
    </main>
  );
}
