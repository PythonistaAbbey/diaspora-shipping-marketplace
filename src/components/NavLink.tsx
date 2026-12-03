"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header link that highlights the section you're in. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-full px-3 py-1.5 transition duration-200 ${
        active ? "bg-brand-700 text-white shadow-md shadow-brand-700/30" : "text-stone-700 hover:bg-white/70 hover:text-brand-700"
      }`}
    >
      {children}
    </Link>
  );
}
