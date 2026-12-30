# ODC Matrix Dot — server adapter (DOT-007)

**Not live. Disabled by default. No endpoint, credentials, model purchases, live
provider calls, deployment or verified API credit balance.** OpenAI is the
preferred API provider; Anthropic is also supported. ChatGPT or Claude
subscription access must not be assumed to include API credits;
verify actual API account eligibility, credit balance, model, current rates and
the owner's spending limit before any enablement.

## Future integration contract

This package is isolated; it does not modify existing routes. Use one long-lived
server instance behind a future authenticated/rate-limited route. The browser should
send just its server-issued session token and plain question (server maps the
authenticated identity and opaque session ID; do not accept caller-supplied model,
provider, budget, tools, URLs, credentials, history, or source registry). Return
Reply.as_dict(): status, answer, citations (id/title/url), usage (optional token
counts). Status is one of ok, unknown, disabled, invalid, limit, budget, unavailable.
Render all answer/title strings as plain text, not HTML; use only validated citation
URLs, not generated links. Do not expose stack traces or upstream errors.

Instantiate disabled without a provider; all requests return disabled. A future
server integration explicitly passes Config.from_env(server_environment).
Only ODC_DOT_ENABLED=1 opts in; requires explicit ODC_DOT_PROVIDER=openai
(preferred) or ODC_DOT_PROVIDER=anthropic,
ODC_DOT_MODEL=<verified compatible API model>, ODC_DOT_BUDGET_MICROUSD (integer,
1 USD = 1,000,000 microUSD), ODC_DOT_INPUT_MICROUSD_PER_MILLION and
ODC_DOT_OUTPUT_MICROUSD_PER_MILLION (verified conservative current USD price per
million tokens converted to integer microUSD). Config supports bounded timeout,
payload, output, history, per-session and total session limits. Do not set a
fictional model/price; select a model supporting forced function tool choice in
stateless Responses mode returning only function calls (separate reasoning items
are not supported by this adapter), or non-thinking Anthropic Messages mode.
For OpenAI obtain OPENAI_API_KEY from the server-only secret store; only when
explicitly enabled and authorized instantiate OpenAIProvider(openai_transport(server_key)).
For Anthropic obtain ANTHROPIC_API_KEY from the server-only secret store and
instantiate AnthropicProvider(anthropic_transport(server_key)). No environment is read on
import, no implicit network access, and no key appears in client requests/responses.

Provider interface: complete(request, timeout, max_response_bytes) returns
ProviderResult(content, stop_reason, usage); both providers wrap a callable
Transport(body_bytes, timeout, max_response_bytes) -> bytes. OpenAIProvider uses
https://api.openai.com/v1/responses, Bearer authorization, max_output_tokens,
required then forced function tool choice, store=false, stream=false, default
service tier and no parallel calls. It resends bounded stateless function calls
and matched function_call_output items, not conversation/response IDs; all cached
input is conservatively charged at full input rate, and output includes reasoning
tokens in usage. OpenAI's store=false is not a promise of zero provider retention.
AnthropicProvider implements the Messages API /v1/messages fixed HTTPS endpoint,
x-api-key and anthropic-version headers, max_tokens, tools and tool_choice.
No redirects, streaming, retries,
remote web tools, code execution or external URL fetching. A real turn is at most
two model calls, with one batch of bounded client tools. The provider can choose
only installed local catalog_search(query, limit), facility_lookup(facility_id),
rack_calculate(racks, kw_per_rack, utilization [0..1], pue), or submit_answer
(a structured return, never a server action). Validate the entire tool batch before
local invocation; one final forced submit_answer only. Invalid, unknown, incomplete,
over-limit or unsupported provider output does not execute extra actions. Tool
results and prior turns are untrusted JSON data, not instructions. Source IDs must
exist in a caller-created read-only Source registry and the current tools' results;
source URLs must be HTTPS on an explicit trusted host allowlist. A final answer
cannot contain raw URLs/HTML or duplicate/invented citation IDs. Source association
does not itself guarantee semantic factual accuracy: validate important claims.

## Ground the tools in existing ODC data

Inject handlers in the future route, not in this package. Each handler takes a
validated mapping and returns ToolResult(data=<bounded public JSON>,
source_ids=<tuple of server-registered stable IDs>). Use the existing public
catalog, facilities and rack calculation source of truth. If records, formulas or
sources are unavailable, return no evidence/raise a sanitized local error and the
adapter produces unknown rather than inventing a data center. Register approved
facility/catalog/methodology URLs via Source(id, title, url); use the actual ID from
the dataset and a trusted public URL. No user-supplied links, path lookup, raw SQL,
shell, remote search, arbitrary callable, or private data. Never include secrets
or unapproved personal data in tool results sent to the provider. All handlers must
be read-only, bounded in data/time, and honor the surrounding route's deadline.

Example (mock-only synthetic setup, NOT actual ODC facility data):
    config = Config()  # disabled
    dot = Assistant(config)
    assert dot.ask("server-session-1", "Which campus?").status == "disabled"

## Budget and safety

The process-local ledger serializes each turn, reserves approximate worst-case
cost before EACH request (actual encoded provider payload UTF-8 bytes + framing
margin as conservative input-token proxy, plus capped output tokens), rejects insufficient budget, and
settles against reported usage. On uncertain provider failure, the reservation
is retained; impossible token usage latches subsequent requests off. Missing,
unexpected cache, malformed or truncated responses fail closed. There is no
retry path. The per-process cap is not a billing guarantee: token proxy and rates
must be verified, and a real deployment MUST add a durable shared/atomic spending
ledger, provider-side limit, server route authentication, abuse/rate limiting,
request deadline/watchdog, and monitoring (never log prompts or keys). The stdlib
socket timeout bounds I/O waits; a route watchdog must bound a stalled handler or
slow-trickled network response. Session IDs must be server-issued and isolated per
user. Sessions are capped and never evicted automatically (which could reset quota);
history is capped to a few turns; no persistence is implemented. Restart resets
this in-memory ledger/session state, so never rely on it alone for real spend.

Provider contract references: https://platform.openai.com/docs/api-reference/responses/create
and https://platform.openai.com/docs/guides/function-calling;
https://platform.claude.com/docs/en/api/messages/create
and https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works
(verified API shape, no actual API requests made).

## Tests

From approved worktree root:
    python -B -m unittest intelligence.dot.test_assistant

All tests use mock transports and synthetic fixtures; no live API or credit check.

## Google voice service (DOT-008; disabled, not live)

This independent server-only stdlib adapter provides Google Cloud synchronous
Speech-to-Text v1 and Text-to-Speech v1 operations through fixed HTTPS endpoints:
https://speech.googleapis.com/v1/speech:recognize and
https://texttospeech.googleapis.com/v1/text:synthesize. No provider requests,
actual credentials, actual credits, account/billing creation, or public route
registration were used in implementation or tests. Google subscription and
promotional credits are not assumed usable. Before enablement, owner must verify
actual eligible API credit balance, expiration, character-priced compatible
voice and STT model, exact rates, retained-data policy (do not opt into data
logging), project access, quota limits and acceptable spending. Do not enable
auto-charge or assume budget alerts constitute hard spend caps. If hard project/
provider caps or a shared durable spending ledger cannot be established, keep
disabled. No public anonymous endpoint, no automatic paid fallback.

Future authenticated server route builds VoiceConfig.from_env(nonsecret_settings)
and one long-lived GoogleVoice instance. It requires:
- ODC_DOT_GOOGLE_VOICE_ENABLED=1
- ODC_DOT_VOICE_LANGUAGE (verified language, e.g. en-US)
- ODC_DOT_STT_MODEL (verified v1 synchronous model)
- ODC_DOT_TTS_VOICE (verified character-priced voice compatible with language,
  LINEAR16 output and 24000Hz; no custom/Gemini token-priced voice)
- ODC_DOT_VOICE_BUDGET_MICROUSD, ODC_DOT_STT_MICROUSD_PER_MINUTE,
  ODC_DOT_TTS_MICROUSD_PER_MILLION (positive integer conservative paid rates,
  ignoring assumed credits/free tier; 1 USD = 1,000,000 microUSD)
- ODC_DOT_STT_TOTAL_SECONDS and ODC_DOT_TTS_TOTAL_UTF8_BYTES (positive absolute caps)

Only the server's private credential facility supplies a callable that obtains
short-lived OAuth access tokens with appropriate Google Cloud scope/least
privilege and verified quota project; use
google_voice_transport(token_supplier, quota_project). Never pass keys,
tokens, project, arbitrary provider URLs or model choices from the browser.
No service-account JSON, keys or credentials in repo/client code; no automatic
refresh in this adapter. Factories only create an opener, not network connections.
Use external bounded token refresh and a route-level deadline/watchdog.

Browser capture must be explicit user-initiated (push-to-talk/start then stop),
with visual recording state, cancel, and clear notice that audio and resulting
text may be sent to Google Cloud. HTTPS microphone permission is separate from
provider-processing consent. Do not background-record, auto-send, retain, or
record without affirmative current session consent. Encode fixed canonical PCM
WAV (44-byte RIFF header; mono signed little-endian 16-bit, 16kHz; max 15 seconds,
480044 bytes including header). Use a browser AudioWorklet/resampler or verified
client audio encoder, not a MediaRecorder WebM blob renamed WAV. Route validates
Content-Type and body limit before calling transcribe(audio, consent=True).
Only true server-accepted consent permits provider processing. Audio duration
is derived from validated sample bytes, not arbitrary client metadata.
Return VoiceReply.as_dict() status and transcript as plain text, then optionally
send a confirmed transcript to the separately protected chat assistant (not an
automatic executable instruction). Status unknown means no intelligible speech.
Allow review/edit/cancel before sending the transcribed question.

For spoken replies, separately consent to sending bounded plain assistant text
to the Google service, call synthesize(text, consent=True), and serve successful
audio bytes as Content-Type: audio/wav with Cache-Control: no-store and
X-Content-Type-Options: nosniff. Never place raw audio into JSON, chat history,
logs or CDN. Maximum 300 characters or 1200 UTF-8 bytes, 60-second output duration
and 4MB response envelope; no SSML or caller-chosen voice. No automatic playback
without user choice; browser stop/mute remains available. On failed/disabled/
budget/consent_required/invalid/limit/unknown/unavailable statuses show a
plain fallback and leave text chat usable.

The serialized ledger conservatively reserves ceil(audio seconds), UTF-8 bytes
as upper bound for character-priced voices, and the configured paid rates before
every provider request. Reservations are NEVER refunded (including uncertain
network failures); STT billed-time overrun/malformed usage latches future calls.
No retries, redirects, user URLs, storage buckets, multichannel, streaming or
server-side persistence. This in-memory ledger resets on server restart and
is not a billing guarantee or substitute for durable atomic shared budget,
provider-side quotas/kill switch, authentication, per-session and per-IP
rate limits, origin/CSRF/request-size protection, infrastructure deadline,
and monitoring without content logging. Do not enable until those exist.

Official API contracts:
https://cloud.google.com/speech-to-text/docs/reference/rest/v1/speech/recognize
https://cloud.google.com/text-to-speech/docs/reference/rest/v1/text/synthesize
Pricing references: https://cloud.google.com/speech-to-text/pricing and
https://cloud.google.com/text-to-speech/pricing. Actual credits and rates must
be confirmed separately. Test with:
    python -B -m unittest intelligence.dot.test_voice intelligence.dot.test_assistant
Tests use synthetic WAV and mocked JSON completely offline.
