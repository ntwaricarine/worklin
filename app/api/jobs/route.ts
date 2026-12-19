import { NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const jobs = await db.collection("jobs").find({ status: { $ne: "closed" } }).sort({ createdAt: -1 }).limit(100).toArray();
    return NextResponse.json({ jobs: jobs.map(job => ({ ...job, _id: job._id.toString() })) });
  } catch (error) {
    console.error("Unable to load jobs:", error);
    return NextResponse.json({ error: "Jobs are temporarily unavailable. Check your database setup." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Banza winjire muri konti y'umukoresha." }, { status: 401 });
  if (user.role !== "employer" && user.role !== "admin") return NextResponse.json({ error: "Konti y'umukozi ntishobora gutangaza akazi." }, { status: 403 });

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const company = String(body.company || "").trim();
    const location = String(body.location || "").trim();
    const type = String(body.type || "Full-time").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "General").trim();
    const skills = String(body.skills || "").trim();
    const workersNeeded = Math.max(1, Math.min(1000, Number(body.workersNeeded || 1)));
    const workingDays = String(body.workingDays || "").trim();
    const workingHours = String(body.workingHours || "").trim();
    const hourlyRate = Number(body.hourlyRate || 0);
    const duration = String(body.duration || "").trim();
    const startDate = String(body.startDate || "").trim();
    const requirements = String(body.requirements || "").trim();

    if (!title || !company || !location || !description) {
      return NextResponse.json({ error: "Uzuza umutwe w'akazi, ikigo, aho kazi kari n'ibisobanuro." }, { status: 400 });
    }
    if (!Number.isFinite(workersNeeded) || workersNeeded < 1 || !Number.isFinite(hourlyRate) || hourlyRate < 0) {
      return NextResponse.json({ error: "Umubare w'abakozi cyangwa igiciro cy'isaha si byo." }, { status: 400 });
    }

    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const job = {
      title, company, location, type, description, category, skills, workersNeeded,
      workingDays, workingHours, hourlyRate, duration, startDate, requirements,
      employerId: user.id, employerName: user.fullName,
      status: "open", createdAt: new Date(), updatedAt: new Date()
    };
    const result = await db.collection("jobs").insertOne(job);
    return NextResponse.json({ job: { ...job, _id: result.insertedId.toString() } }, { status: 201 });
  } catch (error) {
    console.error("Unable to create job:", error);
    return NextResponse.json({ error: "Ntibyashobotse gutangaza akazi. Ongera ugerageze." }, { status: 500 });
  }
}
