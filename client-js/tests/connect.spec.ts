/**
 * Copyright (c) 2024, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

import { PipecatClient } from "../client";
import {
  ConnectionCancelledError,
  ConnectionTimeoutError,
  RTVIEvent,
  RTVIMessageType,
  setAboutClient,
  StartBotError,
  TransportStartError,
} from "../rtvi";
import { TransportStub } from "./stubs/transport";

describe("connect promise lifecycle", () => {
  let transport: TransportStub;
  let client: PipecatClient;

  beforeEach(() => {
    jest.useFakeTimers();
    transport = new TransportStub();
    jest.spyOn(transport, "initDevices").mockResolvedValue(undefined);
    jest.spyOn(transport, "_connect").mockResolvedValue(undefined);
    jest.spyOn(transport, "_disconnect").mockResolvedValue(undefined);
    jest.spyOn(transport, "sendReadyMessage").mockResolvedValue(undefined);
    client = new PipecatClient({ transport });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("startBot cancellation", () => {
    const params = { endpoint: "https://example.invalid/start" };

    function deferred<T>() {
      let resolve!: (value: T) => void;
      const promise = new Promise<T>((done) => {
        resolve = done;
      });
      return { promise, resolve };
    }

    beforeEach(() => {
      jest.mocked(transport._disconnect).mockImplementation(async () => {
        transport.simulateDisconnect();
      });
      jest.mocked(transport.sendReadyMessage).mockRestore();
    });

    test("disconnect during device setup prevents the start request", async () => {
      const devices = deferred<void>();
      jest.mocked(transport.initDevices).mockReturnValueOnce(devices.promise);
      const fetch = jest
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response("{}"));
      const rejected = expect(client.startBot(params)).rejects.toBeInstanceOf(
        ConnectionCancelledError
      );
      await client.disconnect();
      await rejected;
      devices.resolve();
      await jest.advanceTimersByTimeAsync(0);

      expect(fetch).not.toHaveBeenCalled();
      expect(client.state).toBe("disconnected");
    });

    test("a late start response cannot overwrite or reconnect a new session", async () => {
      const old = deferred<Response>();
      const fetch = jest
        .spyOn(globalThis, "fetch")
        .mockReturnValueOnce(old.promise)
        .mockResolvedValueOnce(new Response('{"id":"new"}'));
      const started = jest.fn();
      client.on(RTVIEvent.BotStarted, started);
      const cancelled = jest.fn();
      void client.startBotAndConnect(params).catch(cancelled);
      await jest.advanceTimersByTimeAsync(0);
      const request = fetch.mock.calls[0][0] as Request;
      await client.disconnect();
      await client.startBotAndConnect(params);
      old.resolve(new Response('{"id":"old"}'));
      await jest.advanceTimersByTimeAsync(0);

      expect(transport.startBotResponse).toEqual({ id: "new" });
      expect(started).toHaveBeenCalledTimes(1);
      expect(transport._connect).toHaveBeenCalledTimes(1);
      expect(client.state).toBe("ready");
      expect(request.signal.aborted).toBe(true);
      expect(cancelled).toHaveBeenCalledWith(
        expect.any(ConnectionCancelledError)
      );
    });

    test("a late error body cannot disconnect a new session", async () => {
      const body = deferred<unknown>();
      const response = new Response(null, { status: 500 });
      jest.spyOn(response, "json").mockReturnValue(body.promise);
      jest.spyOn(globalThis, "fetch").mockResolvedValue(response);
      const onError = jest.fn();
      client.on(RTVIEvent.Error, onError);
      const cancelled = jest.fn();
      void client.startBot(params).catch(cancelled);
      await jest.advanceTimersByTimeAsync(0);
      expect(response.json).toHaveBeenCalled();
      await client.disconnect();
      await client.connect();
      body.resolve({ detail: "old error" });
      await jest.advanceTimersByTimeAsync(0);

      expect(onError).not.toHaveBeenCalled();
      expect(client.state).toBe("ready");
      expect(transport._disconnect).toHaveBeenCalledTimes(1);
      expect(cancelled).toHaveBeenCalledWith(
        expect.any(ConnectionCancelledError)
      );
    });

    test.each(["authenticating", "authenticated"])(
      "disconnect in the %s callback stops the start",
      async (state) => {
        const fetch = jest
          .spyOn(globalThis, "fetch")
          .mockResolvedValue(new Response("{}"));
        const started = jest.fn();
        client.on(RTVIEvent.BotStarted, started);
        client.on(RTVIEvent.TransportStateChanged, (next) => {
          if (next === state) void client.disconnect();
        });
        await expect(client.startBotAndConnect(params)).rejects.toBeInstanceOf(
          ConnectionCancelledError
        );
        expect(fetch).toHaveBeenCalledTimes(state === "authenticating" ? 0 : 1);
        expect(started).not.toHaveBeenCalled();
        expect(transport.startBotResponse).toBeUndefined();
        expect(transport._connect).not.toHaveBeenCalled();
      }
    );

    test("a transport drop rejects a pending start", async () => {
      jest
        .spyOn(globalThis, "fetch")
        .mockReturnValue(deferred<Response>().promise);
      const rejected = expect(client.startBot(params)).rejects.toBeInstanceOf(
        TransportStartError
      );
      await jest.advanceTimersByTimeAsync(0);
      transport.simulateDisconnect();
      await rejected;
    });

    test("the request's own timeout is still a start failure", async () => {
      jest
        .spyOn(globalThis, "fetch")
        .mockReturnValue(deferred<Response>().promise);
      const start = client.startBot({ ...params, timeout: 100 });
      const rejected = expect(start).rejects.toBeInstanceOf(StartBotError);
      await jest.advanceTimersByTimeAsync(100);
      await rejected;
      expect(transport._disconnect).toHaveBeenCalledTimes(1);
    });
  });

  test("waits for bot-ready rather than transport readiness", async () => {
    const settled = jest.fn();
    const connection = client.connect();
    void connection.then(settled);
    await jest.advanceTimersByTimeAsync(0);
    expect(transport.sendReadyMessage).toHaveBeenCalledTimes(1);
    expect(settled).not.toHaveBeenCalled();

    const data = { version: "2.4.0" };
    transport.handleMessage({
      label: "rtvi-ai",
      id: "ready",
      type: RTVIMessageType.BOT_READY,
      data,
    });
    await expect(connection).resolves.toEqual(data);
    expect(jest.getTimerCount()).toBe(0);
  });

  test("gives the transport the about-client data at connect time", async () => {
    // Set after construction, the way client-react does.
    setAboutClient({ library: "test-lib", library_version: "9.9.9" });
    let seen: unknown;
    (transport._connect as jest.Mock).mockImplementation(async () => {
      seen = transport.aboutClient;
    });
    void client.connect().catch(() => {});
    await jest.advanceTimersByTimeAsync(0);
    expect(seen).toMatchObject({
      library: "test-lib",
      library_version: "9.9.9",
    });
    await client.disconnect();
  });

  test("rejects if the bot-ready handshake never arrives", async () => {
    const connection = client.connect();
    const rejected = expect(connection).rejects.toBeInstanceOf(
      ConnectionTimeoutError
    );
    await jest.advanceTimersByTimeAsync(30_000);
    await rejected;
    expect(transport._disconnect).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  test("a device that fails to start doesn't stop the connection", async () => {
    jest
      .mocked(transport.initDevices)
      .mockRejectedValue(new Error("microphone unavailable"));
    const connection = client.connect();
    await jest.advanceTimersByTimeAsync(0);
    expect(transport.initDevices).toHaveBeenCalledTimes(1);
    expect(transport._connect).toHaveBeenCalledTimes(1);
    expect(transport.sendReadyMessage).toHaveBeenCalledTimes(1);

    transport.handleMessage({
      label: "rtvi-ai",
      id: "ready",
      type: RTVIMessageType.BOT_READY,
      data: { version: "2.4.0" },
    });
    await expect(connection).resolves.toEqual({ version: "2.4.0" });
  });

  test("rejects when disconnected before bot-ready", async () => {
    const connection = client.connect();
    const rejected = expect(connection).rejects.toBeInstanceOf(
      ConnectionCancelledError
    );
    await jest.advanceTimersByTimeAsync(0);
    await client.disconnect();
    await rejected;
    expect(jest.getTimerCount()).toBe(0);
  });

  test("rejects when the transport disconnects before bot-ready", async () => {
    const connection = client.connect();
    const rejected =
      expect(connection).rejects.toBeInstanceOf(TransportStartError);
    await jest.advanceTimersByTimeAsync(0);
    transport.simulateDisconnect();
    await rejected;
    expect(jest.getTimerCount()).toBe(0);
  });

  test("a dropped transport rejects pending client requests and stops polling", async () => {
    jest.mocked(transport.sendReadyMessage).mockRestore();
    await client.connect();

    const pending = client.sendClientRequest("ping", { id: 1 });
    const rejected = expect(pending).rejects.toMatchObject({
      type: RTVIMessageType.ERROR_RESPONSE,
      data: {
        error: "Disconnected before response was received",
        msgType: "ping",
        data: { id: 1 },
      },
    });
    transport.simulateDisconnect();
    expect(jest.getTimerCount()).toBe(0);
    await rejected;
  });

  test("disconnect also rejects requests sent while clearing bot delivery", async () => {
    jest.mocked(transport.sendReadyMessage).mockRestore();
    jest.mocked(transport._disconnect).mockRestore();
    await client.connect();
    transport.handleMessage({
      label: "rtvi-ai",
      id: "spoken",
      type: RTVIMessageType.BOT_OUTPUT,
      data: { text: "Hi", output_type: "sentence", delivery: ["calm"] },
    });
    const rejected = jest.fn();
    client.on(RTVIEvent.BotDeliveryUpdated, () => {
      void client.sendClientRequest("ping", {}).catch(rejected);
    });

    const done = client.disconnect();
    await jest.runOnlyPendingTimersAsync();
    await done;
    expect(jest.getTimerCount()).toBe(0);
    expect(rejected.mock.calls[0]?.[0]).toMatchObject({
      type: RTVIMessageType.ERROR_RESPONSE,
      data: { error: "Disconnected before response was received" },
    });
  });

  test.each([
    ["error", { error: "bot crashed", fatal: true }],
    ["deprecated message", { message: "bot crashed", fatal: true }],
  ])(
    "a fatal error before bot-ready rejects as a failure (%s field)",
    async (_field, data) => {
      const connection = client.connect();
      const rejected = expect(connection).rejects.toThrow("bot crashed");
      await jest.advanceTimersByTimeAsync(0);
      transport.handleMessage({
        label: "rtvi-ai",
        id: "err",
        type: RTVIMessageType.ERROR,
        data,
      });
      await rejected;
      await expect(connection).rejects.not.toBeInstanceOf(
        ConnectionCancelledError
      );
      expect(transport._disconnect).toHaveBeenCalledTimes(1);
      expect(jest.getTimerCount()).toBe(0);
    }
  );

  test("the bot leaving before bot-ready rejects as cancelled", async () => {
    const connection = client.connect();
    const rejected = expect(connection).rejects.toBeInstanceOf(
      ConnectionCancelledError
    );
    await jest.advanceTimersByTimeAsync(0);
    transport.simulateBotDisconnect({ id: "bot", local: false, name: "bot" });
    await rejected;
    await expect(connection).rejects.toThrow(
      "Bot disconnected before it was ready."
    );
    expect(transport._disconnect).toHaveBeenCalledTimes(1);
  });

  test("uses the configured connection timeout", async () => {
    client = new PipecatClient({ transport, connectionTimeoutMs: 100 });
    const connection = client.connect();
    const rejected = expect(connection).rejects.toBeInstanceOf(
      ConnectionTimeoutError
    );
    await jest.advanceTimersByTimeAsync(100);
    await rejected;
  });

  test.each(["_connect", "sendReadyMessage"] as const)(
    "rejects %s failures and clears the deadline",
    async (method) => {
      const error = new Error("transport failure");
      jest.mocked(transport[method]).mockRejectedValue(error);
      const connection = client.connect();
      const rejected = expect(connection).rejects.toBe(error);
      await jest.advanceTimersByTimeAsync(0);
      await rejected;
      expect(transport._disconnect).toHaveBeenCalledTimes(1);
      expect(jest.getTimerCount()).toBe(0);
    }
  );

  test.each(["_connect", "sendReadyMessage"] as const)(
    "does not start the deadline until client-ready is sent (%s)",
    async (method) => {
      let finish!: () => void;
      jest.mocked(transport[method]).mockReturnValue(
        new Promise<void>((resolve) => {
          finish = resolve;
        })
      );
      const settled = jest.fn();
      const connection = client.connect();
      connection.catch(settled);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(settled).not.toHaveBeenCalled();
      expect(jest.getTimerCount()).toBe(0);

      finish();
      const rejected = expect(connection).rejects.toBeInstanceOf(
        ConnectionTimeoutError
      );
      await jest.advanceTimersByTimeAsync(30_000);
      await rejected;
      expect(transport._disconnect).toHaveBeenCalledTimes(1);
    }
  );

  test.each([0, Infinity, 2 ** 31])(
    "connectionTimeoutMs %p waits without a deadline",
    async (connectionTimeoutMs) => {
      client = new PipecatClient({ transport, connectionTimeoutMs });
      const settled = jest.fn();
      const connection = client.connect();
      void connection.then(settled, settled);
      await jest.advanceTimersByTimeAsync(0);
      expect(jest.getTimerCount()).toBe(0);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(settled).not.toHaveBeenCalled();

      transport.handleMessage({
        label: "rtvi-ai",
        id: "ready",
        type: RTVIMessageType.BOT_READY,
        data: { version: "2.4.0" },
      });
      await expect(connection).resolves.toEqual({ version: "2.4.0" });
    }
  );

  test.each([-1, NaN])(
    "invalid connectionTimeoutMs %p falls back to 30 seconds",
    async (connectionTimeoutMs) => {
      client = new PipecatClient({ transport, connectionTimeoutMs });
      const connection = client.connect();
      const rejected = expect(connection).rejects.toBeInstanceOf(
        ConnectionTimeoutError
      );
      await jest.advanceTimersByTimeAsync(30_000);
      await rejected;
    }
  );

  test("bot-ready before sendReadyMessage resolves leaves no deadline", async () => {
    jest.mocked(transport.sendReadyMessage).mockImplementation(async () => {
      transport.handleMessage({
        label: "rtvi-ai",
        id: "ready",
        type: RTVIMessageType.BOT_READY,
        data: { version: "2.4.0" },
      });
    });
    const connection = client.connect();
    await jest.advanceTimersByTimeAsync(0);
    await expect(connection).resolves.toEqual({ version: "2.4.0" });
    expect(jest.getTimerCount()).toBe(0);
  });

  test("disconnect() while devices start cancels the attempt", async () => {
    let finishInit!: () => void;
    jest.mocked(transport.initDevices).mockReturnValue(
      new Promise((resolve) => {
        finishInit = resolve;
      })
    );
    const connection = client.connect();
    const rejected = expect(connection).rejects.toBeInstanceOf(
      ConnectionCancelledError
    );
    await jest.advanceTimersByTimeAsync(60_000);
    expect(transport.initDevices).toHaveBeenCalledTimes(1);
    expect(transport._connect).not.toHaveBeenCalled();
    expect(transport._disconnect).not.toHaveBeenCalled();
    await client.disconnect();
    await rejected;
    finishInit();
    await jest.advanceTimersByTimeAsync(0);
    expect(transport._connect).not.toHaveBeenCalled();
  });

  test("an old attempt's rejection cannot disconnect a new connection", async () => {
    let failOldAttempt!: (error: Error) => void;
    jest.mocked(transport._connect).mockReturnValueOnce(
      new Promise((_, reject) => {
        failOldAttempt = reject;
      })
    );
    const first = client.connect();
    const rejected = expect(first).rejects.toBeInstanceOf(
      ConnectionCancelledError
    );
    await jest.advanceTimersByTimeAsync(0);
    await client.disconnect();
    await rejected;

    const second = client.connect();
    await jest.advanceTimersByTimeAsync(0);
    failOldAttempt(new Error("late connection failure"));
    await jest.advanceTimersByTimeAsync(0);
    expect(transport._disconnect).toHaveBeenCalledTimes(1);
    transport.handleMessage({
      label: "rtvi-ai",
      id: "ready",
      type: RTVIMessageType.BOT_READY,
      data: { version: "2.4.0" },
    });
    await expect(second).resolves.toEqual({ version: "2.4.0" });
    expect(jest.getTimerCount()).toBe(0);
  });
});
