import { ORDER_STAGES, type Order } from "@/lib/types";

export function Timeline({ order }: { order: Order }) {
  return (
    <ol className="space-y-4">
      {ORDER_STAGES.map((stage, i) => {
        const done = i <= order.stageIndex;
        const at = order.history.find((h) => h.stage === stage)?.at;
        return (
          <li key={stage} className="relative flex items-start gap-3 pb-1">
            {i < ORDER_STAGES.length - 1 && (
              <span aria-hidden className={`absolute left-[7px] top-5 h-[calc(100%-4px)] w-0.5 ${i < order.stageIndex ? "bg-gradient-to-b from-brand-600 to-gold" : "bg-stone-300/70"}`} />
            )}
            <span className="relative mt-1 grid h-4 w-4 place-items-center">
              {i === order.stageIndex && i < ORDER_STAGES.length - 1 && (
                <span aria-hidden className="absolute h-4 w-4 animate-ping rounded-full bg-gold/70" />
              )}
              <span className={`relative h-4 w-4 rounded-full border-2 ${done ? "border-brand-600 bg-brand-600" : "border-stone-300 bg-white/70"}`} />
            </span>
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
