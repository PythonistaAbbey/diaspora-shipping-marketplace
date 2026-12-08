import { Redirect, useLocalSearchParams } from 'expo-router';

/** Stripe sends the customer back to shiphome://payments. Show the order, or the wallet for a top-up. */
export default function PaymentsReturn() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  return <Redirect href={orderId ? `/order/${orderId}?placed=1` : '/wallet'} />;
}
