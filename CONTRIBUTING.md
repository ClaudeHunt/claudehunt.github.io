# Contributing

You do not need to write code. The quickest way to help is to [submit a find or a skill](../../issues/new/choose).

## Add a skill with a pull request

1. Copy a file in `data/skills` and rename it to match its `slug`.
2. Write the review in your own words. Say what it does, who it suits and what to watch out for.
3. Run `npm install`, then `npm run validate`.

Scripts write the files in `data/facts`, so please do not edit those by hand.

## Add a tool

Copy a file in `data/tools` and change it. `scripts/schema.mjs` lists the kinds and groups. Use `official` only when the company behind the service made it. A prize needs a link to the official announcement.

## Improve a lesson

Lessons live in `src/lib/lessons.js`. Write in your own words, keep sentences short and link to the official page that proves the facts. Do not copy text or pictures.

## Test a skill

This is the help we need most. Use a listed skill on real work, then add a `handsOn` block to its file:

```json
"handsOn": {
  "usefulness": 26,
  "originality": 7,
  "by": "your-github-name",
  "date": "2026-12-28",
  "notes": "What you asked for, what you got and where it struggled."
}
```

You cannot test your own skill, or one made by someone who pays you.

## We do not list

Account or API key resellers, tools for getting around limits or bans, copies of other projects, stolen videos, and anything that hides what it does.

## Share a setup

Build it on the [setups page](https://claudehunt.github.io/setups/) and publish it from there, or copy a file in `data/setups`.

## Work on the site

`npm run dev` starts it on your computer. `npm test` runs the tests. Keep each pull request to one change.

## Licence of what you add

Code you add is under the [MIT licence](LICENSE). Text, data and pictures are under the [content licence](LICENSE-CONTENT.md). Only add things you made or may share.
