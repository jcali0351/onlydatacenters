"""Isolated server checks. Run browser5.py separately against the same instance."""
import asyncio
import hashlib
from pathlib import Path
import os
from types import SimpleNamespace
from unittest.mock import AsyncMock
import pytest
from fastapi import HTTPException
import wave5

def test_preserve_original_filters():
    root=Path(__file__).resolve().parents[1]
    test=root/'test_peeringdb_filters.py'
    assert hashlib.sha256(test.read_bytes()).hexdigest()=='5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31'

def test_limit_per_edge_client(monkeypatch):
    from wave5.protocol import accept,COUNTS
    monkeypatch.setenv('ODC_EDGE_PEERS','192.0.2.10')
    def request(peer,header):
        return SimpleNamespace(headers={'x-odc-edge':header},client=SimpleNamespace(host=peer),
                               url=SimpleNamespace(path='/unit/limit'))
    monkeypatch.setattr('wave5.protocol.time',SimpleNamespace(monotonic=lambda:0))
    accept(request('192.0.2.10','192.0.2.2'),1)
    accept(request('192.0.2.10','192.0.2.3'),1)
    accept(request('192.0.2.5','192.0.2.7'),1)
    with pytest.raises(HTTPException) as err:
        accept(request('192.0.2.5','192.0.2.8'),1)
    assert err.value.status_code==429
    assert all(b'192.0.2' not in key[2] for key in COUNTS)

def test_lifecycle(monkeypatch):
    poll=AsyncMock()
    monkeypatch.setattr(wave5,'poll',poll)
    async def run():
        monkeypatch.setenv('ODC_NYISO','1')
        async with wave5.lifespan(None):
            await asyncio.sleep(0)
        poll.assert_awaited_once()
    asyncio.run(run())

def test_readonly_mode(monkeypatch):
    monkeypatch.setenv('ODC_EVIDENCE_POST','0')
    assert not wave5.content('/verify')['accepting']
    with pytest.raises(HTTPException) as err:
        asyncio.run(wave5.protocol.evidence(None))
    assert err.value.status_code==405
