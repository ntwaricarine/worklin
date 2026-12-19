"use client";

import { useEffect, useState } from "react";

type Job = { _id: string; title: string; company: string; location: string; type: string; description: string; hourlyRate?: number };
type Application = { _id: string; jobId: string; jobTitle: string; company: string; workerName: string; workerEmail: string; status: string; message?: string; createdAt: string };
type Session = { _id: string; jobTitle: string; company: string; workerName: string; startAt: string; endAt?: string; hoursWorked: number; overtimeHours: number; earnings: number; status: string; hourlyRate: number };
type Account = { role: "worker" | "employer" | "admin" };
const money = (v: number) => new Intl.NumberFormat("en-RW", { style: "currency", currency: "RWF", maximumFractionDigits: 0 }).format(v || 0);

export default function WorkTools({ role }: Account) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedJob, setSelectedJob] = useState("");
  const [breakMinutes, setBreakMinutes] = useState("0");
  const [stats, setStats] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<Array<{id:string;fullName:string;email:string;role:string;status:string}>>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const [a, w] = await Promise.all([fetch("/api/applications", { cache: "no-store" }), fetch("/api/work", { cache: "no-store" })]);
      const ad = await a.json(); const wd = await w.json();
      if (a.ok) setApplications(ad.applications || []);
      if (w.ok) setSessions(wd.sessions || []);
      if (role === "worker") {
        const j = await fetch("/api/jobs", { cache: "no-store" }); const jd = await j.json();
        if (j.ok) setJobs(jd.jobs || []);
      }
      if (role === "admin") {
        const r = await fetch("/api/admin/overview", { cache: "no-store" }); const d = await r.json();
        if (r.ok) { setStats(d.stats || {}); setUsers(d.users || []); }
      }
    } catch { setError("Ntibyashobotse kuvugurura amakuru. Ongera ugerageze."); }
  }
  useEffect(() => { refresh(); }, [role]);

  async function post(url: string, body: unknown, method = "POST") {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Igikorwa nticyakunze.");
      setMessage("Igikorwa cyabitswe neza."); await refresh(); return data;
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); return null; }
    finally { setBusy(false); }
  }

  if (role === "worker") {
    const accepted = applications.filter(a => a.status === "accepted");
    const active = sessions.find(s => s.status === "working");
    return <section className="work-tools">
      <div className="work-tools-heading"><div><div className="eyebrow dark">YOUR WORK JOURNEY</div><h2>Akazi n'amasaha <span>wakoze.</span></h2><p>Saba akazi, utangire amasaha umaze kwemererwa n'umukoresha, ubone n'amafaranga wabonye.</p></div><button onClick={refresh}>↻ Kuvugurura</button></div>
      {error && <p className="work-message error">{error}</p>}{message && <p className="work-message success">{message}</p>}
      <div className="work-tools-grid">
        <article className="work-panel"><h3>Akazi ushobora gusaba</h3><p>Hitamo akazi kagushimishije.</p>
          {jobs.filter(j => !applications.some(a => a.jobId === j._id)).map(j => <div className="work-list-item" key={j._id}><div><strong>{j.title}</strong><small>{j.company} · {j.location}</small>{j.hourlyRate ? <small>{money(j.hourlyRate)} / isaha</small> : null}</div><button disabled={busy} onClick={() => post("/api/applications", {jobId:j._id})}>Saba akazi</button></div>)}
          {!jobs.length && <div className="work-empty">Nta kazi kabonetse ubu.</div>}
        </article>
        <article className="work-panel"><h3>Start Work / End Work</h3><p>Clock-in na clock-out bikorwa gusa ku kazi wemerewe.</p>
          {active ? <><div className="active-shift"><span className="active-dot"/> URI MU KAZI</div><strong>{active.jobTitle}</strong><small>Watangiye: {new Date(active.startAt).toLocaleString("rw-RW")}</small><label className="work-label">Iminota y'akaruhuko<input type="number" min="0" max="720" value={breakMinutes} onChange={e=>setBreakMinutes(e.target.value)}/></label><button className="work-action danger" disabled={busy} onClick={() => post("/api/work", {action:"end",breakMinutes:Number(breakMinutes)})}>End Work →</button></> :
          <><label className="work-label">Hitamo akazi wemerewe<select value={selectedJob || accepted[0]?.jobId || ""} onChange={e=>setSelectedJob(e.target.value)}><option value="">Hitamo...</option>{accepted.map(a=><option key={a._id} value={a.jobId}>{a.jobTitle} · {a.company}</option>)}</select></label><button className="work-action" disabled={busy || !accepted.length} onClick={() => post("/api/work", {action:"start",jobId:selectedJob || accepted[0]?.jobId})}>Start Work →</button>{!accepted.length && <small>Iyo umukoresha yemeye ubusabe bwawe, akazi kazagaragara hano.</small>}</>}
        </article>
      </div>
      <article className="work-panel work-history"><h3>Amateka y'amasaha n'umushahara</h3><div className="work-table-scroll"><table><thead><tr><th>Akazi</th><th>Itariki</th><th>Amasaha</th><th>Amafaranga</th><th>Imiterere</th></tr></thead><tbody>{sessions.map(s=><tr key={s._id}><td>{s.jobTitle}<small>{s.company}</small></td><td>{new Date(s.startAt).toLocaleDateString("rw-RW")}</td><td>{s.hoursWorked || "—"}</td><td>{s.earnings ? money(s.earnings) : "—"}</td><td>{s.status}</td></tr>)}{!sessions.length&&<tr><td colSpan={5}>Nta masaha urandika.</td></tr>}</tbody></table></div></article>
      <article className="work-panel"><h3>Ubusabe bwawe</h3>{applications.map(a=><div className="work-list-item" key={a._id}><div><strong>{a.jobTitle}</strong><small>{a.company}</small></div><span className={"application-status "+a.status}>{a.status}</span></div>)}{!applications.length&&<div className="work-empty">Nta busabe bwo gukora akazi uratanga.</div>}</article>
    </section>;
  }

  if (role === "employer") return <section className="work-tools">
    <div className="work-tools-heading"><div><div className="eyebrow dark">EMPLOYER WORKSPACE</div><h2>Abakozi n'amasaha <span>yabo.</span></h2><p>Reba abasabye akazi, wemeze amasaha bakoze kandi wandike ubwishyu.</p></div><button onClick={refresh}>↻ Kuvugurura</button></div>
    {error && <p className="work-message error">{error}</p>}{message && <p className="work-message success">{message}</p>}
    <article className="work-panel"><h3>Abasaba akazi</h3>{applications.map(a=><div className="work-list-item" key={a._id}><div><strong>{a.workerName} · {a.jobTitle}</strong><small>{a.workerEmail} · {a.company}</small>{a.message&&<small>{a.message}</small>}</div><span className={"application-status "+a.status}>{a.status}</span>{a.status==="pending"&&<div className="work-buttons"><button disabled={busy} onClick={()=>post("/api/applications/"+a._id,{status:"accepted"},"PATCH")}>Emera</button><button className="reject" disabled={busy} onClick={()=>post("/api/applications/"+a._id,{status:"rejected"},"PATCH")}>Anga</button></div>}</div>)}{!applications.length&&<div className="work-empty">Nta muntu urasaba akazi kawe.</div>}</article>
    <article className="work-panel work-history"><h3>Amasaha ategereje kwemezwa</h3><div className="work-table-scroll"><table><thead><tr><th>Umukozi</th><th>Akazi</th><th>Amasaha</th><th>Umushahara</th><th>Igikorwa</th></tr></thead><tbody>{sessions.map(s=><tr key={s._id}><td>{s.workerName}</td><td>{s.jobTitle}</td><td>{s.hoursWorked}</td><td>{money(s.earnings)}</td><td>{s.status==="pending_approval"?<button className="table-action" disabled={busy} onClick={()=>post("/api/work/"+s._id,{action:"approve"},"PATCH")}>Emeza</button>:s.status==="approved"?<button className="table-action" disabled={busy} onClick={()=>post("/api/work/"+s._id,{action:"mark_paid",paymentMethod:"Direct employer payment"},"PATCH")}>Yishyuwe</button>:s.status}</td></tr>)}{!sessions.length&&<tr><td colSpan={5}>Nta raporo y'amasaha iraboneka.</td></tr>}</tbody></table></div></article>
  </section>;

  return <section className="work-tools">
    <div className="work-tools-heading"><div><div className="eyebrow dark">PLATFORM CONTROL</div><h2>Admin <span>Dashboard.</span></h2><p>Genzura abakoresha, abakozi, akazi, amasaha n'ibibazo.</p></div><button onClick={refresh}>↻ Kuvugurura</button></div>
    {error&&<p className="work-message error">{error}</p>}
    <div className="admin-stats">{Object.entries({Abakozi:stats.workers,Abakoresha:stats.employers,"Konti zitegereje":stats.pendingUsers,Akazi:stats.jobs,Ubusabe:stats.applications,"Amasaha ategereje":stats.pendingHours,Ubwishyu:stats.payments,Ibibazo:stats.complaints}).map(([k,v])=><div key={k}><span>{k}</span><strong>{v ?? "—"}</strong></div>)}</div>
    <article className="work-panel work-history"><h3>Konti ziheruka gufungurwa</h3><div className="work-table-scroll"><table><thead><tr><th>Amazina</th><th>Email</th><th>Ubwoko</th><th>Imiterere</th><th>Itariki</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.fullName}</td><td>{u.email}</td><td>{u.role}</td><td>{u.status}</td><td>{new Date(u.createdAt).toLocaleDateString("rw-RW")}</td></tr>)}</tbody></table></div></article>
  </section>;
}
