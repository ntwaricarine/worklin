"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Job = { _id?: string; title: string; company: string; location: string; type: string; description: string; createdAt?: string };
const sampleJobs: Job[] = [
  { title: "Frontend Developer", company: "Kigali Digital", location: "Kigali, Rwanda", type: "Full-time", description: "Build thoughtful web experiences with a collaborative product team." },
  { title: "Marketing & Communications Officer", company: "BrightPath Africa", location: "Kigali, Rwanda", type: "Full-time", description: "Help meaningful ideas reach the people who need them." },
  { title: "Customer Support Associate", company: "Nova Services", location: "Remote", type: "Remote", description: "Support customers and make every interaction count." },
];

export default function Home() {
  const [mode, setMode] = useState<"seeker" | "employer">("seeker");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [jobs, setJobs] = useState<Job[]>(sampleJobs);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ title: "", company: "", location: "Kigali, Rwanda", type: "Full-time", description: "", category: "General", skills: "", workersNeeded: "1", workingDays: "", workingHours: "", hourlyRate: "", duration: "", startDate: "", requirements: "" });

  useEffect(() => {
    fetch("/api/jobs", { cache: "no-store" })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => { if (Array.isArray(data.jobs)) setJobs(data.jobs.length ? data.jobs : sampleJobs); })
      .catch(() => setJobs(sampleJobs));
  }, []);

  async function applyJob(job: Job) {
    if (!job._id) { setNotice("Iki ni urugero rw'akazi. Injira cyangwa utegereze akazi nyako kazatangazwa."); return; }
    try {
      const response = await fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId: job._id }) });
      const data = await response.json();
      if (response.status === 401) { window.location.href = "/account"; return; }
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse gusaba akazi.");
      setNotice("Ubusabe bwawe bwoherejwe. Reba uko buhagaze muri dashboard yawe.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Habaye ikibazo."); }
  }

  const filtered = useMemo(() => jobs.filter(job =>
    [job.title, job.company, job.description].join(" ").toLowerCase().includes(query.toLowerCase()) &&
    job.location.toLowerCase().includes(location.toLowerCase())
  ), [jobs, query, location]);

  async function publishJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    try {
      const response = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to publish job.");
      setJobs(current => [data.job, ...current]);
      setForm({ title: "", company: "", location: "Kigali, Rwanda", type: "Full-time", description: "", category: "General", skills: "", workersNeeded: "1", workingDays: "", workingHours: "", hourlyRate: "", duration: "", startDate: "", requirements: "" });
      setShowForm(false);
      setNotice("Your job has been published successfully.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Ntibyashobotse gutangaza akazi. Injira muri konti y'umukoresha.");
    }
  }

  return (
    <main>
      <nav className="nav wrap">
        <a className="brand" href="#"><span className="brand-mark">W</span> worklin<span className="brand-dot">.</span></a>
        <div className="nav-links"><a href="#jobs">Find jobs</a><a href="#how">How it works</a><a href="#employers">For employers</a></div>
        <div className="nav-actions">
          <a className="text-button" href="/account">Sign in / Register</a>
          <button className="nav-cta" onClick={() => { setMode("employer"); setShowForm(true); document.getElementById("employers")?.scrollIntoView({ behavior: "smooth" }); }}>Post a job <span>↗</span></button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-glow" />
        <div className="wrap hero-inner">
          <div className="eyebrow"><span className="live-dot" /> OPPORTUNITY STARTS HERE</div>
          <h1>Good work starts<br />with <span>the right connection.</span></h1>
          <p className="hero-copy">A better way for ambitious people and great teams to find each other. Your next chapter starts on Worklin.</p>
          <div className="mode-switch" aria-label="Choose your role">
            <button className={mode === "seeker" ? "mode active" : "mode"} onClick={() => setMode("seeker")}>I’m looking for a job</button>
            <button className={mode === "employer" ? "mode active" : "mode"} onClick={() => setMode("employer")}>I’m hiring talent</button>
          </div>
          {mode === "seeker" ? (
            <div className="search-panel">
              <label><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Job title, skill, or company" /></label>
              <i />
              <label><span>⌖</span><input value={location} onChange={e => setLocation(e.target.value)} placeholder="City or remote" /></label>
              <button onClick={() => document.getElementById("jobs")?.scrollIntoView({ behavior: "smooth" })}>Find opportunities <b>→</b></button>
            </div>
          ) : (
            <div className="employer-panel">
              <div><strong>Build your team with Worklin.</strong><small>Share an opportunity and meet people ready to make an impact.</small></div>
              <button onClick={() => { setShowForm(true); document.getElementById("employers")?.scrollIntoView({ behavior: "smooth" }); }}>Post a job <b>→</b></button>
            </div>
          )}
          <div className="hero-note"><span>✳</span> Connecting talent with opportunity across Rwanda and beyond.</div>
        </div>
        <div className="hero-bottom wrap"><span>BUILT FOR PEOPLE. POWERED BY POSSIBILITY.</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>

      <section className="trust wrap">
        <div><strong>One place.</strong><span>Two sides of opportunity.</span></div>
        <div className="trust-stat"><b>01</b><span>Discover opportunities</span></div>
        <div className="trust-stat"><b>02</b><span>Meet great people</span></div>
        <div className="trust-stat"><b>03</b><span>Make your next move</span></div>
      </section>

      <section className="jobs-section" id="jobs">
        <div className="wrap">
          <div className="section-top"><div><div className="eyebrow dark">YOUR NEXT MOVE</div><h2>Opportunities worth<br /><span>showing up for.</span></h2></div><a className="all-link" href="#jobs">Explore open roles ↗</a></div>
          <div className="job-toolbar"><span>FEATURED OPPORTUNITIES <b>{filtered.length.toString().padStart(2, "0")}</b></span><span className="filter-hint">Showing roles matching your search</span></div>
          <div className="job-list">
            {filtered.map((job, index) => <article className="job-card" key={job._id || job.title + job.company}>
              <div className="job-index">0{index + 1}</div><div className="job-main"><h3>{job.title}</h3><p>{job.company} <span>·</span> {job.location}</p><small>{job.description}</small></div>
              <div className="job-meta"><span>{job.type}</span><button aria-label={`View ${job.title}`} onClick={() => applyJob(job)}>↗</button></div>
            </article>)}
            {filtered.length === 0 && <div className="empty-state">No matching roles yet. Try another keyword or location.</div>}
          </div>
        </div>
      </section>

      <section className="split-section wrap" id="how">
        <div className="split-card seeker-card"><div className="card-number">01 / FOR JOB SEEKERS</div><div className="big-symbol">↗</div><h2>Your next opportunity<br />is closer than you think.</h2><p>Explore roles, discover teams, and take the next step in your career with confidence.</p><button onClick={() => { setMode("seeker"); document.getElementById("jobs")?.scrollIntoView({ behavior: "smooth" }); }}>Explore opportunities <span>→</span></button></div>
        <div className="split-card employer-card" id="employers"><div className="card-number">02 / FOR EMPLOYERS</div><div className="big-symbol">✳</div><h2>Meet the people<br />who move you forward.</h2><p>Share your opening and connect with motivated people ready to make a difference.</p><button onClick={() => setShowForm(v => !v)}>Post an opportunity <span>→</span></button></div>
      </section>

      {showForm && <section className="publish-section wrap" id="publish"><div className="publish-heading"><div className="eyebrow dark">FOR EMPLOYERS</div><h2>Tell the world who<br />you’re looking for.</h2></div><form className="publish-form" onSubmit={publishJob}>
        <label>Job title<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Product Designer" /></label>
        <label>Company name<input required value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="Your company" /></label>
        <label>Location<input required value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Kigali, Rwanda or Remote" /></label>
        <label>Employment type<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option>Full-time</option><option>Part-time</option><option>Temporary</option><option>Casual</option><option>Contract</option><option>Internship</option><option>Remote</option></select></label>
        <label>Job category<input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="e.g. Hospitality, Construction" /></label>
        <label>Workers needed<input type="number" min="1" value={form.workersNeeded} onChange={e => setForm({ ...form, workersNeeded: e.target.value })} /></label>
        <label>Hourly rate (RWF)<input type="number" min="0" value={form.hourlyRate} onChange={e => setForm({ ...form, hourlyRate: e.target.value })} placeholder="e.g. 2500" /></label>
        <label>Working days<input value={form.workingDays} onChange={e => setForm({ ...form, workingDays: e.target.value })} placeholder="e.g. Monday - Friday" /></label>
        <label>Working hours<input value={form.workingHours} onChange={e => setForm({ ...form, workingHours: e.target.value })} placeholder="e.g. 08:00 - 17:00" /></label>
        <label>Expected duration<input value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} placeholder="e.g. 2 weeks" /></label>
        <label>Starting date<input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></label>
        <label className="wide">Required skills<input value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} placeholder="List required skills and qualifications" /></label>
        <label className="wide">Job description<textarea required rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the role and the person you’re looking for..." /></label>
        <label className="wide">Additional requirements<textarea rows={3} value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} placeholder="Any additional requirements..." /></label>
        <button className="submit-job" type="submit">Publish job <span>→</span></button>
      </form></section>}

      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")}>×</button></div>}

      <section className="bottom-cta"><div className="wrap bottom-inner"><div className="eyebrow">THE NEXT CHAPTER IS YOURS</div><h2>Let’s make work<br /><span>work better.</span></h2><a href="#jobs">Find your connection ↗</a></div></section>
      <footer className="footer wrap"><a className="brand" href="#"><span className="brand-mark">W</span> worklin<span className="brand-dot">.</span></a><span>Connecting people. Creating possibilities.</span><span>© 2026 Worklin</span></footer>
    </main>
  );
}
