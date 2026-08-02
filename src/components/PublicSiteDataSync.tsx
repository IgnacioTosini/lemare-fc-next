"use client";

import { subscribeToSiteDataChanges } from "@/lib/siteDataSync";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function PublicSiteDataSync() {
  const router = useRouter();

  useEffect(() => subscribeToSiteDataChanges((_change, source) => {
    if (source === "broadcast") router.refresh();
  }), [router]);

  return null;
}
