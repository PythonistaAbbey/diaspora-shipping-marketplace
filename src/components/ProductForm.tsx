import type { Product, Store } from "@/lib/types";
import { saveStoreProduct } from "@/app/actions";

/** Add or edit a product. Stores set their own name, price (in their currency), weight and stock. */
export function ProductForm({ store, product, submitLabel }: { store: Store; product?: Product; submitLabel: string }) {
  return (
    <form action={saveStoreProduct} className="grid gap-3 sm:grid-cols-6 sm:items-end">
      {product && <input type="hidden" name="productId" value={product.id} />}
      <label className="sm:col-span-2">
        <span className="label">Product name</span>
        <input name="name" required minLength={2} maxLength={120} defaultValue={product?.name} className="input" placeholder="e.g. Ground egusi (1 kg)" />
      </label>
      <label>
        <span className="label">Category</span>
        <input name="category" required minLength={2} maxLength={60} defaultValue={product?.category} className="input" placeholder="Spices" />
      </label>
      <label>
        <span className="label">Price ({store.currency})</span>
        <input name="price" type="number" required min={0.01} step="0.01" defaultValue={product?.price} className="input" />
      </label>
      <label>
        <span className="label">Packed weight (kg)</span>
        <input name="weightKg" type="number" required min={0.01} max={100} step="0.01" defaultValue={product?.weightKg} className="input" />
      </label>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="inStock" defaultChecked={product?.inStock ?? true} /> In stock
        </label>
        <button className="btn ml-auto">{submitLabel}</button>
      </div>
    </form>
  );
}
