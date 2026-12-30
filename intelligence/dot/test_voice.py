"""Mock-only voice adapter tests; no credentials or network."""
import base64
import io
import json
import unittest
import wave
from dataclasses import replace
from unittest.mock import patch

from .assistant import InvalidRequest, ProviderError
from .voice import GoogleVoice, VoiceConfig, google_voice_transport


def wav(rate=16000, seconds=1, channels=1, width=2):
    output = io.BytesIO()
    with wave.open(output, "wb") as writer:
        writer.setnchannels(channels)
        writer.setsampwidth(width)
        writer.setframerate(rate)
        writer.writeframes(b"\x00" * int(rate*seconds*channels*width))
    return output.getvalue()


def stt(text="Check racks", billed="1s"):
    return json.dumps({"results": [{"alternatives": [{"transcript": text}]}],
                       "totalBilledTime": billed}).encode()


def tts(audio=None):
    return json.dumps({"audioContent": base64.b64encode(wav(24000) if audio is None else audio).decode()}).encode()


class MockTransport:
    def __init__(self, *responses):
        self.responses = list(responses)
        self.calls = []

    def __call__(self, operation, body, timeout, cap):
        self.calls.append((operation, json.loads(body), timeout, cap))
        if not self.responses:
            raise AssertionError("unexpected mock request")
        response = self.responses.pop(0)
        if isinstance(response, Exception):
            raise response
        return response


class VoiceTests(unittest.TestCase):
    def setUp(self):
        self.config = VoiceConfig(enabled=True, language="en-US", stt_model="mock",
            tts_voice="en-US-Mock", budget_microusd=20000,
            stt_microusd_per_minute=60000, tts_microusd_per_million=2_000_000,
            total_stt_seconds=30, total_tts_bytes=300)

    def make(self, transport, **changes):
        return GoogleVoice(replace(self.config, **changes), transport)

    def test_disabled_no_calls(self):
        transport = MockTransport()
        voice = GoogleVoice(VoiceConfig(), transport)
        self.assertEqual(voice.transcribe(wav(), consent=True).status, "disabled")
        self.assertEqual(voice.synthesize("hello", consent=True).status, "disabled")
        self.assertEqual(transport.calls, [])

    def test_requires_explicit_consent(self):
        transport = MockTransport()
        voice = self.make(transport)
        self.assertEqual(voice.transcribe(wav()).status, "consent_required")
        self.assertEqual(voice.synthesize("hello", consent=1).status, "consent_required")
        self.assertEqual(transport.calls, [])

    def test_env_explicit_nonsecret(self):
        self.assertFalse(VoiceConfig.from_env({}).enabled)
        with self.assertRaises(InvalidRequest):
            VoiceConfig.from_env({"ODC_DOT_GOOGLE_VOICE_ENABLED": "1"})
        config = VoiceConfig.from_env({
            "ODC_DOT_GOOGLE_VOICE_ENABLED": "1", "ODC_DOT_VOICE_LANGUAGE": "en-US",
            "ODC_DOT_STT_MODEL": "mock", "ODC_DOT_TTS_VOICE": "en-US-Mock",
            "ODC_DOT_VOICE_BUDGET_MICROUSD": "10000", "ODC_DOT_STT_MICROUSD_PER_MINUTE": "60000",
            "ODC_DOT_TTS_MICROUSD_PER_MILLION": "2000000", "ODC_DOT_STT_TOTAL_SECONDS": "30",
            "ODC_DOT_TTS_TOTAL_UTF8_BYTES": "300"})
        self.assertTrue(config.enabled)
        with self.assertRaises(InvalidRequest):
            replace(config, budget_microusd=0)
        with self.assertRaises(InvalidRequest):
            replace(config, tts_voice="fr-FR-Mock")

    def test_transcription_happy_and_exact_pcm(self):
        transport = MockTransport(stt())
        voice = self.make(transport)
        result = voice.transcribe(wav(), consent=True)
        self.assertEqual(result.as_dict(), {"status": "ok", "transcript": "Check racks"})
        op, body, timeout, cap = transport.calls[0]
        self.assertEqual(op, "stt")
        self.assertEqual(body["config"]["encoding"], "LINEAR16")
        self.assertEqual(body["config"]["sampleRateHertz"], 16000)
        self.assertEqual(body["config"]["audioChannelCount"], 1)
        self.assertEqual(base64.b64decode(body["audio"]["content"]), wav()[44:])
        self.assertNotIn("uri", body["audio"])
        self.assertEqual(timeout, self.config.timeout_seconds)
        self.assertEqual(cap, self.config.max_response_bytes)
        self.assertEqual(voice.reserved_usage["microusd"], 1000)

    def test_synthesis_happy_plain_text_and_utf8_budget(self):
        transport = MockTransport(tts())
        voice = self.make(transport)
        result = voice.synthesize("café", consent=True)
        self.assertEqual(result.status, "ok")
        self.assertEqual(result.audio, wav(24000))
        self.assertEqual(result.content_type, "audio/wav")
        self.assertNotIn("audio", result.as_dict())
        op, body, _, _ = transport.calls[0]
        self.assertEqual(op, "tts")
        self.assertEqual(body["input"], {"text": "café"})
        self.assertEqual(body["voice"], {"languageCode": "en-US", "name": "en-US-Mock"})
        self.assertEqual(body["audioConfig"], {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000})
        self.assertEqual(voice.reserved_usage["tts_utf8_bytes"], 5)
        self.assertEqual(voice.reserved_usage["microusd"], 10)

    def test_unknown_no_speech(self):
        transport = MockTransport(b'{}')
        self.assertEqual(self.make(transport).transcribe(wav(), consent=True).status, "unknown")
        self.assertEqual(len(transport.calls), 1)

    def test_invalid_audio_no_calls(self):
        transport = MockTransport()
        voice = self.make(transport)
        for raw in (b"fake", wav(rate=8000), wav(channels=2), wav(width=1),
                    wav()[:-1], "https://evil.example/audio", wav()+b"x"):
            with self.subTest(raw=type(raw)):
                self.assertEqual(voice.transcribe(raw, consent=True).status, "invalid")
        self.assertEqual(voice.transcribe(wav(seconds=16), consent=True).status, "limit")
        self.assertEqual(transport.calls, [])

    def test_invalid_or_oversize_text_no_calls(self):
        transport = MockTransport()
        voice = self.make(transport)
        for text in ("", " ", b"not text", "bad\x00", "\ud800"):
            self.assertEqual(voice.synthesize(text, consent=True).status, "invalid")
        self.assertEqual(voice.synthesize("x"*301, consent=True).status, "limit")
        self.assertEqual(transport.calls, [])

    def test_both_limits_and_shared_spending(self):
        transport = MockTransport(stt(), tts())
        voice = self.make(transport, budget_microusd=1010, total_stt_seconds=1, total_tts_bytes=5)
        self.assertEqual(voice.transcribe(wav(), consent=True).status, "ok")
        self.assertEqual(voice.transcribe(wav(), consent=True).status, "budget")
        self.assertEqual(voice.synthesize("hello", consent=True).status, "ok")
        self.assertEqual(voice.synthesize("a", consent=True).status, "budget")
        self.assertEqual(voice.reserved_usage, {"microusd":1010,"stt_seconds":1,"tts_utf8_bytes":5})
        self.assertEqual(len(transport.calls), 2)

    def test_budget_rounds_audio_duration_up(self):
        transport = MockTransport(stt(billed="2s"))
        voice = self.make(transport, budget_microusd=1999)
        self.assertEqual(voice.transcribe(wav(seconds=1.125), consent=True).status, "budget")
        self.assertEqual(transport.calls, [])

    def test_failure_retains_reservation_without_retry(self):
        transport = MockTransport(TimeoutError("private arbitrary details"))
        voice = self.make(transport)
        self.assertEqual(voice.transcribe(wav(), consent=True).as_dict(), {"status":"unavailable","transcript":""})
        self.assertEqual(voice.reserved_usage["microusd"], 1000)
        self.assertEqual(len(transport.calls), 1)

    def test_billed_time_overrun_latches(self):
        transport = MockTransport(stt(billed="1.01s"))
        voice = self.make(transport)
        self.assertEqual(voice.transcribe(wav(), consent=True).status, "unavailable")
        self.assertEqual(voice.synthesize("hello", consent=True).status, "budget")
        self.assertEqual(len(transport.calls), 1)

    def test_malformed_stt(self):
        for raw in (b"bad json", b'{"error":{}}', b'{"results":{}}',
                    b'{"results":[{"alternatives":[{"transcript":23}]}]}',
                    b'{"results":[],"results":[]}', stt("x"*1001), stt(billed="bad"),
                    b"x"*501):
            cap = 500 if raw.startswith(b"x") else 4_000_000
            # configuration minimum 512; use a larger oversized mock.
            if cap == 500:
                raw, cap = b"x"*513, 512
            transport = MockTransport(raw)
            self.assertEqual(self.make(transport, max_response_bytes=cap)
                             .transcribe(wav(), consent=True).status, "unavailable")

    def test_malformed_tts(self):
        for raw in (b'{"audioContent":"%%"}', b'{"audioContent":5}', tts(b"fake"),
                    tts(wav(16000)), tts(wav(24000, channels=2)), tts(wav(24000)[:-1])):
            self.assertEqual(self.make(MockTransport(raw)).synthesize("hello", consent=True).status,
                             "unavailable")

    def test_synthesis_output_duration_limit(self):
        transport = MockTransport(tts(wav(24000, seconds=2)))
        self.assertEqual(self.make(transport, max_output_seconds=1)
                         .synthesize("hello", consent=True).status, "unavailable")

    @patch("intelligence.dot.voice.build_opener")
    def test_transport_fixed_endpoint_and_lazy_credentials(self, opener):
        tokens = []
        def token():
            tokens.append(True)
            return "synthetic-fake-token"
        response = opener.return_value.open.return_value.__enter__.return_value
        response.read.return_value = b'{}'
        transport = google_voice_transport(token, "fixture-project")
        self.assertEqual(tokens, [])
        with self.assertRaises(ProviderError):
            transport("https://example.com", b"{}", 1, 512)
        self.assertEqual(tokens, [])
        transport("stt", b"{}", 1, 512)
        request = opener.return_value.open.call_args.args[0]
        self.assertEqual(request.full_url, "https://speech.googleapis.com/v1/speech:recognize")
        self.assertEqual(request.get_header("Authorization"), "Bearer synthetic-fake-token")
        transport("tts", b"{}", 1, 512)
        request = opener.return_value.open.call_args.args[0]
        self.assertEqual(request.full_url, "https://texttospeech.googleapis.com/v1/text:synthesize")
        self.assertEqual(len(tokens), 2)


if __name__ == "__main__":
    unittest.main()
