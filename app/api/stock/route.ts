import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  try {
    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const products = await db.collection("stockProducts").find({}).sort({ name: 1 }).toArray();
    return NextResponse.json({ products: products.map((p) => ({ ...p, _id: p._id.toString() })) });
  } catch (error) {
    console.error("Unable to load stock:", error);
    return NextResponse.json({ error: "Stock ntibashoboye kuyifungura. Reba MongoDB setup." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const sku = String(body.sku || "").trim();
    const category = String(body.category || "Ibindi").trim();
    const unit = String(body.unit || "pcs").trim();
    const quantity = Number(body.quantity ?? 0);
    const minQuantity = Number(body.minQuantity ?? 5);
    const buyPrice = Number(body.buyPrice ?? 0);
    const sellPrice = Number(body.sellPrice ?? 0);

    if (!name || !sku || !Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(minQuantity) || minQuantity < 0 || !Number.isFinite(buyPrice) || buyPrice < 0 || !Number.isFinite(sellPrice) || sellPrice < 0) {
      return NextResponse.json({ error: "Uzuza izina, kode n'imibare y'ibicuruzwa neza." }, { status: 400 });
    }

    const client = await getMongoClient();
    const db = client.db(process.env.MONGODB_DB || "worklin");
    const existing = await db.collection("stockProducts").findOne({ sku });
    if (existing) return NextResponse.json({ error: "Iyo kode y'igicuruzwa isanzwe ikoreshwa." }, { status: 409 });

    const product = { name, sku, category, unit, quantity, minQuantity, buyPrice, sellPrice, createdAt: new Date(), updatedAt: new Date() };
    const result = await db.collection("stockProducts").insertOne(product);
    if (quantity > 0) {
      await db.collection("stockMovements").insertOne({
        productId: result.insertedId, productName: name, sku, type: "IN", quantity,
        note: "Stock yatangijwe", createdAt: new Date()
      });
    }
    return NextResponse.json({ product: { ...product, _id: result.insertedId.toString() } }, { status: 201 });
  } catch (error) {
    console.error("Unable to create stock product:", error);
    return NextResponse.json({ error: "Ntibyashobotse kubika igicuruzwa." }, { status: 500 });
  }
}
