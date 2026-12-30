import pytest
from .contact_nav import patch,reverse,MARKER,ANCHOR,BLOCK
from pathlib import Path

def test_exact_additive_patch():
    for sep in [b'\n',b'\r\n']:
        frozen=sep.join([b"prefix (unrelated Wave15/DOT code)",b"  // SITEMAP-001: bridge",b"  }",ANCHOR,b"tail"])
        changed=patch(frozen)
        assert changed.count(MARKER)==1
        assert reverse(changed)==frozen
        assert patch(changed)==changed
        assert len(changed)-len(frozen)==len(BLOCK.replace(b'\n',sep))
    with pytest.raises(ValueError):patch(b'unknown')
    with pytest.raises(ValueError):reverse(b'unknown')
    with pytest.raises(ValueError):patch(b'// SITEMAP-001:\n'+ANCHOR+b'\n'+MARKER+b'\n')
    with pytest.raises(ValueError):patch(b'// SITEMAP-001:\n'+ANCHOR+b'\n'+ANCHOR)

def test_versioned_source_matches_patch():
    local=Path(__file__).resolve().parents[2]/"static/js/odc-busbar.js"
    actual=local.read_bytes()
    assert patch(reverse(actual))==actual
    assert actual.count(MARKER)==1
