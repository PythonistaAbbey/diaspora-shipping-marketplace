import Link from "next/link";
import { formatMoney } from "@/lib/config";
import { requireCustomer } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/data";
import { isDemoOrder } from "@/lib/stripe";
import { ORDER_STAGES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const customer = await requireCustomer("/orders");
  const orders = await getCustomerOrders(customer.id);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">Orders</h1>
      {orders.length === 0 && <p className="text-stone-500">No orders yet.</p>}
      {orders.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="card card-hover flex items-center justify-between">
          <span>
            <span className="font-semibold">{o.id}</span>
            <span className="block text-xs text-stone-500">{new Date(o.createdAt).toLocaleDateString()} · {o.lines.length} item type(s)</span>
          </span>
          <span className="text-right">
            <span className="block font-semibold">{formatMoney(o.total, o.currency)}</span>
            <span className={`text-xs ${o.paymentStatus === "paid" ? "text-brand-700" : "text-amber-700"}`}>
              {isDemoOrder(o) && "Demo · "}{o.paymentStatus === "paid" ? ORDER_STAGES[o.stageIndex] : o.paymentStatus === "pending" ? "Awaiting payment" : "Payment cancelled"}
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
