import { NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  try {
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const jobs = await db.collection("jobs").find({ status: { $ne: "closed" } }).sort({ createdAt: -1 }).limit(100).toArray();
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error("Unable to load jobs:", error);
    return NextResponse.json({ error: "Jobs are temporarily unavailable. Check your database setup." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const company = String(body.company || "").trim();
    const location = String(body.location || "").trim();
    const type = String(body.type || "Full-time").trim();
    const description = String(body.description || "").trim();
    if (!title || !company || !location || !description) {
      return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
    }
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const job = { title, company, location, type, description, status: "open", createdAt: new Date() };
    const result = await db.collection("jobs").insertOne(job);
    return NextResponse.json({ job: { ...job, _id: result.insertedId } }, { status: 201 });
  } catch (error) {
    console.error("Unable to create job:", error);
    return NextResponse.json({ error: "Could not publish the job. Check your database setup." }, { status: 500 });
  }
}
