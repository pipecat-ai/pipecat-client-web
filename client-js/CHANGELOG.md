# Changelog

All notable changes to **Pipecat Client JS** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.20.1](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.20.0...client-js-v1.20.1) (2026-12-23)


### Bug Fixes

* **client-js:** don't duplicate or reuse the start request's Content-Type ([f6a6849](https://github.com/pipecat-ai/pipecat-client-web/commit/f6a684953a9ffd38eb4c1f61dc1f960f388b36e9))
* **client-js:** reject makeRequest when the request can't be built ([5f7e0c5](https://github.com/pipecat-ai/pipecat-client-web/commit/5f7e0c504d7e6a5b8317696f3182e6f81c828d14))

## [1.20.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.19.0...client-js-v1.20.0) (2026-12-18)

### Features

* Transports can now read information about the client library through the new `Transport.aboutClient` property. `PipecatClient` sets it to the same `AboutClientData` it sends in `client-ready` (library name and version, platform, platform details) just before calling the transport's `connect()`, so details that wrappers like `@pipecat-ai/client-react` add after the client is constructed are included. Transports can use it to report the client to their own service, for example in call logs. ([6562cbb](https://github.com/pipecat-ai/pipecat-client-web/commit/6562cbb285a5cc5d8fc19748bd43971f67afed27))
* Added `getAboutClient()`, which returns the about-client data accumulated by `setAboutClient()`, or `undefined` if none has been set. ([6562cbb](https://github.com/pipecat-ai/pipecat-client-web/commit/6562cbb285a5cc5d8fc19748bd43971f67afed27))
* Support RTVI protocol 2.5.0: `BotOutputData` has an optional `speaker`, naming which of the bot's voices says the text when the bot speaks with several. ([#315](https://github.com/pipecat-ai/pipecat-client-web/pull/315))

### Bug Fixes

* Pending `sendClientRequest()` calls now reject when the transport drops instead of waiting for a timeout. ([d2f92cb](https://github.com/pipecat-ai/pipecat-client-web/commit/d2f92cb3be0f60761d3ef60929337d20a473f190))
* `RTVIEvent.ClientUserAudioLevel` and `RTVIEvent.ClientBotAudioLevel` now fire when a transport reports levels through `onClientUserAudioLevel` and `onClientBotAudioLevel` directly. ([#311](https://github.com/pipecat-ai/pipecat-client-web/pull/311))
* A failed message send no longer causes a second, unhandled rejection on timeout or disconnect. ([#313](https://github.com/pipecat-ai/pipecat-client-web/pull/313))

## [1.19.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.18.0...client-js-v1.19.0) (2026-12-08)

### ⚠ BREAKING CHANGES

* **client-js:** subsequent connects() no longer turn on mic/cam based off their state on the previous disconect(). Instead, depending on use of methods like initDevices()/enableMic()/enableCam() outside a session, they will either keep the state they were in prior to connect() or use the constructor flags. Also, after a call to initDevices(), enableMic(), enableCam(), or connect(), isMicEnabled / isCamEnabled will now always report current state. Before, depending on call state, they might have represented intended state or what state might happen on connect().

### Features

* `PipecatClient` now supports a pre-join experience without requiring `initDevices()`. If the app calls `initDevices()`, `enableMic()` or `enableCam()` before `connect()`, then `connect()` (and `startBot()` / `startBotAndConnect()`) leaves the devices exactly as the app set them, for the life of the client. Without such a call, each `connect()` turns the devices on according to the `enableMic` / `enableCam` constructor options. See [client methods](https://docs.pipecat.ai/api-reference/client/js/client-methods). ([85755ad](https://github.com/pipecat-ai/pipecat-client-web/commit/85755addd82186866554ada8177568ca1545f027))
* `isMicEnabled` and `isCamEnabled` now report the `enableMic` / `enableCam` options until the client's first device call or `connect()` (`isCamEnabled` is `false` when the transport can't capture video), so a pre-join UI can show the right state before any device starts. After that they report whether the device is on, as tracked by the transport. ([4156791](https://github.com/pipecat-ai/pipecat-client-web/commit/41567918d764bd7b9fbc530485c0a36519737a12))

### Changed

* `initDevices()` now runs once between sessions. After any `initDevices()`, `enableMic()`, `enableCam()` or `connect()`, further calls only re-emit the available mics, cams and speakers until `disconnect()`. To recover a device that failed to start, call `enableMic(true)` / `enableCam(true)` instead of calling `initDevices()` again. ([85755ad](https://github.com/pipecat-ai/pipecat-client-web/commit/85755addd82186866554ada8177568ca1545f027))
* When the app hasn't made a device call before connecting, `connect()` after a `disconnect()` turns the devices on again according to `enableMic` / `enableCam`, instead of skipping device initialization on reconnect. `connect()` and `startBot()` no longer use `needsInit()` to make this decision. ([85755ad](https://github.com/pipecat-ai/pipecat-client-web/commit/85755addd82186866554ada8177568ca1545f027))

### Bug Fixes

* **client-js:** reject connect() with the bot's reason when it errors or leaves first ([e651299](https://github.com/pipecat-ai/pipecat-client-web/commit/e651299b6407ef003352202997ea575c01e547b5))
* **client-js:** settle failed and stalled connection attempts ([22daa6a](https://github.com/pipecat-ai/pipecat-client-web/commit/22daa6a98a42cfa96be4c9d3601bc614d8a9441e))
* `connect()` no longer hangs when the devices fail to start during connection; the failure is logged and the connection proceeds. ([85755ad](https://github.com/pipecat-ai/pipecat-client-web/commit/85755addd82186866554ada8177568ca1545f027))

### Other

* `@pipecat-ai/client-js` 2.0.0 was published by mistake. This release, 1.19.0, contains the same changes and replaces it. If you installed 2.0.0, change your dependency to `^1.19.0` so later 1.x releases resolve. ([c385c02](https://github.com/pipecat-ai/pipecat-client-web/commit/c385c0229c7a30161dd3628f388b2b0806feee15))

## [1.18.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.17.0...client-js-v1.18.0) (2026-11-25)


### Features

* **client-js:** generate the RTVI protocol types from Pipecat's AsyncAPI document ([bec4531](https://github.com/pipecat-ai/pipecat-client-web/commit/bec45313b6368923b83d9593b636af5fa48fef90))
* **client-js:** name the audio level callbacks after where the level is measured ([4c513bc](https://github.com/pipecat-ai/pipecat-client-web/commit/4c513bc21cc793839fc011455b2f5a25698e49c4))
* **client-js:** report the audio levels the bot measures ([705006d](https://github.com/pipecat-ai/pipecat-client-web/commit/705006de35cf31375427a3b635985dba536f8ed7))
* **client-js:** report the bot's system logs ([c724610](https://github.com/pipecat-ai/pipecat-client-web/commit/c724610ba9fa1d5228bf011204002bbb9287f958))
* **client-js:** report the bot's voice activity ([942158b](https://github.com/pipecat-ai/pipecat-client-web/commit/942158b058db4c94308d08a431eeba55a0669d8c))
* **client-js:** report the marker in the bot's LLM responses ([8453d1a](https://github.com/pipecat-ai/pipecat-client-web/commit/8453d1ae616297801a1d4ea1f5c4b9314ce67b32))
* **client-js:** speak RTVI 2.4.0 from its protocol document ([6b6d23b](https://github.com/pipecat-ai/pipecat-client-web/commit/6b6d23b3f4236a4daaefc357d1c0babc66681967))
* **client-js:** sync the RTVI document from Pipecat on GitHub ([2def7b9](https://github.com/pipecat-ai/pipecat-client-web/commit/2def7b9bf003df8ad3f0e530c2913e89012d49f3))
* **client-js:** type every metric the RTVI server reports ([80c1980](https://github.com/pipecat-ai/pipecat-client-web/commit/80c19808528d01bbaaf2620484c662f648b09314))
* **client-js:** warn when deprecated callbacks are used ([4478064](https://github.com/pipecat-ai/pipecat-client-web/commit/44780649396da8a4fe21f0c7b8227aa082bc748f))


### Bug Fixes

* **client-js:** make UICommandData's payload optional ([94dd608](https://github.com/pipecat-ai/pipecat-client-web/commit/94dd60823089b5c85178497f25d16b02c56d92c7))

## [1.17.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.16.0...client-js-v1.17.0) (2026-11-23)

### Features

* Added `RTVIEvent.FlowNodeEntered` and the `onFlowNodeEntered` callback, which report each `flow-node-entered` message a bot built with Pipecat Flows sends when its conversation flow enters a node. Their `FlowNodeEnteredData` carries the `node` and, when the bot sends them, the `previous_node`, the `function` that moved the flow, the node's `metadata`, the function's `function_metadata`, and for a node of a subflow its `parent`. The `flowNode` property holds the latest one, or `null` before the flow's first node and after disconnecting. `RTVI_PROTOCOL_VERSION` is now 2.4.0; once a client has sent `client-ready`, bots send the message only to clients of 2.4.0 or later. ([937f681](https://github.com/pipecat-ai/pipecat-client-web/commit/937f681a8be439a22c6663877c306d6d05871263))
* With speaker diarization on, transcriptions now say who spoke: `UserInputData.speaker` (on `onUserInput` / `RTVIEvent.UserInput`) and `STTRawTextData.speaker` (on `onSttRawText` / `RTVIEvent.SttRawText`) are a new `TranscriptionSpeaker`, with the STT provider's `label` and the speaker's `number` in the order speakers first spoke, starting at 1. The field is absent when the bot's STT service doesn't tell speakers apart. ([#288](https://github.com/pipecat-ai/pipecat-client-web/pull/288))

## [1.16.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.15.0...client-js-v1.16.0) (2026-10-29)

### Features

* Added `RTVIEvent.BotInterrupted` and the `onBotInterrupted` callback, fired when the bot reports that its in-flight output was cut off, whether by the user speaking or by text sent with `run_immediately`. Whatever the bot was in the middle of saying will not be spoken. Requires a bot on RTVI protocol 2.0.0 or later. See [callbacks](https://docs.pipecat.ai/api-reference/client/js/callbacks). ([340a47e](https://github.com/pipecat-ai/pipecat-client-web/commit/340a47ee1a432501a210e84b1051971db3dc0b80))
* Added expressive conversation (alpha) to bot output: `BotOutputData.delivery` carries the delivery of the text just spoken, such as `["cheerful", "emphasis"]`, and the `BotOutputType.EXPRESSION_SOUND` and `BotOutputType.EXPRESSION_PAUSE` output types mark the sounds (such as `"laughs"`) and pauses (in milliseconds) the bot performs. `RTVI_PROTOCOL_VERSION` is now `2.3.0`; bots send expression sounds and pauses only to clients of 2.3.0 or later. ([8ceacdb](https://github.com/pipecat-ai/pipecat-client-web/commit/8ceacdb365600e649e5d9c5968f436d83e0e035b))
* Added `RTVIEvent.BotDeliveryUpdated` and the `onBotDeliveryUpdated` callback, reported when the bot's delivery changes, with `{ delivery, previous }`; `delivery` is `null` once the bot stops speaking or leaves, or the client disconnects. ([8ceacdb](https://github.com/pipecat-ai/pipecat-client-web/commit/8ceacdb365600e649e5d9c5968f436d83e0e035b))
* Added `RTVIEvent.BotExpression` and the `onBotExpression` callback, reported for each sound (`{ kind: BotExpressionKind.SOUND, sound }`, such as `"laughs"`) or pause (`{ kind: BotExpressionKind.PAUSE, duration_ms }`) the bot performs. ([8ceacdb](https://github.com/pipecat-ai/pipecat-client-web/commit/8ceacdb365600e649e5d9c5968f436d83e0e035b))
* Added `UserInputData.perception` (alpha): for a transcription, how the user said it, when the bot's STT service reports a reading, as a list of `UserPerceptionSignal`s. Each signal has a `name`, such as `"tone"` or `"speech_rate"`, and is read either as `labels` (`UserPerceptionLabel`s with a `confidence` from 0 to 1, likeliest first) or as a `value`. Interim transcriptions can carry one too. ([ea55510](https://github.com/pipecat-ai/pipecat-client-web/commit/ea555100ff417b04ed412bf896dc3a5aba598ebd))

### Bug Fixes

* Fixed the bot's capabilities and protocol version staying set, and `mediaSupport()` still reflecting them, after the connection drops without `disconnect()` being called. ([4c75b58](https://github.com/pipecat-ai/pipecat-client-web/commit/4c75b58c54b54ea131926468977114adcee52d85))

## [1.15.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.14.0...client-js-v1.15.0) (2026-10-25)

### Features

* Added `output_type` to `BotOutputData`, the counterpart of `UserInputData.input_type`. It says what kind of text a `bot-output` message holds, such as `"sentence"`, `"backchannel"` or a custom type like `"code"`. Pipecat 1.14.0 and later send it ([pipecat#6351](https://github.com/pipecat-ai/pipecat/pull/6351)), and for older bots the client fills it in from `text_type` or `aggregated_by`. Hopefully the last time we bike shed this :) ([595f34d](https://github.com/pipecat-ai/pipecat-client-web/commit/595f34d360109083bf69957efa3076381845d891))
* Added the `BotOutputType` enum for `output_type` values, the counterpart of `UserInputType`. ([8eaadb5](https://github.com/pipecat-ai/pipecat-client-web/commit/8eaadb5f56c9791a251a95b096d81cbaf7a8cf34))

### Deprecations

* Deprecated `BotOutputData.text_type`. Read `output_type` instead, which carries the same value. The client keeps filling in `text_type` and `aggregated_by` with that value, so existing code keeps working. ([595f34d](https://github.com/pipecat-ai/pipecat-client-web/commit/595f34d360109083bf69957efa3076381845d891))
* Deprecated `TextType` and `AggregationType`. Use `BotOutputType` instead, which has the same members; both old names still work as values and as types, including member types such as `TextType.BACKCHANNEL`. ([8eaadb5](https://github.com/pipecat-ai/pipecat-client-web/commit/8eaadb5f56c9791a251a95b096d81cbaf7a8cf34), [520a802](https://github.com/pipecat-ai/pipecat-client-web/commit/520a802f0ef476f86fb1a6baef8df581aa39ba67))

## [1.14.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.13.1...client-js-v1.14.0) (2026-10-14)

### Features

* Added support for new `botCapabilities` field in the `bot-ready` event. With this, introduced a new method, `mediaSupport()` which returns a mapping of media type to whether that media is supported in the call. This takes into consideration both what the Transport can support as well as what capabilities were returned by the bot. See [docs for more](https://docs.pipecat.ai/api-reference/client/js/client-methods#mediasupport). This also includes a new [`MediaSupportUpdated` event](https://docs.pipecat.ai/api-reference/client/js/callbacks#media-events) ([c4331d5](https://github.com/pipecat-ai/pipecat-client-web/commit/c4331d5e28b2e43a397ce2c85252af8706d94150))
* Added support for the RTVI 2.2.0 raw text messages, which report what the bot's STT, LLM and TTS produced, for debugging. `stt-raw-text` arrives through the new `onSttRawText` callback and `RTVIEvent.SttRawText` with `STTRawTextData` (`text`, `final`, `timestamp`, `user_id`). `llm-raw-text` and `tts-raw-text` arrive through `onLlmRawText` / `RTVIEvent.LlmRawText` and `onTtsRawText` / `RTVIEvent.TtsRawText`, each with a `text` field. Bots send them only when enabled, with Pipecat's `stt_raw_text_enabled`, `llm_raw_text_enabled` and `tts_raw_text_enabled` `RTVIObserverParams`. ([1caa6de](https://github.com/pipecat-ai/pipecat-client-web/commit/1caa6de2152632dac9a2a2f88c49688698b40b44))
* Added support for the new RTVI `user-input` event, which reports what the user said or typed back to the client via a new `onUserInput` callback and corresponding `UserInput` event. The event includes an `input_type` which can be `transcription`, `chat`, or `backchannel` (a short acknowledgment like "mhm" said while the other side is talking). To support matching `chat` acknowledgments to the text that was sent, `sendText()` now returns the id of its `send-text` message, which the acknowledgment carries as `msg_id`. ([079b558](https://github.com/pipecat-ai/pipecat-client-web/commit/079b55804beca603931e5eac10b9c8af91ec5002))
* Added support for bot backchannels, which arrive as `bot-output` messages with the new `text_type` field set to `"backchannel"`. Note: `TextType` replaces `AggregationType` and `BotOutputData.text_type` replaces `aggregated_by`; the old names still work but are deprecated. ([079b558](https://github.com/pipecat-ai/pipecat-client-web/commit/079b55804beca603931e5eac10b9c8af91ec5002))
* Added File and image upload support. Clients can now send files and images into the conversation with the new [`sendFile()` method](https://docs.pipecat.ai/api-reference/client/js/client-methods#sendfile), which delivers an RTVI send-file message the bot incorporates into its LLM context. Hand it a local file or a URL reference: small files are sent inline, larger ones are automatically uploaded first to the endpoint if provided either via the new constructor parameter, [`fileUploadEndpoint`](https://docs.pipecat.ai/api-reference/client/js/client-constructor#param-file-upload-endpoint), or via a new field, `fileUploadUrl`, in your server's `/start` response. The SDK handles the upload and URL plumbing, so you don't have to construct upload routes yourself. An optional text prompt can accompany the file to guide the model's response, and options control whether the bot responds immediately and whether it replies with audio. Requires a server running Pipecat ≥ 1.13.0, with uploads enabled (-u/--uploads-folder or a custom storage backend) for files beyond the inline size. ([11ada06](https://github.com/pipecat-ai/pipecat-client-web/commit/11ada06d71f7f201be669ce8f785e3e928a104f8))

### Deprecations

* Deprecated the `user-transcription`, `bot-llm-text` and `bot-tts-text` events, matching Pipecat 1.13.0, which deprecates the messages behind them. To show what the user said, use `RTVIEvent.UserInput` / `onUserInput` instead of `RTVIEvent.UserTranscript` / `onUserTranscript`. To show the bot's text, use `RTVIEvent.BotOutput` / `onBotOutput` instead of `RTVIEvent.BotLlmText` / `onBotLlmText` and `RTVIEvent.BotTtsText` / `onBotTtsText`. To inspect what the STT, LLM and TTS produced, use the new raw text events. `RTVIMessageType.USER_TRANSCRIPTION`, `BOT_LLM_TEXT` and `BOT_TTS_TEXT` are deprecated too. The `bot-llm-started/stopped` and `bot-tts-started/stopped` events aren't deprecated. ([1caa6de](https://github.com/pipecat-ai/pipecat-client-web/commit/1caa6de2152632dac9a2a2f88c49688698b40b44))

### Bug Fixes

* Fixed issue where pending requests continued to hang on disconnect ([1625ed7](https://github.com/pipecat-ai/pipecat-client-web/commit/1625ed7bbaf679cc817bd17f718c398ecbbdddd0))

## [1.13.1](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.13.0...client-js-v1.13.1) (2026-09-04)


### Bug Fixes

* **client-js:** align ErrorData with server payload ([6d4907f](https://github.com/pipecat-ai/pipecat-client-web/commit/6d4907f8c0a49808504e2d87ff509618ded19385))

## [1.13.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.12.0...client-js-v1.13.0) (2026-07-14)


### Features

* **js:** accept DTMF key sequences in sendDTMF ([5c5ce54](https://github.com/pipecat-ai/pipecat-client-web/commit/5c5ce54f74a7f5426ab7df868704e70996941aac))
* **js:** add sendDTMF method and DTMFButton type ([47ad59a](https://github.com/pipecat-ai/pipecat-client-web/commit/47ad59a6ce9b36524a12907eaee1214897a5a2d2))

## [1.12.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.11.0...client-js-v1.12.0) (2026-06-18)


### Bug Fixes

* respect final flag in mergeMessages and handle user-llm-text event ([bed406f](https://github.com/pipecat-ai/pipecat-client-web/commit/bed406f679faa7428d7d93780db877c17cd0bdb8))


### Miscellaneous Chores

* **js:** force release 1.12.0 for RTVI protocol 2.0.0 ([#215](https://github.com/pipecat-ai/pipecat-client-web/issues/215)) ([#229](https://github.com/pipecat-ai/pipecat-client-web/issues/229)) ([b966fe3](https://github.com/pipecat-ai/pipecat-client-web/commit/b966fe385b65938265e3410fd8d04f4cd10f5d36))

## [1.11.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.10.0...client-js-v1.11.0) (2026-06-02)


### Features

* **js:** new callback for handling unsupported features ([3f38460](https://github.com/pipecat-ai/pipecat-client-web/commit/3f384604a1c3e5d38ba991319df6406a3b044850))

## [1.10.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.9.1...client-js-v1.10.0) (2026-05-27)


### Features

* **js:** bump RTVI protocol version to 1.4.0 ([e5d2568](https://github.com/pipecat-ai/pipecat-client-web/commit/e5d256815eb69c5bef76d3d7fa8865b8dab42733))
* **js:** rename UI agent -&gt; worker; UIAgent -&gt; UIWorker ([4a232a0](https://github.com/pipecat-ai/pipecat-client-web/commit/4a232a0ae95e30d9f9917fb4b82e4aafa346eb56))
* **js:** rename UI task protocol to job-group ([de1f3b3](https://github.com/pipecat-ai/pipecat-client-web/commit/de1f3b336b09e7f7ebc9e7d7dbb6def9c72c1426))


### Bug Fixes

* **js:** bump uuid to ^11.1.1 to patch GHSA-w5hq-g745-h8pq ([c4f9108](https://github.com/pipecat-ai/pipecat-client-web/commit/c4f9108c43cd0fbf0260f93007360f0305ce8881))

## [1.9.1](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.9.0...client-js-v1.9.1) (2026-05-22)


### Bug Fixes

- `A11ySnapshotStreamer` now re-captures a snapshot when native form
  controls change. Checkbox/radio toggles, text inputs, and `<select>`
  changes update an element's property (`.checked` / `.value`), which a
  `MutationObserver` can't observe, so the streamed snapshot went stale.
  The streamer now also listens for `input` and `change` events.
  ([#212](https://github.com/pipecat-ai/pipecat-client-web/pull/212))

## [1.9.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.8.0...client-js-v1.9.0) (2026-05-08)


### Features

- **UI Agent protocol (v1).** Client-side support for AI agents that
  observe and drive a GUI app, paired with the `UIAgent` work in
  `pipecat-ai-subagents`.
  - New `PipecatClient` helpers for the protocol:
    `sendUIEvent(event, payload)`, `startUISnapshotStream(options?)`,
    `stopUISnapshotStream()`, and `cancelUITask(taskId, reason?)`.
    Incoming `ui-command` and `ui-task` messages are available through
    constructor callbacks (`onUICommand`, `onUITask`) and normal
    `RTVIEvent.UICommand` / `RTVIEvent.UITask` subscriptions.
  - New `A11ySnapshotStreamer` class that walks the document's
    accessibility tree and streams snapshots to the server on DOM
    mutations, focus changes, scroll-end, resize, and tab visibility.
    Managed by `PipecatClient.startUISnapshotStream(...)`; still
    exported as a low-level escape hatch for advanced use.
  - New `snapshotDocument(root?, options?)` for one-off snapshots and
    `findElementByRef(ref)` for resolving a server-supplied snapshot
    ref (e.g. `"e42"`) back to a live DOM element. Refs are stable
    across snapshots while the DOM node is mounted.
  - New `A11yNode` and `A11ySnapshot` types describing the wire shape,
    plus `SnapshotOptions` and `A11ySnapshotStreamerOptions`. The walker
    supports per-node viewport tracking via `trackViewport` (default
    on) and PII opt-out via the `data-a11y-exclude` attribute on any
    element.
  - New built-in command payload types (`ToastPayload`, `NavigatePayload`,
    `ScrollToPayload`, `HighlightPayload`, `FocusPayload`) matching the
    server's command vocabulary, plus `UIEventData`, `UICommandData`,
    `UISnapshotData`, `UICancelTaskData`, and `UITaskData`.
  - New `RTVIMessageType` members for the protocol's UI types
    (`UI_EVENT`, `UI_COMMAND`, `UI_SNAPSHOT`, `UI_CANCEL_TASK`,
    `UI_TASK`).
  - Bumped `RTVI_PROTOCOL_VERSION` from `1.2.0` to `1.3.0`, matching the
    server-side bump that introduces the `ui-*` message types. Purely
    additive: only new top-level RTVI message types are introduced and no
    existing wire shapes changed. The server's major-version compatibility
    check on `client-ready` still passes for older 1.x clients/servers, so
    cross-version connections continue to work; older endpoints simply do
    not exercise the new types.

## [1.8.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.7.0...client-js-v1.8.0) (2026-04-30)


### Features

* **js:** add MediaState lifecycle on PipecatClient ([09cf915](https://github.com/pipecat-ai/pipecat-client-web/commit/09cf915db7138b54e56c6145258b7f797b72c3a8))
* **js:** add MediaState lifecycle on PipecatClient ([793e162](https://github.com/pipecat-ai/pipecat-client-web/commit/793e1625efe40ea6e37199e6212f978810caa93b))


### Bug Fixes

* **client-js:** only warn on deprecated onBotTranscript when subscribed ([c4c7390](https://github.com/pipecat-ai/pipecat-client-web/commit/c4c7390407548951645029744e04d634390bfe2b))
* **js:** only warn on deprecated onBotTranscript when subscribed ([0df6ffc](https://github.com/pipecat-ai/pipecat-client-web/commit/0df6ffcfbd8826ea640269a212f43b794e244151))

## [1.7.0](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.6.1...client-js-v1.7.0) (2026-03-24)

### Features

* Introduced a new `PipecatClientOption`: `disconnectOnBotDisconnect` (defaults to True). When set to `True`, the client will disconnect whenever the bot disconnects. This also fixed a behavioral regression, where the client was no longer disconnecting automatically. ([2f6fbdb](https://github.com/pipecat-ai/pipecat-client-web/commit/2f6fbdbdd44e01faa80f11d70c93e73b41cf3ad7))

## [1.6.1](https://github.com/pipecat-ai/pipecat-client-web/compare/client-js-v1.6.0...client-js-v1.6.1) (2026-03-05)

### Bug Fixes

- Added conditional `exports` map for proper ESM/CJS resolution, fixing SSR errors in Vite where named exports from CJS modules could not be imported ([#114](https://github.com/pipecat-ai/pipecat-client-web/issues/114))

## [1.6.0]

### Added

- `_maxMessageSize` introduced to `Transports` along with a `MessageTooLargeError` for
  proper handling of attempts to send a message larger than what the transport can handle
- Added support for new `llm-function-call-started`, `llm-function-call-in-progress`, and `llm-function-call-stopped` RTVI events with corresponding `onLLMFunctionCallStarted`, `onLLMFunctionCallInProgress`, and `onLLMFunctionCallStopped` callbacks. These events optionally include metadata about the function call that triggered them, as dictated by the server. See below: `onLLMFunctionCallInProgress` should be used in lieu of the now deprecated `onLLMFunctionCall` callback.
- Added support for new `user-mute-started` and `user-mute-stopped` RTVI events with corresponding `onUserMuteStarted` and `onUserMuteStopped` callbacks. These events notify when the server is ignoring audio from the client (server-side muting). The client should continue sending audio normally but may want to show some indication to the user.

### Changed

- Updated RTVI Version to 1.2.0 to indicate recent changes:
  - New Message Support: `send-text`, `bot-output`, function call events, user mute events
  - Deprecated Messages: `append-to-context`, `bot-transcription`, and `llm-function-call`

### Fixed

- Fixed issues preventing clients from successfully providing a `Request` type as the endpoint to an `APIRequest`
- Fixed a bug where the transport would not initialize devices when starting a bot if the transport was already disconnected.

### Deprecated

- Per the introduction of the more thorough set of function call events, `onLLMFunctionCall` has been deprecated and replaced by `onLLMFunctionCallInProgress`. The existence of the `function_name` and `args` in the data provided is determined by the server as a security measure. Note that the `FunctionCallHandler`s are still valid and are now triggered from `llm-function-call-in-progress` events that include a `function_name`. These callbacks are specifically meant for returning data to the server that is needed to resolve the function call (ex. getting the location of the client to resolve a get_weather function call).

## [1.5.0]

### Added

- Implemented support for the new `botOutput` RTVI message. This message is now the preferred
  way of communicating a holistic view of what the bot "says". It includes a `spoken` field, indicating whether the text has been spoken along with a field, `aggregated_by`, to indicate what
  the text represents. By default, with TTS services that support word-by-word output, you can
  expect two `agggregated_by` values for `botOutput` events: `"sentence"` and `"word"`. All
  sentence events are guaranteed to be in order, while word events come in at the time of being
  spoken. This allows for building karaoke-like UIs where the sentence is displayed and each word
  is highlighted as it's spoken. This event also provides continuity across bot output even when
  the TTS is skipped or does not exist. And if your pipeline takes advantage of customizing how
  the LLM text is aggregated, you can handle custom `aggregated_by` fields, like `"code"` or
  `"address"` or `"url"`, allowing the server to do the parsing.

### Deprecated

- Deprecated the `botTranscript` event and associated `onBotTranscript` callbacks in lieu of
  the more thorough and accurate `botOutput` event.

### Fixed

- Fixed dependency vulnerabilities in js-yaml

## [1.4.1]

### Added

- Saved the parameters used to start the bot, so transports can access them.

## [1.4.0]

### Added

- Introduced `onBotStarted`/`'botStarted'` callbacks for `startBot()`, providing a way for clients to use callbacks to get the return value from the startBot REST endpoint whether calling `startBot()` directly or via `startBotAndConnect()`. As a part of this, `startBot()` will also now trigger the `error` callbacks, reporting `fatal: true` when `startBot()` fails for any reason.
- Added new `sendText()` method to support the new RTVI `send-text` event. The method takes a string, along with an optional set of options to control whether the bot should respond immediately and/or whether the bot should respond with audio (vs. text only). Note: This is a replacement for the current `appendToContext()` method and changes the default of `run_immediately` to `True`.

### Deprecated

- Deprecated `appendToContext()` in lieu of the new `sendText()` method. This sets a standard for future methods like `sendImage()`.

## [1.3.0]

### Added

- Add rest_helpers and utils to client-js library
- Added support for registering a generic callback for LLM function call events to maintain consistency and flexibility.
- Added two new `RTVIError` types:
  - `BotAlreadyStartedError`: thrown when a `startBot()`, `connect()`, or `startBotAndConnect()` are called after having already started/connected.
  - `InvalidTransportParamsError`: thrown on `connect()` when the provided `TransportConnectionParams` are invalid.
- Added `unregisterFunctionCallHandler()` and `unregisterAllFunctionCallHandlers()` for, well, unregistering registered function call handlers :).

### Fixed

- Fixed issue where devices would not initialize automatically when using `startBotAndConnect()`

## [1.2.0]

- Improved flexibility and clarity around `connect()`:
  - Renamed `ConnectionEndpoint` to `APIRequest` for clarity.
  - Deprecated use of `connect()` with a `ConnectionEndpoint` params type in favor of separating out the authorization step from the connection step. Uses of `connect()` with a `ConnectionEndpoint` should be updated to call `startBotAndConnect()` instead. See below. `connect()` now performs only the portion of the logic for connecting the transport. If called with a `ConnectionEndpoint`, it will call `startBotAndConnect()` under the hood.
  - Introduced `startBot()` for performing just the endpoint POST for kicking off a bot process and optionally returning connection parameters required by the transport.
  - Introduced `startBotAndConnect()` which takes an `APIRequest` and calls both `startBot()` and `connect()`, passing any data returned from the `startBot()` endpoint to `connect()` as transport parameters.

## [1.1.0]

- Added support for handling errors with the local cam/mic/speaker by introducing a new PipecatClient callback, `onDeviceError`, and RTVI event, `deviceError`.

## [1.0.1]

- Added `TransportStateEnum` that provides the same values as the `TransportState` type, but as a runtime enum that can be used with Object.values() and other runtime operations.

## [1.0.0]

- RTVI 1.0 Protocol Updates:
  - client-ready/bot-ready messages now both include a version and about section
  - action-related messages have been removed (deprecated) in lieu of client-server messages and some built-in types
  - service configuration message have been removed (security concerns. should be replaced with custom client-server messages)
  - new client-message and server-response messages for custom messaging
  - new append-to-context message
  - All RTVI base types have moved to the new `rtvi` folder
- RTVIClient is now PipecatClient w/ changes to support the above RTVI Protocol updates
  - The constructor no longer takes `params` with pipeline configuration information or endpoint configuration
  - `connect()` now takes a set of parameters defined and needed by the transport in use. Or, alternatively, it takes an endpoint configuration to obtain the transport params.
  - REMOVED:
    - All actions-related methods and types: `action()`, `describeActions()`, `onActionsAvailable`, etc.
    - All configuration-related methods and types: `getConfig()`, `updateConfig()`, `describeConfig()`, `onConfig`, `onConfigDescribe`, etc.
    - All helper-related methods, types and files: `RTVIClientHelper`, `registerHelper`, `LLMHelper`, etc.
    - `transportExpiry()`
  - NEW:
    - built-in function call handling: `registerFunctionCallHandler()`
    - built-in ability to append to llm context: `appendToContext()`
    - ability to send a message and wait for a response: `sendClientRequest()`
    - added rtvi version and an about section to `client-ready` with information about the client platform, browser, etc.
    - `UnsupportedFeatureError`: A new error transports can throw for features they have not implemented or cannot support.
  - CHANGED:
    - sending a client message (send and forget style): `sendMessage()` -> `sendClientMessage()`
  - Added warning log on `bot-ready` if the server version < 1.0.0, indicating that rtvi communication problems are likely

## [0.4.1] - 2025-06-11

- Fixed state intialization for `useRTVIClientCamControl()` and `useRTVIClientMicControl()`

## [0.4.0] - 2025-06-03

- Updated transport wrapper to disallow calling `initDevices()` directly
- `useRTVIClientMediaDevices()` now automatically initializes its device state
- Added new hooks `useRTVIClientMicControl()` and `useRTVIClientCamControl()`
- Added new headless components `RTVIClientMicToggle` and `RTVIClientCamToggle`
- Added new props to `VoiceVisualizer` component: `barCount`, `barLineCap` and `barOrigin`
- Updated dependencies per `npm audit`

## [0.3.5] - 2025-03-20

- Added a getter to the client for getting the underlying transport. The transport that is returned is safe-guarded so that calls like `connect`/`disconnect` which should be called by the client are rejected.

- Added missing support for handling fatal transport errors. Transports should call the onError callback with a data field `fatal: true` to trigger an client disconnect.

- Improved action types for cleaner handling

## [0.3.4] - 2025-03-13

### Changes

- Changed transport initialization to only occur in the RTVIClient constructor and not in its `disconnect`. This allows Transports to better reason about and be in control of what happens in both the initialize and disconnect methods.

## [0.3.3] - 2025-02-28

### Added

- Added an `onBotLlmSearchResponse` callback and `BotLlmSearchResponse` event to correspond with `RTVIBotLLMSearchResponseMessage`.

- Added an `onServerMessage` callback and `ServerMessage` event to correspond with `RTVIServerMessage`.

## [0.3.2] - 2024-12-16

### Added

- Screen media sharing methods implemented:
  - Added `startScreenShare` and `stopScreenShare` methods to `RTVIClient` and `Transport`.
  - Added `isSharingScreen` getter to `RTVIClient` and `Transport`.

### Changes

- `baseUrl` and `endpoints` are now optional parameters in the `RTVIClient` constructor (`RTVIClientParams`), allowing developers to connect directly to a transport without requiring a handshake auth bundle.
  - Note: Most transport services require an API key for secure operation, and setting these keys dangerously on the client is not recommended for production. This change intends to simplify testing and local developement where running a server-side connect method can be cumbersome.

## [0.3.1] - 2024-12-10

### Fixed

- Incorrect package.lock version resulted in types being omitted from the previous build. This has been fixed (0.3.0 has been unpublished).

## [0.3.0] - 2024-12-10

### Changed

- The RTVI client web libraries are now part of Pipecat. Repo and directory names have changed from RTVI to Pipecat.
- Package names have also been updated:
  - `realtime-ai` is now `@pipecat-ai/client-js`
  - `realtime-ai-react` is now `@pipecat-ai/client-react`

Please update your imports to the new package names.

## [0.2.3] - 2024-12-09

### Fixed

- Added initial callback for `onSpeakerUpdated` event
- Fixed event name typo - `TrackedStopped` should be `TrackStopped`

## [0.2.2] - 2024-11-12

### Added

- `disconnectBot()` method added to `RTVIClient` that disconnects the bot from the session, but keeps the session alive for the connected user.
- `logger` singleton added and used within all `RTVIClient` files. This aims to provide more granular control over console output - with verbose logging enabled, RTVI can be a little noisy.
- `setLogLevel` method added to `RTVIClient` to allow developers to set the log level.
- `disconnectBot()` method added to `RTVIMessage` to allow developers to tell the bot to leave a session.

## [0.2.1] - 2024-10-28

### Removed

- `realtime-ai-daily` has been moved to [@daily-co/realtime-ai-daily](https://github.com/daily-co/realtime-ai-daily) to align to being a provider agnostic codebase. The last release for the Daily transport package is `0.2.0`, which is still available with `npm install realtime-ai-daily` (https://www.npmjs.com/package/realtime-ai-daily). Please update your project imports to the new package install.

### Changed

- `onBotText` callback renamed to `onBotLlmText` for consistency. `onBotText` has been marked as deprecated.
- `onUserText` callback and events removed as unused.
- `onBotLlmText` callback correctly accepts a `text:BotLLMTextData` typed parameter.
- `onBotTranscript` callback correctly accepts a `text:BotLLMTextData` typed parameter (previously `TranscriptData`)
- `botLlmStarted`, `botLlmStopped`, `botTtsStarted`, `botTtsStopped`, `onBotStartedSpeaking` and `onBotStoppedSpeaking` pass no parameters. Previously, these callbacks were given a participant object which was unused.
- `TTSTextData` type renamed to `BotTTSTextData` for consistency.

### Fixed

- `endpoints` is redefined as a partial, meaning you no longer receive a linting error when you only want to override a single endpoint.

## [0.2.0] - 2024-09-13

RTVI 0.2.0 removes client-side configuration, ensuring that state management is handled exclusively by the bot or the developer’s application logic. Clients no longer maintain an internal config array that can be modified outside of a ready state. Developers who require stateful configuration before a session starts should implement it independently.

This change reinforces a key design principle of the RTVI standard: the bot should always be the single source of truth for configuration, and RTVI clients should remain stateless.

Additionally, this release expands action capabilities, enabling disconnected action dispatch, and renames key classes and types from` VoiceClientX` to `RTVIClientX`. Where possible, we have left deprecated aliases to maintain backward compatibility.

### Added

- `params` client constructor option, a partial object that will be sent as JSON stringified body params at `connect()` to your hosted endpoint. If you want to declare initial configuration in your client, or specify start services on the client, you can declare them here.
  - baseUrl: string;
  - headers?: Headers;
  - endpoints?: connect | action;
  - requestData?: object;
  - config?: RTVIClientConfigOption[];
  - Any additional request params for all fetch requests, e.g. `[key: string]: unknown;`
- `endpoints` (as part of `params`) declares two default endpoints that are appended to your `baseUrl`. `connect/` (start a realtime bot session) and `/action` (for disconnect actions).
- `onConfig` and `RTVIEvent.Config` callback & event added, triggered by `getConfig` voice message.
- `@transportReady` decorator added to methods that should only be called at runtime. Note: decorator support required several Parcel configuration changes and additional dev dependencies.
- `@getIfTransportInState` getter decorator added to getter methods that should only be called in a specified transport state.
- `rtvi_client_version` is now sent as a body parameter to the `connect` fetch request, enabling bot <> client compatibility checks.
- `action()` will now function when in a disconnected state. When not connected, this method expects a HTTP streamed response from the `action` endpoint declared in your params.
- New callbacks and events:
  - `onBotTtsText` Bot TTS text output
  - `onBotTtsStarted` Bot TTS response starts
  - `onBotTtsStopped` Bot TTS response stops
  - `onBotText` Streaming chunk/word, directly after LLM
  - `onBotLlmStarted` Bot LLM response starts
  - `onBotLlmStopped` Bot LLM response stops
  - `onUserText` Aggregated user text which is sent to LLM
  - `onStorageItemStored` Item was stored to storage

### Changed

- `start()` has been renamed to `connect()`.
- Client no longer expects a `services` map as a constructor param (note: remains in place but flagged as deprecated.) If you want to pass a services map to your endpoint, please use `params`.
- `customHeaders` has been renamed to `headers`.
- Config getter and setter methods (`getConfig` and `updateConfig`) are only supported at runtime.
- `updateConfig` promise is typed to `Promise<VoiceMessage>` (previously `unknown` to support offline updates.)
- `getConfig` promise is typed to `Promise<VoiceClientOptions[]>` (previously `unknown` to support offline updates.)
- `services` getter and setter methods have been deprecated.
- `getServiceOptionsFromConfig`, `getServiceOptionValueFromConfig`, `setConfigOptions` and `setServiceOptionInConfig` are now async to support `getConfig` at runtime and accept an optional `config` param for working with local config arrays.
- `registerHelper` no longer checks for a registered service and instead relies on string matching.
- LLM Helper `getContext()` now accepts optional `config` param for working with local configs.
- `customAuthHandler` updated to receive `startParams` as second dependency.
- jest tests updated to reflect changes.
- `VoiceClientOptions` is now `RTVIClientOptions`.
- `VoiceClientConfigOption` is now `RTVIClientConfigOption`.
- `VoiceEvent` is now `RTVIEvent`.

### Fixed

- `RTVIMessageType.CONFIG` message now correctly calls `onConfig` and `RTIEvents.Config`.

### Deprecated

- `getBotConfig` has been renamed to `getConfig` to match the bot action name / for consistency.
- voiceClient.config getter is deprecated.
- `config` and `services` constructor params should now be set inside of `params` and are optional.
- `customBodyParams` and `customHeaders` have been marked as deprecated. Use `params` instead.

### Removed

- `RTVIClient.partialToConfig` removed (unused)
- `nanoid` dependency removed.

## [0.1.10] - 2024-09-06

- LLMContextMessage content not types to `unknown` to support broader LLM use-cases.

## [0.1.9] - 2024-09-04

### Changed

- `voiceClient.action()` now returns a new type `VoiceMessageActionResponse` that aligns to RTVI's action response shape. Dispatching an action is the same as dispatching a `VoiceMessage` except the messageDispatcher will type the response accordingly. `action-response` will resolve or reject as a `VoiceMessageActionResponse`, whereas any other message type is typed as a `VoiceMessage`. This change makes it less verbose to handle action responses, where the `data` blob will always contain a `result` property.
- LLM Helper `getContext` returns a valid promise return type (`Promise<LLMContext>`).
- LLMHelper `getContext` resolves with the action result (not the data object).
- LLMHelper `setContext` returns a valid promise return type (`Promise<boolean>`).
- LLMHelper `setContext` resolves with the action result boolean (not the data object).
- LLMHelper `appendToMessages` returns a valid promise return type (`Promise<boolean>`).
- LLMHelper `appendToMessages` resolves with the action result boolean (not the data object).

### Fixed

- `customAuthHandler` is now provided with the timeout object, allowing developers to manually clear it (if set) in response to their custom auth logic.
- `getServiceOptionsFromConfig` returns `unknown | undefined` when a service option is not found in the config definition.
- `getServiceOptionsValueFromConfig` returns `unknown | undefined` when a service option or value is not found in the config definition.
- `getServiceOptionValueFromConfig` returns a deep clone of the value, to avoid nested references.
- `VoiceMessageType.CONFIG_AVAILABLE` resolves the dispatched action, allowing `describeConfig()` to be awaited.
- `VoiceMessageType.ACTIONS_AVAILABLE` resolves the dispatched action, allowing `describeActions()` to be awaited.

### Added

- Action dispatch tests

## [0.1.8] - 2024-09-02

### Fixed

- `getServiceOptionsFromConfig` and `getServiceOptionValueFromConfig` return a deep clone of property to avoid references in returned values.
- LLM Helper `getContext` now returns a new instance of context when not in ready state.

### Changed

- `updateConfig` now calls the `onConfigUpdated` callback (and event) when not in ready state.

## [0.1.7] - 2024-08-28

### Fixed

- All config mutation methods (getServiceOptionsFromConfig, getServiceOptionValueFromConfig, setServiceOptionInConfig) now work when not in a ready state.

### Added

- New config method: `getServiceOptionValueFromConfig`. Returns value of config service option with passed service key and option name.
- setServiceOptionInConfig now accepts either one or many ConfigOption arguments (and will set or update all)
- setServiceOptionInConfig now accepts an optional 'config' param, which it will use over the default VoiceClient config. Useful if you want to mutate an existing config option across multiple services before calling `updateConfig`.
- New config method `setConfigOptions` updates multiple service options by running each item through `setServiceOptionInConfig`.

### Fixed

- "@daily-co/daily-js" should not be included in the `rtvi-client-js` package.json. This dependency is only necessary for `rtvi-client-js-daily`.
- Jest unit tests added for config manipulation within `rtvi-client-js` (`yarn run test`)

## [0.1.6] - 2024-08-26

### Fixed

- `getServiceOptionsFromConfig` should return a new object, not an instance of the config. This prevents methods like `setContext` from mutating local config unintentionally.

## [0.1.5] - 2024-08-19

### Added

- Client now sends a `client-ready` message once it receives a track start event from the transport. This avoids scenarios where the bot starts speaking too soon, before the client has had a change to subscribe to the audio track.

## [0.1.4] - 2024-08-19

### Added

- VoiceClientVideo component added to `rtvi-client-react` for rendering local or remote video tracks
- partialToConfig voice client method that returns a new VoiceClientConfigOption[] from provided partial. Does not update config.

### Fixed

- Fixes an issue when re-creating a DailyVoiceClient. Doing so will no longer result in throwing an error. Note: Simultaneous DailyVoiceClient instances is not supported. Creating a new DailyVoiceClient will invalidate any pre-existing ones.

## [0.1.3] - 2024-08-17

### Added

- `setServiceOptionsInConfig` Returns mutated / merged config for specified key and service config option
- Voice client constructor `customBodyParams:object`. Add custom request parameters to send with the POST request to baseUrl
- Set voice client services object (when client has not yet connected)

### Fixed

- Pass timeout to customAuthHandler

## [0.1.2] - 2024-08-16

- API refactor to align to RTVI 0.1
