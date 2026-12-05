"use client";

import { useRouter } from "next/navigation";
import { markAllRead } from "./actions";
import { useT } from "@/components/LocaleProvider";

export function MarkAllReadButton() {
  const router = useRouter();
  const t = useT();
  return (
    <button
      type="button"
      onClick={async () => {
        await markAllRead();
        router.refresh();
      }}
      className="rounded-lg border border-[#ddd7c9] px-3 py-1.5 text-[11px] font-medium text-[#6b7280] transition hover:bg-[#faf8f3]"
    >
      {t("Mark all as read")}
    </button>
  );
}
