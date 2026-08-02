"use client";

import { usePlayerContext } from "@/context/playerStore";
import { subscribeToSiteDataChanges } from "@/lib/siteDataSync";
import { useEffect } from "react";

export function SiteDataSync() {
  const { refreshPlayers } = usePlayerContext();

  useEffect(() => subscribeToSiteDataChanges((change, source) => {
    if (source === "local") {
      if (change.scope === "stats") void refreshPlayers({ silent: true });
      return;
    }
    if (change.scope === "players" || change.scope === "stats") {
      void refreshPlayers({ silent: true });
    }
  }), [refreshPlayers]);

  return null;
}
