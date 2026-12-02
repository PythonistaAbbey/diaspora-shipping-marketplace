import { ORDER_STAGES, type Order } from "@/lib/types";

export function Timeline({ order }: { order: Order }) {
  return (
    <ol className="space-y-3">
      {ORDER_STAGES.map((stage, i) => {
        const done = i <= order.stageIndex;
        const at = order.history.find((h) => h.stage === stage)?.at;
        return (
          <li key={stage} className="flex items-start gap-3">
            <span className={`mt-1 h-3 w-3 rounded-full ${done ? "bg-brand-600" : "bg-stone-300"}`} />
            <span className={done ? "" : "text-stone-400"}>
              {stage}
              {at && <span className="block text-xs text-stone-500">{new Date(at).toLocaleString()}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
