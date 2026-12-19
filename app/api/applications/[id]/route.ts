import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Injira muri konti yawe." }, { status: 401 });
  if (user.role !== "employer" && user.role !== "admin") return NextResponse.json({ error: "Umukoresha ni we ugomba gusuzuma ubusabe." }, { status: 403 });
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Ubusabe ntibubonetse." }, { status: 400 });
  try {
    const body = await request.json();
    const status = String(body.status || "");
    if (!["accepted", "rejected"].includes(status)) return NextResponse.json({ error: "Hitamo icyemezo cyemewe." }, { status: 400 });
    const db = (await getMongoClient()).db(process.env.MONGODB_DB || "worklin");
    const filter: Record<string, unknown> = { _id: new ObjectId(params.id) };
    if (user.role !== "admin") filter.employerId = user.id;
    const result = await db.collection("applications").updateOne(filter, { $set: { status, reviewedAt: new Date(), reviewedBy: user.id } });
    if (!result.matchedCount) return NextResponse.json({ error: "Ubusabe ntibubonetse cyangwa si ubwawe." }, { status: 404 });
    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error("Application review error:", error);
    return NextResponse.json({ error: "Ntibyashobotse gusuzuma ubusabe." }, { status: 500 });
  }
}
