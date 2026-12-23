/**
 * Copyright (c) 2026, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { describe, expect, it, jest } from "@jest/globals";
import { Participant, RTVIEvent } from "@pipecat-ai/client-js";
import { act, renderHook } from "@testing-library/react";
import { createStore } from "jotai";
import React from "react";

import { PipecatClientProvider } from "../../src/PipecatClientProvider";
import { usePipecatClientMediaTrack } from "../../src/usePipecatClientMediaTrack";

function setup() {
  const listeners = new Map<RTVIEvent, (...args: unknown[]) => void>();
  const client = {
    on: jest.fn((event: RTVIEvent, handler: (...args: unknown[]) => void) => {
      listeners.set(event, handler);
    }),
    off: jest.fn((event: RTVIEvent) => {
      listeners.delete(event);
    }),
    tracks: () => ({ local: {}, bot: {} }),
  };
  const store = createStore();
  const wrapper: React.FC<React.PropsWithChildren> = ({ children }) => (
    <PipecatClientProvider client={client as never} jotaiStore={store}>
      {children}
    </PipecatClientProvider>
  );
  const { result } = renderHook(
    () => ({
      camera: usePipecatClientMediaTrack("video", "local"),
      screen: usePipecatClientMediaTrack("screenVideo", "local"),
      audio: usePipecatClientMediaTrack("audio", "bot"),
    }),
    { wrapper }
  );
  const emit = (
    event: RTVIEvent,
    track: Pick<MediaStreamTrack, "id" | "kind">,
    participant?: Participant
  ) =>
    act(() => {
      listeners.get(event)?.(track, participant);
    });
  return { result, emit };
}

describe("usePipecatClientMediaTrack", () => {
  const local = { id: "local", name: "Local User", local: true };
  const camera = { kind: "video", id: "cam" };
  const screen = { kind: "video", id: "screen" };
  const botAudio = { kind: "audio", id: "bot-audio" };

  it("clears the stopped screen track without clearing the local camera", () => {
    const { emit, result } = setup();
    emit(RTVIEvent.TrackStarted, camera, local);
    emit(RTVIEvent.ScreenTrackStarted, screen, local);
    expect(result.current.screen).toBe(screen);
    emit(RTVIEvent.ScreenTrackStopped, screen, local);
    expect(result.current.screen).toBeNull();
    expect(result.current.camera).toBe(camera);
  });

  it("keeps a replacement track when the previous track stops afterward", () => {
    const { emit, result } = setup();
    const nextScreen = { kind: "video", id: "screen2" };
    emit(RTVIEvent.ScreenTrackStarted, screen, local);
    emit(RTVIEvent.ScreenTrackStarted, nextScreen, local);
    emit(RTVIEvent.ScreenTrackStopped, screen, local);
    expect(result.current.screen).toBe(nextScreen);
    emit(RTVIEvent.ScreenTrackStopped, nextScreen, local);
    expect(result.current.screen).toBeNull();
  });

  it("clears a stopped bot audio track without a participant", () => {
    const { emit, result } = setup();
    emit(RTVIEvent.TrackStarted, botAudio);
    expect(result.current.audio).toBe(botAudio);
    emit(RTVIEvent.TrackStopped, botAudio);
    expect(result.current.audio).toBeNull();
  });
});
