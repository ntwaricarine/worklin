import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Injira muri konti yawe." }, { status: 401 });
  if (user.role !== "employer" && user.role !== "admin") return NextResponse.json({ error: "Umukoresha ni we wemeza amasaha n'ubwishyu." }, { status: 403 });
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Raporo y'amasaha ntiyabonetse." }, { status: 400 });
  try {
    const body = await request.json();
    const action = String(body.action || "");
    const db = (await getMongoClient()).db(process.env.MONGODB_DB || "worklin");
    const filter: Record<string, unknown> = { _id: new ObjectId(params.id) };
    if (user.role !== "admin") filter.employerId = user.id;
    const session = await db.collection("workSessions").findOne(filter);
    if (!session) return NextResponse.json({ error: "Raporo ntibonetse cyangwa si iyawe." }, { status: 404 });

    if (action === "approve") {
      if (session.status !== "pending_approval") return NextResponse.json({ error: "Amasaha agomba kuba ategereje kwemezwa." }, { status: 409 });
      await db.collection("workSessions").updateOne(filter, { $set: { status: "approved", approvedAt: new Date(), approvedBy: user.id } });
      return NextResponse.json({ success: true, status: "approved", earnings: session.earnings });
    }
    if (action === "reject") {
      if (session.status !== "pending_approval") return NextResponse.json({ error: "Amasaha agomba kuba ategereje kwemezwa." }, { status: 409 });
      await db.collection("workSessions").updateOne(filter, { $set: { status: "rejected", rejectedAt: new Date(), rejectedBy: user.id, rejectionReason: String(body.reason || "").slice(0, 500) } });
      return NextResponse.json({ success: true, status: "rejected" });
    }
    if (action === "mark_paid") {
      if (session.status !== "approved") return NextResponse.json({ error: "Banza wemeze amasaha mbere yo kwandika ko yishyuwe." }, { status: 409 });
      await db.collection("workSessions").updateOne(filter, { $set: { status: "paid", paidAt: new Date(), paymentMethod: String(body.paymentMethod || "Direct employer payment"), paidBy: user.id } });
      await db.collection("payments").insertOne({
        workSessionId: session._id, workerId: session.workerId, employerId: session.employerId,
        amount: session.earnings, currency: "RWF", method: String(body.paymentMethod || "Direct employer payment"),
        status: "paid", createdAt: new Date()
      });
      return NextResponse.json({ success: true, status: "paid", amount: session.earnings });
    }
    return NextResponse.json({ error: "Igikorwa nticyumvikana." }, { status: 400 });
  } catch (error) {
    console.error("Work approval error:", error);
    return NextResponse.json({ error: "Ntibyashobotse kuvugurura raporo y'amasaha." }, { status: 500 });
  }
}
