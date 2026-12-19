"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import WorkTools from "../components/WorkTools";

type Account = { fullName: string; email: string; role: "worker" | "employer" | "admin"; status: string; profile?: Record<string, string | number> };

const workerFields = [
  ["phone", "Numero ya telefone", "text"], ["gender", "Igitsina", "text"], ["age", "Imyaka", "number"],
  ["country", "Igihugu", "text"], ["location", "Aho utuye", "text"], ["education", "Amashuri wize", "text"],
  ["skills", "Ubumenyi n'ubushobozi", "textarea"], ["experience", "Uburambe mu kazi", "textarea"],
  ["jobType", "Ubwoko bw'akazi ushaka", "text"], ["availability", "Amasaha uboneka", "text"],
  ["accommodation", "Ufite inzu yawe cyangwa ukodesha?", "text"]
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [profile, setProfile] = useState<Record<string, string | number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        const data = await response.json();
        if (response.status === 401) { router.replace("/account"); return; }
        if (!response.ok) throw new Error(data.error || "Ntibyashobotse gufungura konti.");
        setAccount(data.user); setProfile(data.user.profile || {});
      } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
      finally { setLoading(false); }
    })();
  }, [router]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse kubika profile.");
      setMessage("Amakuru ya profile yabitswe neza.");
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setSaving(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/account"); router.refresh();
  }

  if (loading) return <main className="dashboard-page"><p className="dashboard-loading">Turimo gufungura konti yawe...</p></main>;
  if (!account) return <main className="dashboard-page"><p>{error || "Konti ntiyabonetse."}</p><Link href="/account">Injira</Link></main>;

  const fields = account.role === "worker" ? workerFields : [
    ["phone", "Numero ya telefone", "text"], ["country", "Igihugu", "text"], ["location", "Aho ikigo giherereye", "text"],
    ["companyName", "Izina ry'ikigo", "text"], ["companyDescription", "Ibisobanuro by'ikigo", "textarea"]
  ] as const;

  return <main className="dashboard-page">
    <header className="dashboard-nav"><Link className="brand" href="/"><span className="brand-mark">W</span> worklin<span className="brand-dot">.</span></Link><div><span className="dashboard-user">{account.fullName} · {account.role}</span><button onClick={logout}>Sohoka</button></div></header>
    <div className="dashboard-wrap">
      <div className="dashboard-welcome"><div className="eyebrow dark">WORKLIN / DASHBOARD</div><h1>Murakaza neza, <span>{account.fullName.split(" ")[0]}.</span></h1><p>{account.role === "worker" ? "Uzuza profile yawe kugira ngo abakoresha bakumenye kandi bakubone." : account.role === "employer" ? "Uzuza amakuru y'ikigo cyawe kugira ngo abakozi bakwizere." : "Ugenzure ibikorwa bya Worklin."}</p></div>
      <div className="dashboard-grid"><aside className="dashboard-side"><div className="dashboard-avatar">{account.fullName.slice(0,1).toUpperCase()}</div><strong>{account.fullName}</strong><span>{account.email}</span><label className="role-pill">{account.role === "worker" ? "UMUKOZI" : account.role === "employer" ? "UMUKORESHA" : "ADMIN"}</label><div className="verify-state">Konti: {account.status === "verified" ? "Yemejwe" : "Itegereje kwemezwa"}</div><Link href="/#jobs">Reba akazi ↗</Link></aside>
      <form className="profile-form" onSubmit={save}><div className="profile-form-head"><div><h2>{account.role === "worker" ? "Umwirondoro w'umukozi" : "Umwirondoro w'umukoresha"}</h2><p>Amakuru yawe azafasha Worklin guhuza abantu n'amahirwe.</p></div><span>PROFILE</span></div>
        <div className="profile-fields">{fields.map(([key, label, type]) => <label key={key} className={type === "textarea" ? "profile-wide" : ""}>{label}{type === "textarea" ? <textarea rows={3} value={String(profile[key] || "")} onChange={e => setProfile({ ...profile, [key]: e.target.value })} /> : <input type={type} min={type === "number" ? 14 : undefined} value={String(profile[key] || "")} onChange={e => setProfile({ ...profile, [key]: type === "number" ? Number(e.target.value) : e.target.value })} />}</label>)}</div>
        {message && <div className="profile-success">{message}</div>}{error && <div className="account-error">{error}</div>}
        <button className="account-submit" disabled={saving}>{saving ? "Birabikwa..." : "Bika umwirondoro →"}</button>
      </form></div>
      <WorkTools role={account.role} />
    </div>
  </main>;
}
