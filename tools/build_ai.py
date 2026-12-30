"""Epoch AI's models, chips and compute-ownership data (CC BY 4.0) -> data/site/ai/ for the AI hub.

Inputs in data/raw/epoch/ (download links in README.md): all_ai_models.csv, ml_hardware.csv, ai_chip_owners/,
ai_chip_sales/, ai_chip_trade/. Outputs:
  data/site/ai/models.json   {cols, rows}: every model (compute, parameters, cost, hardware, access, frontier flag)
  data/site/ai/chips.json    {cols, rows}: AI accelerators with specs and launch prices
  data/site/ai/compute.json  who owns the AI chips (H100e by company over time), chips sold by designer, imports by country
Run: python tools/build_ai.py
"""
import csv, json, math, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.path.join(ROOT, "data", "raw", "epoch")
OUT = os.path.join(ROOT, "data", "site", "ai")
os.makedirs(OUT, exist_ok=True)

def rows(p):
    return list(csv.DictReader(open(os.path.join(EP, p), encoding="utf-8")))

def num(v):
    try:
        v = float(str(v).replace(",", "").strip())
        return None if math.isnan(v) else v
    except ValueError:
        return None

def sig(v, n=3):
    if v is None:
        return None
    if v == 0:
        return 0
    return float(f"{v:.{n}g}")

def models():
    cols = ["name", "date", "org", "domain", "task", "params", "compute", "data", "cost", "power_w", "hardware", "chips", "hours",
            "access", "country", "frontier", "link", "notable"]
    out = []
    for m in rows("all_ai_models.csv"):
        if not m["Model"].strip() or not m["Publication date"]:
            continue
        link = (m["Link"] or "").split(",")[0].strip()
        out.append([m["Model"].strip(), m["Publication date"][:10], m["Organization"].split(",")[0].strip(),
                    m["Domain"].split(",")[0].strip(), m["Task"].split(",")[0].strip(), sig(num(m["Parameters"])), sig(num(m["Training compute (FLOP)"])),
                    sig(num(m["Training dataset size (total)"])), sig(num(m["Training compute cost (2023 USD)"])), sig(num(m["Training power draw (W)"])),
                    m["Training hardware"].split(",")[0].strip(), sig(num(m["Hardware quantity"])), sig(num(m["Training time (hours)"])),
                    m["Model accessibility"].strip(), m["Country (of organization)"].split(",")[0].strip(), 1 if m["Frontier model"] == "True" else 0,
                    link if link.startswith("http") else "", m["Notability criteria"].strip()])
    out.sort(key=lambda r: r[1])
    # growth of frontier training compute: least squares on log10(compute) against years, frontier models since 2018
    pts = [(int(r[1][:4]) + (int(r[1][5:7]) - 0.5) / 12, math.log10(r[6])) for r in out if r[15] and r[6] and r[1] >= "2018"]
    n = len(pts)
    mx, my = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
    slope = sum((x - mx) * (y - my) for x, y in pts) / sum((x - mx) ** 2 for x, _ in pts)
    big = max((r for r in out if r[6]), key=lambda r: r[6])
    meta = {"growth_per_year": round(10 ** slope, 2), "frontier_points": n, "largest": {"name": big[0], "org": big[2], "date": big[1], "compute": big[6]},
            "count": len(out), "with_compute": sum(1 for r in out if r[6])}
    json.dump({"cols": cols, "rows": out, "meta": meta}, open(os.path.join(OUT, "models.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "models; frontier compute grows", meta["growth_per_year"], "x a year; largest", meta["largest"])

def normalize_chip(row):
    """Use the off-chip memory pair in Meta's April 2024 comparison, separate from local SRAM."""
    row[0] = row[0].replace("PCle", "PCIe")
    # Strip the obsolete text fragment from the product URL as well as fixing the name.
    if "PCle" in row[14]:
        row[14] = row[14].partition("#:~:text=")[0]
    reference = {"Meta MTIA v1 (MTIA 100)": (64, 176), "Meta MTIA v2 (MTIA 200)": (128, 204.8)}
    if row[0] in reference:
        size, rate = reference[row[0]]
        row[8:10] = [int(size * 1e9), int(rate * 1e9)]
        row[14] = "https://ai.meta.com/blog/next-generation-meta-training-inference-accelerator-AI-MTIA/"

def chips():
    cols = ["name", "maker", "type", "date", "price", "bf16", "fp8", "fp4", "memory", "bandwidth", "tdp", "nm", "transistors", "foundry", "link"]
    out = []
    for c in rows("ml_hardware.csv"):
        if not c["Hardware name"].strip():
            continue
        bf16 = num(c["Tensor-FP16/BF16 performance (FLOP/s)"]) or num(c["FP16 (half precision) performance (FLOP/s)"])
        out.append([c["Hardware name"].strip(), c["Manufacturer"].strip(), c["Type"].strip(), (c["Release date"] or "")[:10], sig(num(c["Release price (USD)"])),
                    sig(bf16), sig(num(c["FP8 performance (FLOP/s)"])), sig(num(c["FP4 performance (FLOP/s)"])), sig(num(c["Memory (bytes)"])),
                    sig(num(c["Memory bandwidth (byte/s)"])), sig(num(c["TDP (W)"])), sig(num(c["Process size (nm)"])), sig(num(c["Transistors (millions)"])),
                    c["Foundry"].strip(), (c["Link to datasheet"] or "").split()[0] if (c["Link to datasheet"] or "").startswith("http") else ""])
        normalize_chip(out[-1])
    out.sort(key=lambda r: r[3] or "0")
    json.dump({"cols": cols, "rows": out}, open(os.path.join(OUT, "chips.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "chips")

def compute():
    # owners: H100e owned by each company at the end of each quarter (all designers summed)
    own = {}
    # Epoch marks quarters still being filled in as Incomplete: leave them out so no total seems to fall
    bad = {r["End date"][:10] for r in rows("ai_chip_owners/cumulative_by_designer.csv") if r["Incomplete"].strip()}
    for r in rows("ai_chip_owners/cumulative_by_designer.csv"):
        if r["End date"][:10] in bad:
            continue
        k = (r["Owner"].strip(), r["End date"][:10])
        o = own.setdefault(k, [0, 0, 0, 0])
        for i, c in enumerate(["Compute estimate in H100e (median)", "H100e (5th percentile)", "H100e (95th percentile)", "Power in MW (median)"]):
            o[i] += num(r[c]) or 0
    owners = sorted({k[0] for k in own})
    dates = sorted({k[1] for k in own})
    by_owner = {o: [[d] + [round(x) for x in own[(o, d)][:3]] + [round(own[(o, d)][3])] for d in dates if (o, d) in own] for o in owners}
    designers_by_owner = {}
    last = dates[-1]
    for r in rows("ai_chip_owners/cumulative_by_designer.csv"):
        if r["End date"][:10] == last:
            designers_by_owner.setdefault(r["Owner"].strip(), {})[r["Chip manufacturer"].strip()] = round(num(r["Compute estimate in H100e (median)"]) or 0)
    # sales: chips sold by each designer, cumulative since 2022
    sales = {}
    for r in rows("ai_chip_sales/cumulative_timelines_by_designer.csv"):
        if r["Incomplete"].strip():
            continue
        sales.setdefault(r["Chip manufacturer"].strip(), []).append([r["End date"][:10], round(num(r["Compute estimate in H100e (median)"]) or 0),
                                                                     round(num(r["Number of units (median)"]) or 0), round(num(r["Power in MW (median)"]) or 0)])
    for v in sales.values():
        v.sort()
    # trade: cumulative imports by country at the latest quarter
    tr = rows("ai_chip_trade/by_country.csv")
    q = max(r["Quarter"] for r in tr)
    trade = sorted(([r["Country"], r["Country code"], round(num(r["Cumulative compute capacity (H100e)"]) or 0), round(num(r["Cumulative trade value (USD)"]) or 0)]
                    for r in tr if r["Quarter"] == q), key=lambda x: -x[2])
    out = {"owners": by_owner, "owners_last": last, "designers_by_owner": designers_by_owner, "sales": sales, "trade_quarter": q, "trade": trade[:30]}
    json.dump(out, open(os.path.join(OUT, "compute.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    top = sorted(((o, v[-1][1]) for o, v in by_owner.items() if v), key=lambda x: -x[1])[:8]
    print("owners", len(owners), "quarters", len(dates), "latest", last, "top", top)
    print("sales designers", list(sales), "trade quarter", q, trade[:5])

if __name__ == "__main__":
    models()
    chips()
    compute()
    for f in os.listdir(OUT):
        print(f, round(os.path.getsize(os.path.join(OUT, f)) / 1e3), "kB")
