/**
 * Copyright (c) 2026, Daily.
 *
 * SPDX-License-Identifier: BSD-2-Clause
 */

import type { ConversationMessage, ConversationMessagePart } from "./types";

const splitCache = new WeakMap<ConversationMessage, ConversationMessage[]>();

/**
 * Split a user or bot message into one message per run of consecutive parts
 * with the same speaker, each with that `speaker`. For the user, consecutive
 * final parts without a speaker form a run too, whose message has no
 * `speaker`, and an interim part without a speaker stays in the run before it,
 * since most STT services only name the speaker in the final transcript. For
 * the bot, a part without a speaker, such as a sound it performed, stays in
 * the run before it. A message whose parts have no speaker, or that is
 * neither the user's nor the bot's, is returned unchanged.
 *
 * A later message's first part drops the separator space that joined it to
 * the part before it.
 *
 * The first message keeps the original's `createdAt`; each later one takes its
 * first part's, moved a millisecond past the message before it when it isn't
 * already later. For the user, every message but the last is final, since
 * only the last part of a user message still changes. For the bot, every
 * message keeps the turn's `final`: its text runs ahead of its speech, so an
 * earlier voice's run can still be spoken after the next voice's text
 * arrives.
 *
 * The split is kept for each message object, so an unchanged message gives
 * back the same messages.
 */
export function splitMessageBySpeaker(
  message: ConversationMessage
): ConversationMessage[] {
  if (
    (message.role !== "user" && message.role !== "assistant") ||
    !message.parts.some((p) => p.speaker)
  ) {
    return [message];
  }
  let split = splitCache.get(message);
  if (!split) {
    split = splitIntoRuns(message);
    splitCache.set(message, split);
  }
  return split;
}

function splitIntoRuns(message: ConversationMessage): ConversationMessage[] {
  const runs: ConversationMessagePart[][] = [];
  for (const part of message.parts) {
    const run = runs[runs.length - 1];
    const joinsRun =
      !part.speaker && (message.role === "assistant" || !part.final);
    if (run && (joinsRun || run[0].speaker?.number === part.speaker?.number)) {
      run.push(part);
    } else {
      runs.push([part]);
    }
  }

  // Speakers' finals can arrive in the same millisecond, and apps tell
  // messages apart by createdAt.
  let previousTime = -Infinity;
  return runs.map((parts, index) => {
    const { speaker } = parts[0];
    let createdAt = index === 0 ? message.createdAt : parts[0].createdAt;
    const time = Date.parse(createdAt);
    if (time <= previousTime) {
      createdAt = new Date(previousTime + 1).toISOString();
    }
    previousTime = Math.max(time, previousTime + 1);
    return {
      ...message,
      parts:
        index === 0 ? parts : [withoutSeparator(parts[0]), ...parts.slice(1)],
      createdAt,
      final:
        index === runs.length - 1 || message.role === "assistant"
          ? message.final
          : true,
      ...(speaker && { speaker }),
    };
  });
}

/**
 * The part without its separator: the flag, and the space the conversation
 * hook put at the front of its spoken text.
 */
function withoutSeparator(
  part: ConversationMessagePart
): ConversationMessagePart {
  if (!part.needsSeparator) return part;
  const { text } = part;
  const isBotOutputText =
    typeof text === "object" && text !== null && "spoken" in text;
  return {
    ...part,
    needsSeparator: false,
    ...(isBotOutputText &&
      text.spoken.startsWith(" ") && {
        text: { ...text, spoken: text.spoken.slice(1) },
      }),
  };
}
