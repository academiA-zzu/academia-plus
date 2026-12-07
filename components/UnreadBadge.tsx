"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { unreadMessages } from "@/lib/messaging-actions";
import { useT } from "@/components/LocaleProvider";

/**
 * "3 new messages", polled every half minute.
 *
 * It is deliberately quiet and disappears at zero, so the header of a console
 * that is not about messaging stays a header. When messaging has not been set
 * up yet the action answers null and nothing is drawn at all.
 */
export function UnreadBadge({ href }: { href: string }) {
  const t = useT();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const next = await unreadMessages();
        if (alive) setCount(next);
      } catch {
        if (alive) setCount(null);
      }
    };

    void load();
    const timer = window.setInterval(load, 30000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  if (!count) return null;

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1 text-[11px] font-medium text-[#1d4ed8] transition hover:bg-[#dbeafe]"
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#1d4ed8]" />
      {count} {count === 1 ? t("new message") : t("new messages")}
    </Link>
  );
}
