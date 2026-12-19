"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [role, setRole] = useState<"worker" | "employer">("worker");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register" ? { fullName, email, password, role } : { email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse. Ongera ugerageze.");
      router.push("/dashboard");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setBusy(false); }
  }

  return <main className="account-page">
    <nav className="nav wrap"><Link className="brand" href="/"><span className="brand-mark">W</span> worklin<span className="brand-dot">.</span></Link><Link className="account-back" href="/">← Subira kuri Worklin</Link></nav>
    <div className="account-shell">
      <div className="account-intro"><div className="eyebrow dark">WORKLIN / YOUR NEXT CHAPTER</div><h1>{mode === "register" ? <>Akazi keza<br/><span gatangirira hano.</span></> : <>Murakaza neza<br/><span>muri Worklin.</span></>}</h1><p>{mode === "register" ? "Fungura konti nk'umukozi ushaka akazi cyangwa umukoresha ushaka abakozi." : "Injira muri konti yawe ukomeze urugendo rwawe."}</p><div className="account-perks"><span>✳ Gushaka akazi</span><span>✳ Gukoresha abakozi</span><span>✳ Gukurikirana amasaha</span></div></div>
      <form className="account-form" onSubmit={submit}>
        <div className="account-form-top"><h2>{mode === "register" ? "Fungura konti" : "Injira muri konti"}</h2><p>{mode === "register" ? "Byoroheje, byihuse kandi ni ubuntu ku bashaka akazi." : "Andika amakuru yawe yo kwinjira."}</p></div>
        {mode === "register" && <><div className="role-choice"><button type="button" className={role === "worker" ? "selected" : ""} onClick={() => setRole("worker")}><b>👤</b><strong>Nshaka akazi</strong><small>Worker account</small></button><button type="button" className={role === "employer" ? "selected" : ""} onClick={() => setRole("employer")}><b>▣</b><strong>Nshaka abakozi</strong><small>Employer account</small></button></div><label>Amazina yose<input required minLength={2} value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Amazina yawe" /></label></>}
        <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></label>
        <label>Ijambo ry'ibanga<input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Nibura inyuguti 8" /></label>
        {error && <div className="account-error" role="alert">{error}</div>}
        <button className="account-submit" disabled={busy}>{busy ? "Tegereza..." : mode === "register" ? "Fungura konti →" : "Injira →"}</button>
        <p className="account-switch">{mode === "register" ? "Usanzwe ufite konti?" : "Nta konti urafungura?"} <button type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setError(""); }}>{mode === "register" ? "Injira hano" : "Iyandikishe hano"}</button></p>
      </form>
    </div>
    <footer className="account-footer">WORKLIN — WORK ANYTIME. EARN EVERY HOUR.</footer>
  </main>;
}
