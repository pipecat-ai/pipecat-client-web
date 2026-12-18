/**
 * Copyright (c) 2026, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  RTVIEvent,
  type TranscriptionSpeaker,
  type UserPerceptionSignal,
} from "@pipecat-ai/client-js";
import { act, render } from "@testing-library/react";
import { createStore, Provider } from "jotai";

import { PipecatConversationProvider } from "@/conversation/PipecatConversationProvider";
import type {
  BotOutputText,
  ConversationMessage,
  ConversationMessagePart,
} from "@/conversation/types";
import { RTVIEventContext } from "@/RTVIEventContext";
import { usePipecatConversation } from "@/usePipecatConversation";

type Probe = {
  messages: ConversationMessage[];
  created: ConversationMessage[];
};

const A: TranscriptionSpeaker = { label: "A", number: 1 };
const B: TranscriptionSpeaker = { label: "B", number: 2 };

/**
 * Renders the real event wiring against a fake RTVI event bus, with one
 * conversation hook as it is by default and one with `splitBySpeaker` and
 * the bot's sounds.
 */
function renderConversation() {
  const store = createStore();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handlers = new Map<string, Set<(data?: any) => void>>();
  const probes: Record<"default" | "split", Probe> = {
    default: { messages: [], created: [] },
    split: { messages: [], created: [] },
  };

  const ProbeView = ({
    probe,
    splitBySpeaker,
  }: {
    probe: Probe;
    splitBySpeaker?: boolean;
  }) => {
    const { messages } = usePipecatConversation({
      splitBySpeaker,
      includeExpressionEvents: splitBySpeaker,
      onMessageCreated: (m) => probe.created.push(m),
    });
    probe.messages = messages;
    return null;
  };

  render(
    <Provider store={store}>
      <RTVIEventContext.Provider
        value={{
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          on: ((event: string, handler: (data?: any) => void) => {
            if (!handlers.has(event)) handlers.set(event, new Set());
            handlers.get(event)!.add(handler);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          }) as any,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          off: ((event: string, handler: (data?: any) => void) => {
            handlers.get(event)?.delete(handler);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          }) as any,
        }}
      >
        <PipecatConversationProvider>
          <ProbeView probe={probes.default} />
          <ProbeView probe={probes.split} splitBySpeaker />
        </PipecatConversationProvider>
      </RTVIEventContext.Provider>
    </Provider>
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const emit = (event: RTVIEvent, data?: any) => {
    act(() => {
      handlers.get(event)?.forEach((handler) => handler(data));
    });
  };

  const userInput = (
    text: string,
    final: boolean,
    speaker?: TranscriptionSpeaker,
    perception?: UserPerceptionSignal[]
  ) => {
    // A transcription a moment after the last, so each part gets its own time.
    jest.advanceTimersByTime(10);
    emit(RTVIEvent.UserInput, {
      text,
      input_type: "transcription",
      timestamp: "2026-11-11T00:00:00.000Z",
      final,
      user_id: "user",
      ...(speaker && { speaker }),
      ...(perception && { perception }),
    });
  };

  const userMessages = (probe: Probe) =>
    probe.messages.filter((m) => m.role === "user");

  let segmentId = 0;
  const botOutput = (text: string, speaker: TranscriptionSpeaker) => {
    jest.advanceTimersByTime(10);
    emit(RTVIEvent.BotOutput, {
      text,
      output_type: "sentence",
      will_be_spoken: true,
      spoken_status: "new",
      segment_id: ++segmentId,
      speaker,
    });
  };

  // The bot finishes speaking a segment, moving its speech past it.
  const botSpoke = (
    text: string,
    id: number,
    speaker: TranscriptionSpeaker
  ) => {
    emit(RTVIEvent.BotOutput, {
      text,
      output_type: "sentence",
      will_be_spoken: true,
      spoken_status: "completed",
      spoken_progress: { accumulated_text: text, remaining_text: "" },
      segment_id: id,
      speaker,
    });
  };

  const botSound = (text: string, speaker: TranscriptionSpeaker) => {
    emit(RTVIEvent.BotOutput, {
      text,
      output_type: "expression_sound",
      will_be_spoken: true,
      speaker,
    });
  };

  const botMessages = (probe: Probe) =>
    probe.messages.filter((m) => m.role === "assistant");

  return {
    emit,
    userInput,
    botOutput,
    botSpoke,
    botSound,
    probes,
    userMessages,
    botMessages,
  };
}

describe("diarized user turns", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("keeps one user message for the turn, with each part's speaker and perception", () => {
    const c = renderConversation();
    const tone: UserPerceptionSignal[] = [
      { name: "tone", labels: [{ label: "calm", confidence: 0.8 }] },
    ];
    c.emit(RTVIEvent.UserStartedSpeaking);
    c.userInput("My favorite fruit is the apple.", true, A, tone);
    c.userInput("Mine is the banana.", true, B);

    const [message] = c.userMessages(c.probes.default);
    expect(c.userMessages(c.probes.default)).toHaveLength(1);
    expect(message).not.toHaveProperty("speaker");
    expect(message.parts.map((p) => [p.text, p.speaker])).toEqual([
      ["My favorite fruit is the apple.", A],
      ["Mine is the banana.", B],
    ]);
    expect(message.parts[0].perception).toEqual(tone);
    expect(message.parts[1]).not.toHaveProperty("perception");
  });

  it("splits the turn into a message per speaker run with splitBySpeaker", () => {
    const c = renderConversation();
    c.emit(RTVIEvent.UserStartedSpeaking);
    c.userInput("My favorite fruit is the apple.", true, A);
    c.userInput("It's crunchy.", true, A);
    c.userInput("Mine is the banana.", true, B);
    c.userInput("And mine", false, A);

    const split = c.userMessages(c.probes.split);
    expect(
      split.map((m) => [m.speaker, m.final, m.parts.map((p) => p.text)])
    ).toEqual([
      [A, true, ["My favorite fruit is the apple.", "It's crunchy."]],
      [B, true, ["Mine is the banana."]],
      [A, false, ["And mine"]],
    ]);
  });

  it("still reports the whole turn as one message to onMessageCreated", () => {
    const c = renderConversation();
    c.emit(RTVIEvent.UserStartedSpeaking);
    c.userInput("My favorite fruit is the apple.", true, A);
    c.userInput("Mine is the banana.", true, B);

    const userCreated = c.probes.split.created.filter((m) => m.role === "user");
    expect(userCreated).toHaveLength(1);
  });
});

const partText = (part: ConversationMessagePart): string => {
  if (typeof part.text === "string") return part.text;
  const text = part.text as BotOutputText;
  return text.spoken + text.unspoken;
};

describe("bot turns with several voices", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const startBotTurn = (c: ReturnType<typeof renderConversation>) => {
    c.emit(RTVIEvent.BotReady, { version: "2.5.0" });
    c.emit(RTVIEvent.BotStartedSpeaking);
    c.botOutput("Welcome back to the show.", A);
    c.botOutput("Today we talk about fruit.", A);
    c.botOutput("I brought a banana.", B);
  };

  it("keeps one bot message for the turn, with each part's speaker", () => {
    const c = renderConversation();
    startBotTurn(c);

    const messages = c.botMessages(c.probes.default);
    expect(messages).toHaveLength(1);
    expect(messages[0]).not.toHaveProperty("speaker");
    expect(messages[0].parts.map((p) => p.speaker)).toEqual([A, A, B]);
    expect(messages[0].parts.map(partText).join("")).toBe(
      "Welcome back to the show. Today we talk about fruit. I brought a banana."
    );
  });

  it("splits the turn into a message per voice with splitBySpeaker", () => {
    const c = renderConversation();
    startBotTurn(c);

    const split = c.botMessages(c.probes.split);
    expect(split.map((m) => [m.speaker, m.parts.map(partText)])).toEqual([
      [A, ["Welcome back to the show.", " Today we talk about fruit."]],
      [B, ["I brought a banana."]],
    ]);
  });

  it("keeps a voice's run open while the turn is, since its speech can lag its text", () => {
    const c = renderConversation();
    startBotTurn(c);

    expect(c.botMessages(c.probes.split).map((m) => m.final)).toEqual([
      false,
      false,
    ]);
  });

  it("puts a sound performed at a voice change in the voice that made it", () => {
    const c = renderConversation();
    c.emit(RTVIEvent.BotReady, { version: "2.5.0" });
    c.emit(RTVIEvent.BotStartedSpeaking);
    c.botOutput("We missed the last ferry.", A);
    c.botOutput("I read the timetable upside down.", B);
    c.botSpoke("We missed the last ferry.", 1, A);
    c.botSound("laughter", B);

    const split = c.botMessages(c.probes.split);
    expect(split.map((m) => [m.speaker, m.parts.map(partText)])).toEqual([
      [A, ["We missed the last ferry."]],
      // The text keeps its separator after the sound, as anywhere in a turn.
      [B, ["laughter", " I read the timetable upside down."]],
    ]);
  });
});
