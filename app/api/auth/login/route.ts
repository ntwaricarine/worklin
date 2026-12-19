import { NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb";
import { createSessionToken, setSessionCookie, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const user = await db.collection("users").findOne({ email });
    if (!user || !verifyPassword(password, String(user.passwordHash || ""))) {
      return NextResponse.json({ error: "Email cyangwa ijambo ry'ibanga si byo." }, { status: 401 });
    }
    if (user.status === "suspended") return NextResponse.json({ error: "Konti yawe yahagaritswe. Vugana na Worklin support." }, { status: 403 });
    const sessionUser = { id: user._id.toString(), fullName: user.fullName, email: user.email, role: user.role };
    const response = NextResponse.json({ user: sessionUser });
    setSessionCookie(response, createSessionToken(sessionUser));
    return response;
  } catch (error) {
    console.error("Worklin login error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kwinjira. Ongera ugerageze." }, { status: 500 });
  }
}
