import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  try {
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const movements = await db.collection("stockMovements").find({}).sort({ createdAt: -1 }).limit(100).toArray();
    return NextResponse.json({ movements: movements.map((m) => ({ ...m, _id: m._id.toString(), productId: m.productId.toString() })) });
  } catch (error) {
    console.error("Unable to load stock movements:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubona amateka ya stock." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const productId = String(body.productId || "");
    const type = String(body.type || "").toUpperCase();
    const quantity = Number(body.quantity);
    const note = String(body.note || "").trim();

    if (!ObjectId.isValid(productId) || !["IN", "OUT"].includes(type) || !Number.isFinite(quantity) || quantity <= 0) {
      return NextResponse.json({ error: "Hitamo igicuruzwa, ubwoko bw'ikorwa n'ingano irenze zero." }, { status: 400 });
    }

    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const products = db.collection("stockProducts");
    const product = await products.findOne({ _id: new ObjectId(productId) });
    if (!product) return NextResponse.json({ error: "Igicuruzwa ntikibonetse." }, { status: 404 });

    const filter = type === "OUT"
      ? { _id: product._id, quantity: { $gte: quantity } }
      : { _id: product._id };
    const change = type === "IN" ? quantity : -quantity;
    const updated = await products.updateOne(filter, { $inc: { quantity: change }, $set: { updatedAt: new Date() } });
    if (!updated.modifiedCount) {
      return NextResponse.json({ error: "Stock isigaye ntihagije kugira ngo usohore iyo ngano." }, { status: 409 });
    }

    const movement = {
      productId: product._id, productName: product.name, sku: product.sku,
      type, quantity, note, createdAt: new Date()
    };
    const result = await db.collection("stockMovements").insertOne(movement);
    return NextResponse.json({
      movement: { ...movement, _id: result.insertedId.toString(), productId: product._id.toString() },
      remaining: Number(product.quantity) + change
    }, { status: 201 });
  } catch (error) {
    console.error("Unable to record stock movement:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubika igikorwa cya stock." }, { status: 500 });
  }
}
