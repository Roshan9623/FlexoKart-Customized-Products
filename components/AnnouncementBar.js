"use client";

import { useAlert } from "@/context/AlertContext";

export default function AnnouncementBar() {
  const { announcementBar } = useAlert();

  if (!announcementBar?.enabled || !announcementBar?.text) return null;

  return (
    <div className="bg-[var(--pine-dark)] text-white text-sm py-2 text-center px-4">
      {announcementBar.text}
    </div>
  );
}
