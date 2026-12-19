"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Product = {
  _id: string; name: string; sku: string; category: string; unit: string;
  quantity: number; minQuantity: number; buyPrice: number; sellPrice: number;
};
type Movement = {
  _id: string; productId: string; productName: string; sku: string;
  type: "IN" | "OUT"; quantity: number; note: string; createdAt: string;
};

const emptyProduct = { name: "", sku: "", category: "Ibindi", unit: "pcs", quantity: "0", minQuantity: "5", buyPrice: "0", sellPrice: "0" };
const emptyMovement = { productId: "", type: "IN", quantity: "1", note: "" };
const money = (value: number) => new Intl.NumberFormat("en-RW", { style: "currency", currency: "RWF", maximumFractionDigits: 0 }).format(value || 0);

export default function StockManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [movementForm, setMovementForm] = useState(emptyMovement);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    try {
      const [p, m] = await Promise.all([fetch("/api/stock", { cache: "no-store" }), fetch("/api/stock/movements", { cache: "no-store" })]);
      const pd = await p.json(); const md = await m.json();
      if (!p.ok) throw new Error(pd.error || "Ntibyashobotse kubona stock.");
      if (!m.ok) throw new Error(md.error || "Ntibyashobotse kubona amateka.");
      setProducts(pd.products || []); setMovements(md.movements || []);
      setMovementForm(current => ({ ...current, productId: current.productId || pd.products?.[0]?._id || "" }));
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, []);

  const totalUnits = useMemo(() => products.reduce((sum, p) => sum + Number(p.quantity || 0), 0), [products]);
  const lowStock = useMemo(() => products.filter(p => p.quantity <= p.minQuantity).length, [products]);
  const stockValue = useMemo(() => products.reduce((sum, p) => sum + p.quantity * p.buyPrice, 0), [products]);
  const totalIn = useMemo(() => movements.filter(m => m.type === "IN").reduce((sum, m) => sum + m.quantity, 0), [movements]);
  const totalOut = useMemo(() => movements.filter(m => m.type === "OUT").reduce((sum, m) => sum + m.quantity, 0), [movements]);

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/stock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        ...productForm, quantity: Number(productForm.quantity), minQuantity: Number(productForm.minQuantity),
        buyPrice: Number(productForm.buyPrice), sellPrice: Number(productForm.sellPrice)
      }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse kongeramo igicuruzwa.");
      setProductForm(emptyProduct); setNotice("Igicuruzwa cyongewe muri stock."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setSaving(false); }
  }

  async function recordMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/stock/movements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...movementForm, quantity: Number(movementForm.quantity) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse kubika igikorwa.");
      setMovementForm(current => ({ ...current, quantity: "1", note: "" }));
      setNotice(movementForm.type === "IN" ? "Ibicuruzwa byinjiye muri stock byabitswe." : "Ibicuruzwa byasohotse muri stock byabitswe.");
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setSaving(false); }
  }

  return (
    <section className="stock-section" id="stock">
      <div className="wrap">
        <div className="stock-heading">
          <div><div className="eyebrow dark">WORKLIN BUSINESS TOOLS</div><h2>Stock <span>Management.</span></h2><p>Kurikirana ibicuruzwa, ibyinjira n'ibisohoka mu bubiko bwawe.</p></div>
          <button className="stock-refresh" onClick={refresh} disabled={loading}>↻ Kuvugurura</button>
        </div>

        {error && <div className="stock-alert error">{error}</div>}
        {notice && <div className="stock-alert success">{notice}</div>}

        <div className="stock-stats">
          <article><span>Ibicuruzwa byose</span><strong>{products.length}</strong><small>Ubwoko bw'ibicuruzwa</small></article>
          <article><span>Ibiri muri stock</span><strong>{totalUnits.toLocaleString()}</strong><small>Ingano yose isigaye</small></article>
          <article><span>Ibiri gushira</span><strong className={lowStock ? "warn-number" : ""}>{lowStock}</strong><small>Byageze kuri minimum</small></article>
          <article><span>Agaciro ka stock</span><strong>{money(stockValue)}</strong><small>Habarwa ku giciro cyo kugura</small></article>
        </div>

        <div className="stock-forms">
          <form className="stock-form" onSubmit={addProduct}>
            <div className="stock-form-title"><span>01</span><div><h3>Ongeramo igicuruzwa</h3><p>Andika igicuruzwa gishya n'ingano yatangiriyeho.</p></div></div>
            <label>Izina ry'igicuruzwa<input required value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} placeholder="Urugero: Isukari" /></label>
            <div className="stock-field-row">
              <label>Kode / SKU<input required value={productForm.sku} onChange={e => setProductForm({ ...productForm, sku: e.target.value })} placeholder="SKU-001" /></label>
              <label>Icyiciro<input value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })} placeholder="Ibiribwa" /></label>
            </div>
            <div className="stock-field-row">
              <label>Ingano yatangiriyeho<input type="number" min="0" step="0.01" required value={productForm.quantity} onChange={e => setProductForm({ ...productForm, quantity: e.target.value })} /></label>
              <label>Igipimo / Unit<input value={productForm.unit} onChange={e => setProductForm({ ...productForm, unit: e.target.value })} placeholder="pcs, kg, litiro" /></label>
            </div>
            <div className="stock-field-row">
              <label>Igiciro cyo kugura (RWF)<input type="number" min="0" step="1" value={productForm.buyPrice} onChange={e => setProductForm({ ...productForm, buyPrice: e.target.value })} /></label>
              <label>Igiciro cyo kugurisha (RWF)<input type="number" min="0" step="1" value={productForm.sellPrice} onChange={e => setProductForm({ ...productForm, sellPrice: e.target.value })} /></label>
            </div>
            <label>Umubare ntarengwa usigara<input type="number" min="0" step="0.01" value={productForm.minQuantity} onChange={e => setProductForm({ ...productForm, minQuantity: e.target.value })} /></label>
            <button className="stock-submit" disabled={saving}>Bika igicuruzwa <span>→</span></button>
          </form>

          <form className="stock-form" onSubmit={recordMovement}>
            <div className="stock-form-title"><span>02</span><div><h3>Andika ibyinjira / ibisohoka</h3><p>Hitamo igicuruzwa, wandike ingano yinjiye cyangwa yasohotse.</p></div></div>
            <label>Hitamo igicuruzwa<select required value={movementForm.productId} onChange={e => setMovementForm({ ...movementForm, productId: e.target.value })}><option value="">Hitamo...</option>{products.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku}) — {p.quantity} {p.unit}</option>)}</select></label>
            <label>Ubwoko bw'igikorwa<select value={movementForm.type} onChange={e => setMovementForm({ ...movementForm, type: e.target.value })}><option value="IN">Ibicuruzwa byinjiye (+)</option><option value="OUT">Ibicuruzwa byasohotse (−)</option></select></label>
            <label>Ingano<input type="number" min="0.01" step="0.01" required value={movementForm.quantity} onChange={e => setMovementForm({ ...movementForm, quantity: e.target.value })} /></label>
            <label>Ibisobanuro / Impamvu<textarea rows={4} value={movementForm.note} onChange={e => setMovementForm({ ...movementForm, note: e.target.value })} placeholder="Urugero: Byagurishijwe, byakoreshejwe, byongeweho..." /></label>
            <button className="stock-submit" disabled={saving || products.length === 0}>Bika igikorwa <span>→</span></button>
            {products.length === 0 && <small className="stock-help">Banza wongeremo igicuruzwa kugira ngo wandike ibyinjira cyangwa ibisohoka.</small>}
          </form>
        </div>

        <div className="stock-table-card">
          <div className="stock-table-heading"><div><h3>Ibicuruzwa biri muri stock</h3><p>Ingano isigaye, ibiciro n'ibiri gushira.</p></div><span>{products.length} products</span></div>
          <div className="stock-table-scroll"><table className="stock-table"><thead><tr><th>Igicuruzwa</th><th>Kode</th><th>Ingano isigaye</th><th>Kugura</th><th>Kugurisha</th><th>Imiterere</th></tr></thead><tbody>
            {products.map(p => <tr key={p._id}><td><strong>{p.name}</strong><small>{p.category}</small></td><td>{p.sku}</td><td>{p.quantity} {p.unit}</td><td>{money(p.buyPrice)}</td><td>{money(p.sellPrice)}</td><td><span className={p.quantity <= p.minQuantity ? "stock-status low" : "stock-status good"}>{p.quantity <= p.minQuantity ? "Irashize / nke" : "Irahari"}</span></td></tr>)}
            {!products.length && <tr><td colSpan={6} className="stock-empty">{loading ? "Turimo gufungura stock..." : "Nta bicuruzwa birashyirwamo."}</td></tr>}
          </tbody></table></div>
        </div>

        <div className="stock-table-card movement-card">
          <div className="stock-table-heading"><div><h3>Amateka y'ibyinjira n'ibisohoka</h3><p>Ibikorwa 100 biheruka kubikwa.</p></div><div className="movement-totals"><span className="in-total">+{totalIn} byinjiye</span><span className="out-total">−{totalOut} byasohotse</span></div></div>
          <div className="stock-table-scroll"><table className="stock-table"><thead><tr><th>Itariki</th><th>Igicuruzwa</th><th>Igikorwa</th><th>Ingano</th><th>Ibisobanuro</th></tr></thead><tbody>
            {movements.map(m => <tr key={m._id}><td>{new Date(m.createdAt).toLocaleString("rw-RW")}</td><td><strong>{m.productName}</strong><small>{m.sku}</small></td><td><span className={m.type === "IN" ? "stock-status good" : "stock-status low"}>{m.type === "IN" ? "Byinjiye" : "Byasohotse"}</span></td><td>{m.type === "IN" ? "+" : "−"}{m.quantity}</td><td>{m.note || "—"}</td></tr>)}
            {!movements.length && <tr><td colSpan={5} className="stock-empty">Nta mateka ya stock arahari.</td></tr>}
          </tbody></table></div>
        </div>
        <p className="stock-footnote">Amakuru abikwa muri MongoDB ya Worklin. Iyi stock ni igikoresho cy'ubucuruzi; ntabwo ihindura amakuru y'abashaka akazi n'abatanga akazi.</p>
      </div>
    </section>
  );
}
