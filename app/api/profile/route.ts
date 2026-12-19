import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Injira muri konti yawe." }, { status: 401 });
  try {
    const client = await getMongoClient();
    const user = await client.db(process.env.MONGODB_DB || "worklin").collection("users").findOne({ _id: new ObjectId(session.id) });
    if (!user) return NextResponse.json({ error: "Konti ntiyabonetse." }, { status: 404 });
    const { passwordHash, ...safe } = user;
    return NextResponse.json({ user: { ...safe, _id: user._id.toString() } });
  } catch (error) {
    console.error("Profile read error:", error);
    return NextResponse.json({ error: "Ntibyashobotse gufungura profile." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Injira muri konti yawe." }, { status: 401 });
  try {
    const body = await request.json();
    const allowed = ["phone", "gender", "age", "country", "location", "education", "skills", "experience", "jobType", "availability", "accommodation", "companyName", "companyDescription"];
    const profile: Record<string, string | number> = {};
    for (const key of allowed) {
      if (body[key] !== undefined) profile[key] = typeof body[key] === "number" ? body[key] : String(body[key]).trim().slice(0, 2000);
    }
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    await db.collection("users").updateOne({ _id: new ObjectId(session.id) }, { $set: { profile, updatedAt: new Date() } });
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubika profile." }, { status: 500 });
  }
}
