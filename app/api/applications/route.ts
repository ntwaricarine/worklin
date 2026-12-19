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
    const applications = await db.collection("applications").find(filter).sort({ createdAt: -1 }).limit(200).toArray();
    return NextResponse.json({ applications: applications.map(a => ({ ...a, _id: a._id.toString(), jobId: a.jobId.toString() })) });
  } catch (error) {
    console.error("Applications list error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubona ubusabe bw'akazi." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Injira muri konti yawe kugira ngo usabe akazi." }, { status: 401 });
  if (user.role !== "worker") return NextResponse.json({ error: "Gusaba akazi bikorwa na konti y'umukozi." }, { status: 403 });
  try {
    const body = await request.json();
    const jobId = String(body.jobId || "");
    if (!ObjectId.isValid(jobId)) return NextResponse.json({ error: "Hitamo akazi kaboneye." }, { status: 400 });
    const db = (await getMongoClient()).db(process.env.MONGODB_DB || "worklin");
    const job = await db.collection("jobs").findOne({ _id: new ObjectId(jobId), status: "open" });
    if (!job) return NextResponse.json({ error: "Akazi ntikakiboneka." }, { status: 404 });
    const existing = await db.collection("applications").findOne({ jobId: job._id, workerId: user.id });
    if (existing) return NextResponse.json({ error: "Usanzwe wasabye aka kazi." }, { status: 409 });
    const application = {
      jobId: job._id, jobTitle: job.title, company: job.company,
      workerId: user.id, workerName: user.fullName, workerEmail: user.email,
      employerId: String(job.employerId || ""), status: "pending",
      message: String(body.message || "").trim().slice(0, 2000), createdAt: new Date()
    };
    const result = await db.collection("applications").insertOne(application);
    return NextResponse.json({ application: { ...application, _id: result.insertedId.toString(), jobId: job._id.toString() } }, { status: 201 });
  } catch (error) {
    console.error("Application create error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kohereza ubusabe." }, { status: 500 });
  }
}
