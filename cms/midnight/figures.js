  // ---------------------------------------------------------------- figures (cms/midnight/figures.js)
  // The site writes 3,634 and 53.9; German writes 3.634 and 53,9. In another language every figure on the page takes that
  // language's marks, also in sentences that are still English: "3,634" and "3.634" on one page could mean anything.
  // Versions, licences and coordinates are not figures and stay. Chinese, Japanese, Korean and Arabic keep the English marks.
  const DOT = [".", ","], MARKS = { es: DOT, pt: DOT, de: DOT, id: DOT, it: DOT, nl: DOT, fr: ["\u202f", ","], ru: ["\u00a0", ","], sv: ["\u00a0", ","], hi: [",", "."] };
  const UNIT = new RegExp("^[\\s\u00a0-]?(?:[%‰¢°×€£]|(?:[kMGT]?(?:Wh?|VA?|A|Hz|J|B|b|bps|B\\/s|b\\/s|Pa|t|g)|[kMGTPEZ]?FLOPS?|[kMGTPEZ]?FLOP\\/s|TOPS|[mckn]?m[²³]?|[kKMBTx]|bn|mi|ft²?|in|sq|acres?|ha|ms|µs|ns|s|min|h|hours?|minutes?|seconds?|days?|weeks?|months?|years?|" +
    "m[lL]|ML|L|l|gal|gallons?|lit(?:er|re)s?|dBA?|psi|bar|ppm|CFM|GPM|fps|C|F|°C|°F|PUE|WUE|times|percent(?:age)?|points?|cents?|thousand|million|billion|trillion|quadrillion|quintillion|degrees|" +
    "(?:kilo|mega|giga|tera)(?:watt|volt|byte|bit)(?:-?hours?|s)?|(?:kilo|centi|milli|nano)?met(?:er|re)s?|kilometers?|miles?|feet|inch(?:es)?|square|cubic|tons?|tonnes?|kilograms?|grams?|volts?|amps?|watts?|USD|EUR)(?![\\p{L}\\d]))", "u");
  // one number with this language's marks; what is not plainly a figure comes back as it was
  function figure(num, before) {
    const marks = MARKS[lang], m = marks && num.match(/^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/);
    if (!m || !/[,.]/.test(num) || (m[2] || "").length > 4) return num;                  // no marks in it, a date, a coordinate
    if (/\p{L}-?$/u.test(before) || /\bBY(-[A-Z]+)* $/.test(before)) return num;         // GPT-5.4, v1.2, CC BY-SA 4.0
    let whole = m[1];
    if (whole.includes(",")) {
      const d = whole.replace(/,/g, "");
      whole = lang === "hi" ? d.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ",") + "," + d.slice(-3) : d.replace(/\B(?=(\d{3})+$)/g, marks[0]);
    }
    return whole + (m[2] ? marks[1] + m[2].slice(1) : "");
  }
  // "around 1.5", "best: 1.1", "(1.5 typical" are figures; "Llama 3.1", "PCIe 5.0" and "version 1.2" are names
  const plain = (before) => {
    const w = before.replace(/[~≈<>≤≥±+(−]+$/, ""), last = w.match(/(\S+)\s$/);
    return !w.trim() || (last ? /^\(?\p{Ll}+[.,:;)]?$/u.test(last[1]) && !/^(?:v|versions?|section|chapter|figure|table|release|step|part|tier|web|rule|vol|no)\.?$/.test(last[1]) : w !== before && /\s$/.test(w));
  };
  // the figures in a text the dictionary doesn't have, or null. Between words only what is surely a figure: thousands, money, a number
  // with its unit or a plain decimal
  function figures(src) {
    if (!src || !MARKS[lang] || !/\d[.,]\d/.test(src) || /\d\.\d+°?\s*[NSEW]?,\s*[-−]?\d+\.\d/.test(src)) return null;
    const alone = src.split(NUM).every((s) => !/\p{L}{2}/u.test(s.replace(UNIT, "")));
    const out = src.replace(NUM, (num, at) => {
      const before = src.slice(0, at), after = src.slice(at + num.length).replace(/^(?:\s?(?:[–—-]|to|and|or)\s?[$€£¢~]?\d[\d.,]*)+/, "");
      return alone || num.includes(",") || /[$€£]$/.test(before) || /\b[PWC]UE(?: of| is| at|:)? $/.test(before) || UNIT.test(after) || plain(before) ? figure(num, before) : num;
    });
    return out === src ? null : out;
  }
