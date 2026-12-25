// SPDX-License-Identifier: BSD-2-Clause

import { describe, expect, it } from "@jest/globals";
import { PipecatClient, RTVIEvent } from "@pipecat-ai/client-js";
import { act, render, screen } from "@testing-library/react";
import { createStore, useStore } from "jotai";
import React from "react";

import { TransportStub } from "../../../client-js/tests/stubs/transport";
import { useMediaSupport } from "../../src/PipecatClientMediaSupport";
import { PipecatClientProvider } from "../../src/PipecatClientProvider";

function MediaProbe({ id }: { id: string }) {
  return <span data-testid={id}>{String(useMediaSupport().cam)}</span>;
}

describe("PipecatClientProvider stores", () => {
  it("keeps media support updates local to their client by default", () => {
    const first = new PipecatClient({ transport: new TransportStub() });
    const second = new PipecatClient({ transport: new TransportStub() });
    render(
      <>
        <PipecatClientProvider client={first}>
          <MediaProbe id="first" />
        </PipecatClientProvider>
        <PipecatClientProvider client={second}>
          <MediaProbe id="second" />
        </PipecatClientProvider>
      </>
    );

    expect(screen.getByTestId("second").textContent).toBe("undefined");
    act(() => {
      first.emit(RTVIEvent.MediaSupportUpdated, { cam: true });
    });
    expect(screen.getByTestId("first").textContent).toBe("true");
    expect(screen.getByTestId("second").textContent).toBe("undefined");
  });

  it("uses a caller-provided Jotai store", () => {
    const client = new PipecatClient({ transport: new TransportStub() });
    const store = createStore();
    function StoreProbe() {
      return <span>{useStore() === store ? "provided" : "different"}</span>;
    }

    render(
      <PipecatClientProvider client={client} jotaiStore={store}>
        <StoreProbe />
      </PipecatClientProvider>
    );

    expect(screen.getByText("provided")).toBeTruthy();
  });
});
