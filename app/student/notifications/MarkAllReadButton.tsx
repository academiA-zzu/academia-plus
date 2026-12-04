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
      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
    >
      Mark all as read
    </button>
  );
}
