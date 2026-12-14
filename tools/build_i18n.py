"""The language menu's dictionaries: i18n/en.txt + i18n/<code>.txt -> data/site/i18n/<code>.json ({"t": {English: translation}}).

en.txt holds the English strings, one per line (# stands for any number; lines starting with // are comments).
Each <code>.txt holds the translations of the non-comment lines, in the same order, one per line, with as many # as the
English line. The script stops on any mismatch, so a missing or shifted line can't slip through.
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "i18n")
OUT = os.path.join(HERE, "..", "data", "site", "i18n")
LANGS = ["es", "zh", "hi", "ar", "pt", "fr", "ru", "ja", "de", "ko", "id", "it", "nl", "sv"]


def lines(p, comments):
    out = []
    for l in open(p, encoding="utf-8").read().split("\n"):
        l = l.strip()
        if not l or (comments and l.startswith("//")):
            continue
        out.append(l)
    return out


def main():
    en = lines(os.path.join(SRC, "en.txt"), True)
    os.makedirs(OUT, exist_ok=True)
    bad = 0
    for c in LANGS:
        p = os.path.join(SRC, c + ".txt")
        if not os.path.exists(p):
            print(c, "missing"); bad += 1; continue
        tr = lines(p, True)
        if len(tr) != len(en):
            print(c, "has", len(tr), "lines, English has", len(en)); bad += 1; continue
        errs = [(i + 1, e, t) for i, (e, t) in enumerate(zip(en, tr)) if e.count("#") != t.count("#")]
        for i, e, t in errs[:8]:
            print(c, "line", i, "numbers differ:", e, "|", t)
        if errs:
            bad += 1; continue
        json.dump({"lang": c, "t": dict(zip(en, tr))}, open(os.path.join(OUT, c + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print(c, len(tr), "strings")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
