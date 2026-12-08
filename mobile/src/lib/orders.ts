import { C } from '@/theme';

import type { Order } from './types';

export function statusOf(o: Order, stages: string[]) {
  if (o.paymentStatus === 'pending') return { label: 'Awaiting payment', color: C.gold };
  if (o.paymentStatus === 'cancelled') return { label: 'Cancelled', color: C.textFaint };
  if (o.stageIndex >= stages.length - 1) return { label: 'Delivered', color: C.success };
  return { label: stages[o.stageIndex], color: C.goldLight };
}
