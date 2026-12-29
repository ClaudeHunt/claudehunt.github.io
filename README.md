# ClaudeHunt

The best things people make with Claude, hunted daily: 10 to 15 finds a day, plus skills with short reviews and security scans, and prompts you can copy.

**Unofficial community project. Not affiliated with, sponsored by or endorsed by Anthropic.**

[Visit the site](https://claudehunt.github.io) · [Submit a find](../../issues/new/choose) · [Contribute](CONTRIBUTING.md)

## How it works

| Part | Where |
|---|---|
| Daily finds | `data/daily`, chosen by people from an automatic shortlist |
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

To rename the project or change its address, edit `site.config.mjs`, this file and `public/favicon.svg`.

## Licence

The code is [MIT](LICENSE). Linked projects belong to their makers and have their own licences.
