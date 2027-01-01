# unslop-ui

A skill for Claude Code that finds and removes the traits that make an existing interface look AI-generated, without changing what the product does.

- 50 rules on visual style, copy, interaction, layout and feedback
- Covers every screen and component, not a sample
- Looks at every web screen on desktop and mobile, including screens behind a login

## Install

```
git clone https://github.com/alvarengajv/unslop-ui ~/.claude/skills/unslop-ui
```

Then ask for it ("remove the AI slop from this app") or run `/unslop-ui`.

## Scripts

Both can be used on their own. Usage is at the top of each file.

| Script | What it does | Needs |
|---|---|---|
| `scripts/scan.py` | Lists suspect lines in the code, by rule | Python 3 |
| `scripts/shots.mjs` | Captures every screen on desktop and mobile | Node 22+, Chrome or Chromium |

## Credits

The rules come from the video series "How to unslop your UI" by [@gkurttech](https://x.com/gkurttech). The source of each one is in [references/sources.md](references/sources.md). Exceptions, workflow and scripts were added here. This project is not affiliated with the author.

## License

[MIT](LICENSE)
