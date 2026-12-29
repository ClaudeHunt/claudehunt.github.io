# ClaudeHunt

The best things people make with Claude, hunted daily: short lessons with diagrams, 10 to 15 finds a day, skills with reviews and security scans, tools that work with Claude, and prompts you can copy.

**Unofficial community project. Not affiliated with, sponsored by or endorsed by Anthropic.**

[Visit the site](https://claudehunt.github.io) · [Submit a find](../../issues/new/choose) · [Contribute](CONTRIBUTING.md)

## How it works

| Part | Where |
|---|---|
| Lessons, concepts and techniques | `src/lib/lessons.js`, checked against Anthropic’s own pages |
| MCP servers, agents, integrations and winners | `data/tools`, with stars and dates in `data/tool-facts.json` |
| Daily finds | `data/daily`, chosen with Claude’s help from an automatic shortlist |
| Skills and reviews | `data/skills` |
| Stars, licences and scan results | `data/facts`, written by scripts every week |
| Use cases | `data/usecases` |
| Points and ranking | `scripts/score.mjs` |
| Spam rules | `scripts/spam.mjs` |

Skills are scanned with NVIDIA's [SkillSpector](https://github.com/NVIDIA/SkillSpector). We never run them, and we never call one safe.

The full skill list is open data at `/skills.json`.

## Run it yourself

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

To rename the project or change its address, edit `site.config.mjs` and this file, change `src/lib/logo.js` and `brand/share-card.svg`, then run `npm run brand`.

## Design

The logo and illustrations were drawn for this project (`src/lib/logo.js`, `src/lib/art.js` and `src/lib/icons.js`). The fonts are Source Serif 4 and Hanken Grotesk, both under the SIL Open Font License. No artwork, fonts or logos from Anthropic are used.

## Maintainer

[<img src="https://github.com/Anjan50.png?size=96" width="48" alt="">](https://github.com/Anjan50) [Anjan50](https://github.com/Anjan50)

## Licence

The code is [MIT](LICENSE). Linked projects belong to their makers and have their own licences.
