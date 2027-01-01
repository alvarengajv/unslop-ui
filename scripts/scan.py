#!/usr/bin/env python3
"""List likely AI-slop traits in UI files, by rule number. Read-only.

Usage: python3 scan.py PATH [--all]   (--all: every hit, not the first 8 per rule)
Hits are suspects, not findings. No hits does not mean a screen is clean.
"""
import os, re, sys

EXTS = {".tsx", ".jsx", ".ts", ".js", ".vue", ".svelte", ".astro", ".html", ".css", ".scss",
        ".dart", ".swift", ".kt", ".erb", ".php", ".twig", ".hbs", ".json"}
SKIP = {"node_modules", "dist", "build", "out", "coverage", "vendor", "target", "__pycache__",
        "test", "tests", "teste", "testes", "__tests__", "__mocks__", "fixtures", "e2e"}
COPY_JSON = re.compile(r"(locales?|i18n|lang|languages|messages|translations?)[/\\]", re.IGNORECASE)
SKIP_FILE = re.compile(r"\.(test|spec|stories|min)\.|\.d\.ts$|^package(-lock)?\.json$|^tsconfig")
I = re.IGNORECASE
RULES = [
    (1, "default palette", r"(from|via|to|bg|text)-(purple|violet|indigo|fuchsia)-\d+|#(faf7f2|f5f0e8|fdfbf7|faf9f5)\b", I),
    (2, "starter font or icons", r"lucide|font-family:[^;]*\bInter\b|import\s*\{[^}]*\bInter\b[^}]*\}\s*from\s*['\"]next/font", 0),
    (7, "gradient or glow", r"bg-gradient-|bg-(linear|radial|conic)-|(linear|radial|conic)-gradient\(|bg-clip-text|background-clip:\s*text|shadow-\w+-\d{3}|blur-(2|3)xl", 0),
    (8, "grid background", r"bg-grid|grid-pattern|background-size:\s*\d+px\s+\d+px", I),
    (9, "colored left border", r"border-l-(2|4|8|\[)|border-left:\s*[2-9]px|borderLeft(Width)?:", 0),
    (14, "live dot", r"animate-(ping|pulse)", 0),
    (15, "emoji", r"[\U0001F300-\U0001FAFF\u2705\u274C\u2B50\u26A1]", 0),
    (16, "sparkles", r"\bSparkles?(Icon)?\b|\u2728|auto_awesome", 0),
    (17, "arrow on a button", r"\u2192|&rarr;|<Arrow\w*Right", 0),
    (20, "vague button", r">\s*(Submit|OK|Confirm|Let's go!?|Get started|Learn more|Enviar|Confirmar|Saiba mais|Come\u00e7ar agora)\s*<", I),
    (22, "hype word", r"\b(seamless(ly)?|effortless(ly)?|supercharge|unlock|elevate|game-changing|cutting-edge|potencialize|eleve|desbloqueie|sem esfor\u00e7o|revolucion\u00e1ri[oa])\b", I),
    (23, "greeting", r"good (morning|afternoon|evening)|welcome back|bom dia|boa (tarde|noite)|bem-vind[oa]s? de volta", I),
    (24, "eyebrow label", r"(?=.*\buppercase\b)(?=.*\btracking-)|text-transform:\s*uppercase", 0),
    (26, "separator character", r"[\u2022\u00b7]|&(bull|middot);|>\s*\|\s*<", 0),
    (27, "decorative numbers", r"['\">]\s*0[1-9]\s*['\"<]", 0),
    (28, "possible invented number", r"\b\d[\d.,]*\s*(k|m|mil)?\+\s*(happy |active )?(customers|users|teams|clientes|usu\u00e1rios|alunos|empresas)|99[.,]9+\s*%|\b\d+x (faster|mais r\u00e1pido)", I),
    (31, "quick actions box", r"quick actions|a\u00e7\u00f5es r\u00e1pidas", I),
    (44, "vague error", r"\boops\b|\bops!|something went wrong|algo deu errado", I),
    (45, "obvious success toast", r"toast(\.success)?\([^)]*(success|sucesso)", I),
    (48, "scroll fade-in", r"whileInView|data-aos|IntersectionObserver|animate-fade|fade-?in-?up", I),
]

def files(root):
    if os.path.isfile(root):
        yield root
        return
    for d, dirs, names in os.walk(root):
        dirs[:] = sorted(x for x in dirs if x not in SKIP and not x.startswith("."))
        for n in sorted(names):
            path = os.path.join(d, n)
            if os.path.splitext(n)[1] not in EXTS or SKIP_FILE.search(n):
                continue
            if n.endswith(".json") and not COPY_JSON.search(path):
                continue  # only translation files hold interface copy
            yield path

def main():
    args = [a for a in sys.argv[1:] if a != "--all"]
    if len(args) != 1 or not os.path.exists(args[0]):
        sys.exit(__doc__)
    limit = None if "--all" in sys.argv else 8
    rules = [(n, t, re.compile(p, f)) for n, t, p, f in RULES]
    hits, count = {n: [] for n, *_ in RULES}, 0
    for path in files(args[0]):
        count += 1
        with open(path, encoding="utf-8", errors="replace") as fh:
            for i, line in enumerate(fh, 1):
                if len(line) > 2000 or re.match(r"\s*(//|/?\*|<!--|\{/\*)", line):
                    continue
                for n, _, rx in rules:
                    if rx.search(line):
                        hits[n].append(f"  {path}:{i}: {line.strip()[:120]}")
    print(f"{count} files scanned")
    for n, t, _ in rules:
        if hits[n]:
            print(f"\nRule {n}, {t}: {len(hits[n])}")
            print("\n".join(hits[n][:limit]))
            if limit and len(hits[n]) > limit:
                print(f"  ... {len(hits[n]) - limit} more (--all)")

main()
