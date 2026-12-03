"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/** Submit button for the add-to-cart form, with "Adding…" and a short "Added" confirmation. */
export function AddToCartButton({ disabled, label = "Add to cart" }: { disabled?: boolean; label?: string }) {
  const { pending } = useFormStatus();
  const [added, setAdded] = useState(false);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending) {
      setAdded(true);
      const t = setTimeout(() => setAdded(false), 1600);
      return () => clearTimeout(t);
    }
    wasPending.current = pending;
  }, [pending]);

  return (
    <button className="btn w-full" disabled={disabled || pending} aria-live="polite">
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden /> Adding…
        </>
      ) : added ? (
        <>
          <span className="animate-pop" aria-hidden>✓</span> Added to cart
        </>
      ) : (
        label
      )}
    </button>
  );
}
