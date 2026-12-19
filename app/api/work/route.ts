import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Injira muri konti yawe." }, { status: 401 });
  try {
    const db = (await getMongoClient()).db(process.env.MONGODB_DB || "worklin");
    const filter = user.role === "worker" ? { workerId: user.id } : user.role === "admin" ? {} : { employerId: user.id };
    const sessions = await db.collection("workSessions").find(filter).sort({ startAt: -1 }).limit(200).toArray();
    return NextResponse.json({ sessions: sessions.map(s => ({ ...s, _id: s._id.toString(), jobId: s.jobId.toString() })) });
  } catch (error) {
    console.error("Work session list error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubona amasaha wakoze." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Injira muri konti yawe." }, { status: 401 });
  if (user.role !== "worker") return NextResponse.json({ error: "Abakozi ni bo bakoresha Start Work na End Work." }, { status: 403 });
  try {
    const body = await request.json();
    const action = String(body.action || "");
    const db = (await getMongoClient()).db(process.env.MONGODB_DB || "worklin");
    const sessions = db.collection("workSessions");

    if (action === "start") {
      const jobId = String(body.jobId || "");
      if (!ObjectId.isValid(jobId)) return NextResponse.json({ error: "Hitamo akazi wemerewe gukora." }, { status: 400 });
      const job = await db.collection("jobs").findOne({ _id: new ObjectId(jobId) });
      if (!job) return NextResponse.json({ error: "Akazi ntikabonetse." }, { status: 404 });
      const accepted = await db.collection("applications").findOne({ jobId: job._id, workerId: user.id, status: "accepted" });
      if (!accepted) return NextResponse.json({ error: "Banza wohereze ubusabe, umukoresha abwemere mbere yo gutangira kubara amasaha." }, { status: 403 });
      const active = await sessions.findOne({ workerId: user.id, status: "working" });
      if (active) return NextResponse.json({ error: "Ufite akazi watangiye utararangiza. Kanda End Work mbere." }, { status: 409 });
      const record = {
        workerId: user.id, workerName: user.fullName, employerId: String(job.employerId || ""),
        jobId: job._id, jobTitle: job.title, company: job.company,
        hourlyRate: Number(job.hourlyRate || 0), startAt: new Date(), endAt: null,
        breakMinutes: 0, hoursWorked: 0, overtimeHours: 0, earnings: 0,
        status: "working", createdAt: new Date()
      };
      const result = await sessions.insertOne(record);
      return NextResponse.json({ success: true, sessionId: result.insertedId.toString(), startAt: record.startAt }, { status: 201 });
    }

    if (action === "end") {
      const active = await sessions.findOne({ workerId: user.id, status: "working" });
      if (!active) return NextResponse.json({ error: "Nta kazi watangiye ufite yo kurangiza." }, { status: 404 });
      const now = new Date();
      const breakMinutes = Math.max(0, Math.min(720, Number(body.breakMinutes || 0)));
      const totalHours = Math.max(0, (now.getTime() - new Date(active.startAt).getTime()) / 3600000 - breakMinutes / 60);
      const hoursWorked = Math.round(totalHours * 100) / 100;
      const overtimeHours = Math.round(Math.max(0, hoursWorked - 8) * 100) / 100;
      const earnings = Math.round(hoursWorked * Number(active.hourlyRate || 0));
      await sessions.updateOne({ _id: active._id, status: "working" }, { $set: { endAt: now, breakMinutes, hoursWorked, overtimeHours, earnings, status: "pending_approval" } });
      return NextResponse.json({ success: true, hoursWorked, overtimeHours, earnings, status: "pending_approval" });
    }

    return NextResponse.json({ error: "Igikorwa nticyumvikana." }, { status: 400 });
  } catch (error) {
    console.error("Work clock error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubika amasaha yakozwe." }, { status: 500 });
  }
}
