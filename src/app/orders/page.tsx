import Link from "next/link";
import { redirect } from "next/navigation";
import { formatMoney } from "@/lib/config";
import { readDb } from "@/lib/db";
import { currentCustomer } from "@/lib/session";
import { ORDER_STAGES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const customer = await currentCustomer();
  if (!customer) redirect("/signin?next=/orders");
  const orders = readDb().orders.filter((o) => o.customerId === customer.id).reverse();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Orders</h1>
      {orders.length === 0 && <p className="text-stone-500">No orders yet.</p>}
      {orders.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="card flex items-center justify-between hover:border-brand-600">
          <span>
            <span className="font-semibold">{o.id}</span>
            <span className="block text-xs text-stone-500">{new Date(o.createdAt).toLocaleDateString()} · {o.lines.length} item type(s)</span>
          </span>
          <span className="text-right">
            <span className="block font-semibold">{formatMoney(o.total, o.currency)}</span>
            <span className="text-xs text-brand-700">{ORDER_STAGES[o.stageIndex]}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
