export type SiteDataScope = "players" | "matches" | "stats" | "album";

export type SiteDataChange = {
  scope: SiteDataScope;
  changedAt: number;
};

export type SiteDataChangeSource = "local" | "broadcast";

const LOCAL_EVENT = "lemare:site-data-change";
const CHANNEL_NAME = "lemare-site-data";

let channel: BroadcastChannel | null = null;

function getChannel() {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) return null;
  channel ??= new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function publishSiteDataChange(scope: SiteDataScope) {
  if (typeof window === "undefined") return;

  const change: SiteDataChange = { scope, changedAt: Date.now() };
  window.dispatchEvent(new CustomEvent<SiteDataChange>(LOCAL_EVENT, { detail: change }));
  getChannel()?.postMessage(change);
}

export function subscribeToSiteDataChanges(listener: (change: SiteDataChange, source: SiteDataChangeSource) => void) {
  if (typeof window === "undefined") return () => undefined;

  const handleLocalChange = (event: Event) => {
    listener((event as CustomEvent<SiteDataChange>).detail, "local");
  };
  const handleChannelChange = (event: MessageEvent<SiteDataChange>) => {
    listener(event.data, "broadcast");
  };
  const dataChannel = getChannel();

  window.addEventListener(LOCAL_EVENT, handleLocalChange);
  dataChannel?.addEventListener("message", handleChannelChange);

  return () => {
    window.removeEventListener(LOCAL_EVENT, handleLocalChange);
    dataChannel?.removeEventListener("message", handleChannelChange);
  };
}
