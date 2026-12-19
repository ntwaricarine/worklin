import { NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb";
import { createSessionToken, hashPassword, setSessionCookie, type UserRole } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const requestedRole = String(body.role || "worker");
    const role: UserRole = email === String(process.env.ADMIN_EMAIL || "").trim().toLowerCase() && process.env.ADMIN_EMAIL ? "admin" : requestedRole === "employer" ? "employer" : "worker";

    if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      return NextResponse.json({ error: "Andika amazina, email nyayo n'ijambo ry'ibanga rifite nibura inyuguti 8." }, { status: 400 });
    }
    if (requestedRole === "admin") return NextResponse.json({ error: "Admin account is assigned by the platform owner only." }, { status: 403 });

    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const existing = await db.collection("users").findOne({ email });
    if (existing) return NextResponse.json({ error: "Iyi email isanzwe ifite konti. Injira aho kongera kwiyandikisha." }, { status: 409 });

    const now = new Date();
    const user = {
      fullName, email, passwordHash: hashPassword(password), role,
      status: role === "admin" ? "verified" : "pending",
      profile: {}, createdAt: now, updatedAt: now
    };
    const result = await db.collection("users").insertOne(user);
    const sessionUser = { id: result.insertedId.toString(), fullName, email, role };
    const response = NextResponse.json({ user: sessionUser }, { status: 201 });
    setSessionCookie(response, createSessionToken(sessionUser));
    return response;
  } catch (error) {
    console.error("Worklin registration error:", error);
    return NextResponse.json({ error: "Konti ntiyashoboye gufungurwa. Ongera ugerageze nyuma." }, { status: 500 });
  }
}
