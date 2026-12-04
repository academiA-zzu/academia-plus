"use client";

import { useState } from "react";
import { markNoticeRead } from "./actions";

export function NoticeCard({
  id,
  title,
  body,
  publishedAt,
  pinned,
  read,
}: {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
  pinned: boolean;
  read: boolean;
}) {
  const [isRead, setIsRead] = useState(read);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">
            {pinned ? <span className="mr-2 text-[#0b4a8f]">★</span> : null}
            {title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {new Date(publishedAt).toLocaleString()}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
            isRead ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-[#0b4a8f]"
          }`}
        >
          {isRead ? "Read" : "New"}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{body}</p>
      {!isRead ? (
        <button
          type="button"
          onClick={async () => {
            setIsRead(true);
            await markNoticeRead(id);
          }}
          className="mt-3 text-xs font-medium text-[#0b4a8f] underline"
        >
          Mark as read
        </button>
      ) : null}
    </article>
  );
}
