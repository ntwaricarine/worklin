import { NextResponse } from "next/server";
import { getCurrentUser, findUserById } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) return NextResponse.json({ user: null });
    const user = await findUserById(session.id);
    if (!user) return NextResponse.json({ user: null });
    const { passwordHash, ...safeUser } = user;
    return NextResponse.json({ user: { ...safeUser, _id: user._id.toString() } });
  } catch (error) {
    console.error("Worklin session error:", error);
    return NextResponse.json({ error: "Ntibyashobotse gusoma konti." }, { status: 500 });
  }
}
