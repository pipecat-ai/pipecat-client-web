/**
 * Copyright (c) 2026, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { afterEach, describe, expect, jest, test } from "@jest/globals";

import { logger, PipecatClient } from "../client";
import { RTVIEvent, RTVIMessage, RTVIMessageType } from "../rtvi";
import { TransportStub } from "./stubs/transport";

function setup() {
  const transport = new TransportStub();
  const onStopped = jest.fn();
  const client = new PipecatClient({
    transport,
    callbacks: { onLLMFunctionCallStopped: onStopped },
    disconnectOnBotDisconnect: false,
  });
  const send = jest.spyOn(transport, "sendMessage");
  const calls: {
    signal: AbortSignal;
    resolve: (result: string) => void;
    reject: (error: Error) => void;
  }[] = [];
  client.registerFunctionCallHandler(
    "lookup",
    ({ signal }) =>
      new Promise<string>((resolve, reject) => {
        if (!signal) throw new Error("Expected a per-call AbortSignal");
        calls.push({ signal, resolve, reject });
      })
  );

  function start(id: string, legacy = false) {
    transport.handleMessage(
      new RTVIMessage(
        legacy
          ? RTVIMessageType.LLM_FUNCTION_CALL
          : RTVIMessageType.LLM_FUNCTION_CALL_IN_PROGRESS,
        { function_name: "lookup", tool_call_id: id }
      )
    );
    return calls[calls.length - 1];
  }

  function stop(id: string, cancelled = true) {
    transport.handleMessage(
      new RTVIMessage(RTVIMessageType.LLM_FUNCTION_CALL_STOPPED, {
        tool_call_id: id,
        cancelled,
      })
    );
  }

  return { client, transport, send, start, stop, onStopped };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("client function cancellation", () => {
  test("aborts only the matching call and still delivers the stopped event", async () => {
    const { client, start, stop, send, onStopped } = setup();
    const a = start("a");
    const b = start("b");
    const listener = jest.fn();
    client.on(RTVIEvent.LLMFunctionCallStopped, listener);
    stop("a");
    expect(a.signal.aborted).toBe(true);
    expect(b.signal.aborted).toBe(false);
    const stopped = { tool_call_id: "a", cancelled: true };
    expect(onStopped).toHaveBeenCalledWith(stopped);
    expect(listener).toHaveBeenCalledWith(stopped);
    a.resolve("late");
    b.resolve("current");
    await Promise.resolve();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({
      type: RTVIMessageType.LLM_FUNCTION_CALL_RESULT,
      data: { tool_call_id: "b", result: "current" },
    });
  });

  test("ignores a late result even if the handler never checks its signal", async () => {
    const { start, stop, send } = setup();
    const first = start("a", true);
    stop("a");
    const next = start("a");
    first.resolve("stale");
    await Promise.resolve();
    stop("a");
    expect(send).not.toHaveBeenCalled();
    expect(next.signal.aborted).toBe(true);
  });

  test("superseding an in-flight ID cannot send two results", async () => {
    const { start, send } = setup();
    const first = start("a");
    const second = start("a");
    expect(first.signal.aborted).toBe(true);
    first.resolve("old");
    second.resolve("new");
    await Promise.resolve();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].data).toMatchObject({ result: "new" });
  });

  test("releases handlers that return no result", async () => {
    const { client, start, stop, send } = setup();
    const signals: AbortSignal[] = [];
    client.registerFunctionCallHandler("lookup", async ({ signal }) => {
      if (signal) signals.push(signal);
    });
    start("a");
    await Promise.resolve();
    stop("a");
    expect(signals[0].aborted).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  test("does not abort a completed call or a normal stop", async () => {
    const { start, stop, send } = setup();
    const call = start("a");
    stop("a", false);
    stop("unknown");
    call.resolve("ok");
    await Promise.resolve();
    stop("a");
    expect(call.signal.aborted).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("only suppresses errors from cancelled calls", async () => {
    const { start, stop } = setup();
    const log = jest.spyOn(logger, "error").mockImplementation(() => {});
    const cancelled = start("a");
    cancelled.signal.addEventListener("abort", () =>
      cancelled.reject(new Error("aborted"))
    );
    stop("a");
    const error = new Error("offline");
    const failed = start("b");
    failed.reject(error);
    await Promise.resolve();
    await Promise.resolve();
    stop("b");
    expect(failed.signal.aborted).toBe(false);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("Error in function call callback", error);
  });

  test.each(["client", "transport", "bot"])(
    "ends all pending handlers on %s disconnect",
    async (reason) => {
      const { client, transport, start, send } = setup();
      const a = start("a");
      const b = start("b");
      if (reason === "client") await client.disconnect();
      if (reason === "transport") transport.simulateDisconnect();
      if (reason === "bot")
        transport.simulateBotDisconnect({
          id: "bot",
          name: "Bot",
          local: false,
        });
      expect(a.signal.aborted).toBe(true);
      expect(b.signal.aborted).toBe(true);
      b.resolve("late");
      await Promise.resolve();
      expect(send).not.toHaveBeenCalled();
    }
  );
});
