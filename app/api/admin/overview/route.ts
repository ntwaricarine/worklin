import { NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Injira muri konti ya admin." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Iki gice kigenewe admin gusa." }, { status: 403 });
  try {
    const db = (await getMongoClient()).db(process.env.MONGODB_DB || "worklin");
    const [workers, employers, pendingUsers, jobs, applications, pendingHours, payments, complaints] = await Promise.all([
      db.collection("users").countDocuments({ role: "worker" }),
      db.collection("users").countDocuments({ role: "employer" }),
      db.collection("users").countDocuments({ status: "pending" }),
      db.collection("jobs").countDocuments({}),
      db.collection("applications").countDocuments({}),
      db.collection("workSessions").countDocuments({ status: "pending_approval" }),
      db.collection("payments").countDocuments({}),
      db.collection("complaints").countDocuments({ status: { $ne: "closed" } })
    ]);
    const recentUsers = await db.collection("users").find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 }).limit(20).toArray();
    return NextResponse.json({
      stats: { workers, employers, pendingUsers, jobs, applications, pendingHours, payments, complaints },
      users: recentUsers.map(u => ({ id: u._id.toString(), fullName: u.fullName, email: u.email, role: u.role, status: u.status, createdAt: u.createdAt }))
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Ntibyashobotse gufungura admin dashboard." }, { status: 500 });
  }
}
