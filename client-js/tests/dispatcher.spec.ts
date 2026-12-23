/**
 * Copyright (c) 2024, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { afterEach, describe, expect, jest, test } from "@jest/globals";

import { MessageDispatcher } from "../client/dispatcher";
import { RTVIMessage, RTVIMessageType } from "../rtvi";

describe("MessageDispatcher", () => {
  let dispatcher: MessageDispatcher | undefined;

  afterEach(() => {
    dispatcher?.disconnect();
    dispatcher = undefined;
    jest.useRealTimers();
  });

  test("removes a request when sending throws, without dropping earlier requests", async () => {
    const error = new Error("Transport closed");
    const sendMethod = jest
      .fn<(message: RTVIMessage) => void>()
      .mockImplementationOnce(() => {})
      .mockImplementationOnce(() => {
        throw error;
      });
    dispatcher = new MessageDispatcher(sendMethod);

    const pending = dispatcher.dispatch({ t: "ping", d: null });
    const sent = sendMethod.mock.calls[0][0];
    await expect(dispatcher.dispatch({ t: "failed", d: null })).rejects.toBe(
      error
    );

    const response = new RTVIMessage(
      RTVIMessageType.SERVER_RESPONSE,
      { t: "ping", d: "pong" },
      sent.id
    );
    dispatcher.resolve(response);
    await expect(pending).resolves.toBe(response);
    expect(dispatcher["_queue"]).toHaveLength(0);
  });

  test.each([50, 100, 150])(
    "checks a 100ms request timeout when the response arrives after %ims",
    async (elapsed) => {
      jest.useFakeTimers();
      const sendMethod = jest.fn<(message: RTVIMessage) => void>();
      dispatcher = new MessageDispatcher(sendMethod);

      const pending = dispatcher.dispatch(
        { t: "ping", d: null },
        RTVIMessageType.CLIENT_MESSAGE,
        100
      );
      const response = new RTVIMessage(
        RTVIMessageType.SERVER_RESPONSE,
        { t: "ping", d: "pong" },
        sendMethod.mock.calls[0][0].id
      );

      jest.advanceTimersByTime(elapsed);
      dispatcher.resolve(response);

      if (elapsed < 100) {
        await expect(pending).resolves.toBe(response);
      } else {
        await expect(pending).rejects.toMatchObject({
          type: RTVIMessageType.ERROR_RESPONSE,
          data: { error: "Timed out waiting for response", msgType: "ping" },
        });
      }
      expect(dispatcher["_queue"]).toHaveLength(0);
    }
  );

  test("rejects pending requests on disconnect", async () => {
    dispatcher = new MessageDispatcher(() => {});

    const pending = dispatcher.dispatch({ t: "get-config", d: { a: 1 } });
    dispatcher.disconnect();

    const error = (await pending.catch((e) => e)) as RTVIMessage;
    expect(error.type).toBe(RTVIMessageType.ERROR_RESPONSE);
    expect(error.data).toEqual({
      error: "Disconnected before response was received",
      msgType: "get-config",
      data: { a: 1 },
      fatal: false,
    });
  });

  test("rejects pending requests on clearQueue", async () => {
    dispatcher = new MessageDispatcher(() => {});

    const pending = dispatcher.dispatch({ t: "get-config", d: { a: 1 } });
    dispatcher.clearQueue();

    const error = (await pending.catch((e) => e)) as RTVIMessage;
    expect(error.type).toBe(RTVIMessageType.ERROR_RESPONSE);
    expect(error.data).toEqual({
      error: "Request cleared before response was received",
      msgType: "get-config",
      data: { a: 1 },
      fatal: false,
    });
  });

  test("still resolves requests answered before disconnect", async () => {
    const sendMethod = jest.fn<(message: RTVIMessage) => void>();
    dispatcher = new MessageDispatcher(sendMethod);

    const pending = dispatcher.dispatch({ t: "ping", d: null });
    const sent = sendMethod.mock.calls[0][0];
    const response = new RTVIMessage(
      RTVIMessageType.SERVER_RESPONSE,
      { t: "ping", d: "pong" },
      sent.id
    );
    dispatcher.resolve(response);
    dispatcher.disconnect();

    await expect(pending).resolves.toBe(response);
  });
});
