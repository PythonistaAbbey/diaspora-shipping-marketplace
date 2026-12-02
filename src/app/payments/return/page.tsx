import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCustomer } from "@/lib/auth";
import { fulfilCheckoutSession, getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * Where Stripe sends the customer after paying. We confirm the session with Stripe here
 * as well as in the webhook, so the customer sees the result straight away.
 */
export default async function PaymentReturnPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const customer = await requireCustomer("/orders");
  const stripe = getStripe();
  if (!stripe || !session_id) redirect("/orders");

  const session = await stripe.checkout.sessions.retrieve(session_id);
  if (session.metadata?.customerId !== customer.id) redirect("/orders");

  const result = await fulfilCheckoutSession(session);
  if (result.kind === "order" && result.paid) redirect(`/orders/${result.orderId}?placed=1`);
  if (result.kind === "topup" && result.paid) redirect("/wallet?topped=1");

  return (
    <div className="card mx-auto max-w-md text-center">
      <h1 className="text-xl font-bold">Payment processing</h1>
      <p className="mt-2 text-sm text-stone-600">
        Your bank hasn&apos;t confirmed the payment yet. We&apos;ll update your {result.kind === "topup" ? "wallet" : "order"} as soon as it does.
      </p>
      <Link href={result.kind === "topup" ? "/wallet" : "/orders"} className="btn mt-4">Continue</Link>
    </div>
  );
}
