"""The live screen mirror only keeps known keys with short values."""

from backend.services.supervision import clean_screen


def test_clean_screen_keeps_known_keys_and_trims():
    out = clean_screen({"view": "split", "stdin": "x" * 5000, "loose": 2, "brief": "open", "evil": "<script>"})
    assert out["view"] == "split"
    assert len(out["stdin"]) == 2000
    assert out["loose"] == 2
    assert "evil" not in out


def test_clean_screen_handles_missing():
    assert clean_screen(None) == {}
    assert clean_screen({"view": {"nested": 1}}) == {}
