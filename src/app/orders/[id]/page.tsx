import { notFound } from "next/navigation";
import { Timeline } from "@/components/Timeline";
import { DESTINATION_COUNTRIES, formatMoney } from "@/lib/config";
import { requireCustomer } from "@/lib/auth";
import { getCustomerOrder } from "@/lib/data";
import { isDemoOrder } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> }) {
  const { id } = await params;
  const { placed } = await searchParams;
  const customer = await requireCustomer(`/orders/${id}`);
  const order = await getCustomerOrder(customer.id, id);
  if (!order) notFound();
  const demo = isDemoOrder(order);
  const m = (n: number) => formatMoney(n, order.currency);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {placed && order.paymentStatus === "paid" && <p className="rounded bg-brand-50 px-3 py-2 text-sm text-brand-900">{demo ? "Demo order saved. No payment was taken, and nothing will be bought or shipped." : "Order placed. We'll buy your items from the store and ship them to you."}</p>}
        <h1 className="text-3xl font-extrabold tracking-tight">Order {order.id}</h1>
        <div className="card">
          <ul className="divide-y divide-stone-100 text-sm">
            {order.lines.map((l) => (
              <li key={l.productId} className="flex justify-between py-2">
                <span>{l.qty} × {l.name}<span className="block text-xs text-stone-500">{l.storeName}</span></span>
                <span>{m(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-stone-200 pt-3 text-sm">
            <p className="flex justify-between"><span>Subtotal (delivered)</span><span>{m(order.subtotal)}</span></p>
            {order.discountPercent > 0 && <p className="flex justify-between text-brand-700"><span>Volume discount ({order.discountPercent}%)</span><span>− {m(order.discountAmount)}</span></p>}
            <p className="flex justify-between font-bold"><span>Total</span><span>{m(order.total)}</span></p>
            <p className="text-xs text-stone-500">{demo ? "Demo order, not paid" : `${order.paymentStatus === "paid" ? "Paid" : "To be paid"} by ${order.payment === "wallet" ? "wallet" : "card"}`} · {demo ? "Priced for delivery to" : "Shipping to"} {DESTINATION_COUNTRIES[order.destination].name}</p>
          </div>
        </div>
      </div>
      <aside className="card h-fit">
        <h2 className="mb-3 font-semibold">{demo ? "Example tracking" : "Tracking"}</h2>
        {order.paymentStatus === "paid" ? (
          <Timeline order={order} />
        ) : (
          <p className="text-sm text-amber-700">
            {order.paymentStatus === "pending" ? "Awaiting payment. Tracking starts once your payment is confirmed." : "Payment was cancelled, so this order won't be shipped."}
          </p>
        )}
      </aside>
    </div>
  );
}
