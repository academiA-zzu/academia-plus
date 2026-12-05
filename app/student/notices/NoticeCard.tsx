"use client";

import { useState } from "react";
import { markNoticeRead } from "./actions";
import { useT } from "@/components/LocaleProvider";
import { useLocale } from "@/components/LocaleProvider";
import { dateLocale } from "@/lib/i18n";

export function NoticeCard({
  id,
  title,
  body,
  publishedAt,
  pinned,
  read,
  course,
}: {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
  pinned: boolean;
  read: boolean;
  course?: string | null;
}) {
  const t = useT();
  const { locale } = useLocale();
  const [isRead, setIsRead] = useState(read);

  return (
    <article
      className={`rounded-[14px] border p-4 transition ${
        isRead
          ? "border-[#eee9df] bg-[#fffefb]"
          : "border-[#cfdced] bg-white shadow-[0_10px_26px_-22px_rgba(20,37,61,0.6)]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {pinned ? (
              <span className="rounded bg-[#f6efdd] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#9a7d3d]">
                {t("Pinned")}
              </span>
            ) : null}
            {course ? (
              <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#a99f8d]">
                {course}
              </span>
            ) : null}
            {!isRead ? (
              <span className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#0b3f73]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0b3f73]" />
                {t("New")}
              </span>
            ) : null}
          </div>
          <h2 className="mt-1.5 text-[14px] font-semibold leading-snug text-[#22334a]">
            {title}
          </h2>
          <p className="mt-0.5 text-[10.5px] text-[#a99f8d]">
            {new Date(publishedAt).toLocaleString(dateLocale(locale), {
              timeZone: "Asia/Shanghai",
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
            isRead
              ? "bg-[#f4f1e9] text-[#9a9181]"
              : "bg-[#eef4fa] text-[#0b3f73]"
          }`}
        >
          {isRead ? t("Read") : t("Unread")}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#5c6a7a]">
        {body}
      </p>

      {!isRead ? (
        <button
          type="button"
          onClick={async () => {
            setIsRead(true);
            await markNoticeRead(id);
          }}
          className="mt-3 text-[11px] font-medium text-[#0b3f73] underline decoration-[#c9d8e8] underline-offset-2"
        >
          {t("Mark as read")}
        </button>
      ) : null}
    </article>
  );
}
