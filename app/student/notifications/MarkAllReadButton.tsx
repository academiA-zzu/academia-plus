"use client";

import { useRouter } from "next/navigation";
import { markAllRead } from "./actions";

export function MarkAllReadButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await markAllRead();
        router.refresh();
      }}
      className="rounded-lg border border-[#ddd7c9] px-3 py-1.5 text-[11px] font-medium text-[#6b7280] transition hover:bg-[#faf8f3]"
    >
      Mark all as read
    </button>
  );
}
