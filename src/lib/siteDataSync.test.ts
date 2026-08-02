import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeBroadcastChannel extends EventTarget {
  static instances: FakeBroadcastChannel[] = [];
  messages: unknown[] = [];

  constructor(public readonly name: string) {
    super();
    FakeBroadcastChannel.instances.push(this);
  }

  postMessage(value: unknown) {
    this.messages.push(value);
  }
}

describe("siteDataSync", () => {
  beforeEach(() => {
    vi.resetModules();
    FakeBroadcastChannel.instances = [];
    vi.stubGlobal("window", new EventTarget());
    Object.defineProperty(window, "BroadcastChannel", { configurable: true, value: FakeBroadcastChannel });
    vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
    vi.stubGlobal("CustomEvent", class<T> extends Event {
      detail: T;
      constructor(type: string, init: CustomEventInit<T>) {
        super(type);
        this.detail = init.detail as T;
      }
    });
    vi.spyOn(Date, "now").mockReturnValue(1234);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("notifica localmente y publica a otras pestañas", async () => {
    const { publishSiteDataChange, subscribeToSiteDataChanges } = await import("./siteDataSync");
    const listener = vi.fn();
    const unsubscribe = subscribeToSiteDataChanges(listener);

    publishSiteDataChange("players");

    expect(listener).toHaveBeenCalledWith({ scope: "players", changedAt: 1234 }, "local");
    expect(FakeBroadcastChannel.instances[0].messages).toEqual([{ scope: "players", changedAt: 1234 }]);
    unsubscribe();
  });

  it("distingue los mensajes recibidos de otra pestaña", async () => {
    const { subscribeToSiteDataChanges } = await import("./siteDataSync");
    const listener = vi.fn();
    subscribeToSiteDataChanges(listener);
    const change = { scope: "matches" as const, changedAt: 999 };

    const event = new Event("message") as MessageEvent<typeof change>;
    Object.defineProperty(event, "data", { value: change });
    FakeBroadcastChannel.instances[0].dispatchEvent(event);

    expect(listener).toHaveBeenCalledWith(change, "broadcast");
  });
});
