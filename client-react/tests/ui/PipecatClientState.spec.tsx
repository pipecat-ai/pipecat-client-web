/**
 * Copyright (c) 2026, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { RTVIEvent } from "@pipecat-ai/client-js";
import { act, render } from "@testing-library/react";
import React from "react";

import { PipecatClientStateProvider } from "../../src/PipecatClientState";
import { RTVIEventContext } from "../../src/RTVIEventContext";
import { usePipecatClient } from "../../src/usePipecatClient";
import { usePipecatClientCamControl } from "../../src/usePipecatClientCamControl";
import { usePipecatClientMicControl } from "../../src/usePipecatClientMicControl";
import { usePipecatClientScreenShareControl } from "../../src/usePipecatClientScreenShareControl";

jest.mock("../../src/usePipecatClient", () => ({
  usePipecatClient: jest.fn(),
}));

const mockUsePipecatClient = usePipecatClient as unknown as jest.Mock;

/** A fake client whose device state the test sets directly. */
function fakeClient(state: { mic: boolean; cam: boolean; screen?: boolean }) {
  return {
    mediaSupport: {},
    get isMicEnabled() {
      return state.mic;
    },
    get isCamEnabled() {
      return state.cam;
    },
    get isSharingScreen() {
      return state.screen ?? false;
    },
    enableMic: jest.fn(),
    enableCam: jest.fn(),
  };
}

/** Renders the mic, cam and screen share controls inside the provider. */
function renderControls() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handlers = new Map<string, Set<(data?: any) => void>>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const on = (event: string, handler: (data?: any) => void) => {
    if (!handlers.has(event)) handlers.set(event, new Set());
    handlers.get(event)!.add(handler);
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const off = (event: string, handler: (data?: any) => void) => {
    handlers.get(event)?.delete(handler);
  };

  const result: {
    mic?: ReturnType<typeof usePipecatClientMicControl>;
    cam?: ReturnType<typeof usePipecatClientCamControl>;
    screen?: ReturnType<typeof usePipecatClientScreenShareControl>;
  } = {};
  const Probe: React.FC = () => {
    result.mic = usePipecatClientMicControl();
    result.cam = usePipecatClientCamControl();
    result.screen = usePipecatClientScreenShareControl();
    return null;
  };

  render(
    <RTVIEventContext.Provider
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      value={{ on: on as any, off: off as any }}
    >
      <PipecatClientStateProvider>
        <Probe />
      </PipecatClientStateProvider>
    </RTVIEventContext.Provider>
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const emit = (event: RTVIEvent, data?: any) => {
    act(() => {
      handlers.get(event)?.forEach((handler) => handler(data));
    });
  };

  return { result, emit };
}

describe("PipecatClientStateProvider local media state", () => {
  beforeEach(() => {
    mockUsePipecatClient.mockReset();
  });

  it("starts from the client, so a pre-join screen shows the flags", () => {
    mockUsePipecatClient.mockReturnValue(fakeClient({ mic: true, cam: true }));

    const { result } = renderControls();

    expect(result.mic?.isMicEnabled).toBe(true);
    expect(result.cam?.isCamEnabled).toBe(true);
  });

  it("re-reads the client on every transport state change", () => {
    const state = { mic: false, cam: false };
    mockUsePipecatClient.mockReturnValue(fakeClient(state));
    const { result, emit } = renderControls();

    state.mic = true;
    emit(RTVIEvent.TransportStateChanged, "connecting");

    expect(result.mic?.isMicEnabled).toBe(true);
  });

  it("re-reads the screen share on every transport state change", () => {
    const state = { mic: false, cam: false, screen: true };
    mockUsePipecatClient.mockReturnValue(fakeClient(state));
    const { result, emit } = renderControls();
    expect(result.screen?.isScreenShareEnabled).toBe(true);

    state.screen = false;
    emit(RTVIEvent.TransportStateChanged, "disconnected");

    expect(result.screen?.isScreenShareEnabled).toBe(false);
  });

  it("re-reads both devices after a toggle, as a call about one can change the other", () => {
    const state = { mic: true, cam: false };
    const client = fakeClient(state);
    client.enableCam.mockImplementation(() => {
      state.cam = true;
      state.mic = false;
    });
    mockUsePipecatClient.mockReturnValue(client);
    const { result } = renderControls();
    expect(result.mic?.isMicEnabled).toBe(true);

    act(() => result.cam?.enableCam(true));

    expect(result.cam?.isCamEnabled).toBe(true);
    expect(result.mic?.isMicEnabled).toBe(false);
  });

  it("doesn't read the cam or screen share where the transport has none", () => {
    const client = {
      ...fakeClient({ mic: true, cam: false }),
      mediaSupport: { cam: false, screenShare: false },
    };
    const camRead = jest.fn(() => true);
    const screenRead = jest.fn(() => true);
    Object.defineProperty(client, "isCamEnabled", { get: camRead });
    Object.defineProperty(client, "isSharingScreen", { get: screenRead });
    mockUsePipecatClient.mockReturnValue(client);

    const { result } = renderControls();

    expect(camRead).not.toHaveBeenCalled();
    expect(screenRead).not.toHaveBeenCalled();
    expect(result.cam?.isCamEnabled).toBe(false);
    expect(result.screen?.isScreenShareEnabled).toBe(false);
  });
});
