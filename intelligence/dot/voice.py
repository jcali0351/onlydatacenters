"""Disabled-by-default Google Cloud voice adapter. No requests at import."""
from __future__ import annotations

import base64
import io
import json
import math
import re
import struct
import threading
import time
import wave
from dataclasses import dataclass
from typing import Callable, Mapping
from urllib.request import Request, build_opener

from .assistant import InvalidRequest, ProviderError, _NoRedirect, _decode, _json

_STT_URL = "https://speech.googleapis.com/v1/speech:recognize"
_TTS_URL = "https://texttospeech.googleapis.com/v1/text:synthesize"
_ENDPOINTS = {"stt": _STT_URL, "tts": _TTS_URL}
_RATE_IN = 16000
_RATE_OUT = 24000
_LANG = re.compile(r"[a-z]{2,3}(?:-[A-Z]{2})?\Z")
_MODEL = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}\Z")
_VOICE = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}\Z")
_BILLED = re.compile(r"(0|[1-9][0-9]{0,5})(?:\.([0-9]{1,9}))?s\Z")
_TOKEN = re.compile(r"[A-Za-z0-9._~+/-]+={0,2}\Z")
_PROJECT = re.compile(r"[a-z][a-z0-9-]{4,28}[a-z0-9]\Z")


@dataclass(frozen=True)
class VoiceConfig:
    enabled: bool = False
    language: str = ""
    stt_model: str = ""
    tts_voice: str = ""
    budget_microusd: int = 0
    stt_microusd_per_minute: int = 0
    tts_microusd_per_million: int = 0
    total_stt_seconds: int = 0
    total_tts_bytes: int = 0
    max_clip_seconds: int = 15
    max_audio_bytes: int = 480044
    max_text_chars: int = 300
    max_text_bytes: int = 1200
    max_transcript_chars: int = 1000
    max_output_seconds: int = 60
    max_response_bytes: int = 4_000_000
    timeout_seconds: float = 15.0

    def __post_init__(self):
        if type(self.enabled) is not bool:
            raise InvalidRequest("invalid voice enable flag")
        for n, lo, hi in (
            (self.budget_microusd, 0, 100_000_000),
            (self.stt_microusd_per_minute, 0, 1_000_000_000),
            (self.tts_microusd_per_million, 0, 1_000_000_000),
            (self.total_stt_seconds, 0, 360_000),
            (self.total_tts_bytes, 0, 10_000_000),
            (self.max_clip_seconds, 1, 30), (self.max_audio_bytes, 46, 960044),
            (self.max_text_chars, 1, 1000), (self.max_text_bytes, 1, 4000),
            (self.max_transcript_chars, 1, 4000), (self.max_output_seconds, 1, 60),
            (self.max_response_bytes, 512, 4_000_000)):
            if type(n) is not int or not lo <= n <= hi:
                raise InvalidRequest("voice integer setting outside limits")
        if type(self.timeout_seconds) not in (int, float) or not 0.1 <= self.timeout_seconds <= 30:
            raise InvalidRequest("voice timeout outside limits")
        if self.enabled:
            if not (isinstance(self.language, str) and _LANG.fullmatch(self.language)
                    and isinstance(self.stt_model, str) and _MODEL.fullmatch(self.stt_model)
                    and isinstance(self.tts_voice, str) and _VOICE.fullmatch(self.tts_voice)
                    and self.tts_voice.startswith(self.language + "-")):
                raise InvalidRequest("explicit compatible language, speech model and voice required")
            if min(self.budget_microusd, self.stt_microusd_per_minute,
                   self.tts_microusd_per_million, self.total_stt_seconds,
                   self.total_tts_bytes) <= 0:
                raise InvalidRequest("explicit voice prices, budget and usage caps required")

    @classmethod
    def from_env(cls, env: Mapping[str, str]):
        """Only read non-secret settings supplied by the future server."""
        if env.get("ODC_DOT_GOOGLE_VOICE_ENABLED") != "1":
            return cls()
        def integer(key):
            try:
                return int(env[key])
            except (KeyError, ValueError, TypeError) as exc:
                raise InvalidRequest("missing or invalid voice limit") from exc
        return cls(enabled=True, language=env.get("ODC_DOT_VOICE_LANGUAGE", ""),
            stt_model=env.get("ODC_DOT_STT_MODEL", ""),
            tts_voice=env.get("ODC_DOT_TTS_VOICE", ""),
            budget_microusd=integer("ODC_DOT_VOICE_BUDGET_MICROUSD"),
            stt_microusd_per_minute=integer("ODC_DOT_STT_MICROUSD_PER_MINUTE"),
            tts_microusd_per_million=integer("ODC_DOT_TTS_MICROUSD_PER_MILLION"),
            total_stt_seconds=integer("ODC_DOT_STT_TOTAL_SECONDS"),
            total_tts_bytes=integer("ODC_DOT_TTS_TOTAL_UTF8_BYTES"))


@dataclass(frozen=True)
class VoiceReply:
    status: str
    transcript: str = ""
    audio: bytes = b""
    content_type: str = ""

    def as_dict(self):
        # Future routes return successful TTS audio as binary, never log/base64 it.
        return {"status": self.status, "transcript": self.transcript}


# Operation is a closed internal discriminator, never a caller URL.
VoiceTransport = Callable[[str, bytes, float, int], bytes]


def google_voice_transport(token_supplier: Callable[[], str], quota_project: str) -> VoiceTransport:
    """Future route injects short-lived OAuth access-token supplier and quota project.
    No credentials read, refreshed or sent until a permitted operation calls send.
    """
    if not callable(token_supplier) or not isinstance(quota_project, str) or not _PROJECT.fullmatch(quota_project):
        raise InvalidRequest("invalid voice credential supplier or project")
    opener = build_opener(_NoRedirect())
    def send(operation, body, timeout, max_response_bytes):
        if operation not in _ENDPOINTS:
            raise ProviderError("unsupported voice operation")
        key = token_supplier()
        if not isinstance(key, str) or len(key) > 8192 or not _TOKEN.fullmatch(key):
            raise ProviderError("invalid server credential")
        request = Request(_ENDPOINTS[operation], data=body, method="POST",
            headers={"Authorization": "Bearer " + key, "x-goog-user-project": quota_project,
                     "Content-Type": "application/json", "Accept": "application/json"})
        try:
            with opener.open(request, timeout=timeout) as response:
                data = response.read(max_response_bytes + 1)
        except Exception as error:
            raise ProviderError("voice provider unavailable") from error
        if len(data) > max_response_bytes:
            raise ProviderError("voice response too large")
        return data
    return send


def _wav_pcm(raw, rate, max_seconds, max_bytes, *, canonical=False):
    """Validate uncompressed mono signed little-endian 16-bit WAV; duration from audio."""
    if type(raw) is not bytes or not 44 < len(raw) <= max_bytes:
        raise ValueError("invalid WAV size")
    if (raw[:4] != b"RIFF" or raw[8:12] != b"WAVE"
            or struct.unpack_from("<I", raw, 4)[0] != len(raw) - 8):
        raise ValueError("invalid RIFF header")
    if canonical:
        # Restrict incoming data to a canonical 44-byte PCM header. No metadata,
        # extra tracks, alternate encodings, compressed content, or URI references.
        if (raw[12:16] != b"fmt " or struct.unpack_from("<IHHIIHH", raw, 16)
                != (16, 1, 1, rate, rate * 2, 2, 16)
                or raw[36:40] != b"data" or struct.unpack_from("<I", raw, 40)[0] != len(raw) - 44):
            raise ValueError("noncanonical WAV")
    with wave.open(io.BytesIO(raw), "rb") as reader:
        frames = reader.getnframes()
        if (reader.getnchannels(), reader.getsampwidth(), reader.getframerate(), reader.getcomptype()) != (1, 2, rate, "NONE"):
            raise ValueError("unsupported audio format")
        if not 1 <= frames <= rate * max_seconds:
            raise ValueError("invalid audio duration")
        data = reader.readframes(frames)
        if len(data) != 2 * frames or (canonical and len(data) != len(raw) - 44):
            raise ValueError("truncated audio")
    return data, (frames + rate - 1) // rate


def _plain_text(text, chars, bytes_limit):
    if not isinstance(text, str) or not text.strip() or len(text) > chars:
        raise ValueError("invalid voice text")
    if any(ord(c) < 32 and c not in "\n\t" or ord(c) == 127 for c in text):
        raise ValueError("invalid control character")
    text = text.strip()
    size = len(text.encode("utf-8"))
    if size > bytes_limit:
        raise ValueError("oversized voice text")
    return text, size


class GoogleVoice:
    """Long-lived process-local ledger; no stored audio, transcripts or speech text."""
    def __init__(self, config: VoiceConfig, transport: VoiceTransport | None = None):
        self.config = config
        self._transport = transport
        self._lock = threading.RLock()
        self._spent = self._seconds = self._bytes = 0
        self._latched = False

    @property
    def reserved_usage(self):
        with self._lock:
            return {"microusd": self._spent, "stt_seconds": self._seconds, "tts_utf8_bytes": self._bytes}

    def _reserve(self, seconds=0, chars=0):
        c = self.config
        amount = ((seconds * c.stt_microusd_per_minute + 59) // 60 +
                  (chars * c.tts_microusd_per_million + 999999) // 1000000)
        if (self._latched or self._spent + amount > c.budget_microusd
                or self._seconds + seconds > c.total_stt_seconds
                or self._bytes + chars > c.total_tts_bytes):
            return False
        # Never refund: billed usage may arrive late or uncertainty may be chargeable.
        self._spent += amount
        self._seconds += seconds
        self._bytes += chars
        return True

    def _call(self, operation, request):
        c = self.config
        start = time.monotonic()
        raw = self._transport(operation, _json(request), c.timeout_seconds, c.max_response_bytes)
        if type(raw) is not bytes or not 0 < len(raw) <= c.max_response_bytes:
            raise ProviderError("invalid voice response size")
        if time.monotonic() - start > c.timeout_seconds:
            raise ProviderError("voice deadline exceeded")
        data = _decode(raw)
        if type(data) is not dict or "error" in data:
            raise ProviderError("invalid voice response")
        return data

    def transcribe(self, audio: bytes, *, consent: bool = False) -> VoiceReply:
        c = self.config
        if not c.enabled or self._transport is None:
            return VoiceReply("disabled")
        if consent is not True:
            return VoiceReply("consent_required")
        try:
            if type(audio) is bytes and len(audio) > c.max_audio_bytes:
                return VoiceReply("limit")
            pcm, seconds = _wav_pcm(audio, _RATE_IN, c.max_clip_seconds, c.max_audio_bytes, canonical=True)
        except Exception:
            return VoiceReply("invalid")
        with self._lock:
            if not self._reserve(seconds=seconds):
                return VoiceReply("budget")
            try:
                data = self._call("stt", {
                    "config": {"encoding": "LINEAR16", "sampleRateHertz": _RATE_IN,
                               "audioChannelCount": 1, "languageCode": c.language,
                               "model": c.stt_model, "maxAlternatives": 1,
                               "enableAutomaticPunctuation": True,
                               "enableSeparateRecognitionPerChannel": False},
                    "audio": {"content": base64.b64encode(pcm).decode("ascii")}})
                if "totalBilledTime" in data:
                    billed = data["totalBilledTime"]
                    match = _BILLED.fullmatch(billed) if isinstance(billed, str) else None
                    if match is None:
                        self._latched = True
                        raise ProviderError("invalid billing usage")
                    billed_seconds = int(match[1]) + int(bool(match[2] and int(match[2])))
                    if billed_seconds > seconds:
                        self._latched = True
                        raise ProviderError("voice billing exceeded reservation")
                results = data.get("results", [])
                if type(results) is not list or len(results) > 64:
                    raise ProviderError("invalid recognition results")
                parts = []
                for item in results:
                    if type(item) is not dict or type(item.get("alternatives")) is not list or len(item["alternatives"]) != 1:
                        raise ProviderError("malformed recognition result")
                    alternative = item["alternatives"][0]
                    if type(alternative) is not dict or not isinstance(alternative.get("transcript"), str):
                        raise ProviderError("invalid transcript")
                    if alternative["transcript"].strip():
                        parts.append(alternative["transcript"].strip())
                if not parts:
                    return VoiceReply("unknown")
                transcript, _ = _plain_text(" ".join(parts), c.max_transcript_chars, 4*c.max_transcript_chars)
                return VoiceReply("ok", transcript=transcript)
            except Exception:
                return VoiceReply("unavailable")

    def synthesize(self, text: str, *, consent: bool = False) -> VoiceReply:
        c = self.config
        if not c.enabled or self._transport is None:
            return VoiceReply("disabled")
        if consent is not True:
            return VoiceReply("consent_required")
        try:
            if isinstance(text, str) and (len(text) > c.max_text_chars
                    or len(text.encode("utf-8")) > c.max_text_bytes):
                return VoiceReply("limit")
            text, size = _plain_text(text, c.max_text_chars, c.max_text_bytes)
        except Exception:
            return VoiceReply("invalid")
        with self._lock:
            # UTF-8 bytes are a conservative character proxy for compatible
            # character-priced Google voices (not token-priced or custom voices).
            if not self._reserve(chars=size):
                return VoiceReply("budget")
            try:
                data = self._call("tts", {"input": {"text": text},
                    "voice": {"languageCode": c.language, "name": c.tts_voice},
                    "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": _RATE_OUT}})
                encoded = data["audioContent"]
                if type(encoded) is not str:
                    raise ProviderError("invalid audio")
                audio = base64.b64decode(encoded, validate=True)
                if base64.b64encode(audio).decode("ascii") != encoded:
                    raise ProviderError("noncanonical audio encoding")
                _wav_pcm(audio, _RATE_OUT, c.max_output_seconds, _RATE_OUT*2*c.max_output_seconds+4096)
                return VoiceReply("ok", audio=audio, content_type="audio/wav")
            except Exception:
                return VoiceReply("unavailable")
