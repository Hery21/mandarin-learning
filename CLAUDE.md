# Mandarin listening

A personal web app for training Mandarin listening. **Phone first**, larger screens second. Plain HTML, CSS and
JavaScript modules: no framework, no build step, no dependencies to install.

## Start here

1. This file: rules and commands.
2. [docs/handoff.md](docs/handoff.md): where we are, how it works, decisions.
3. [docs/plan.md](docs/plan.md): what is next. **Its checkboxes are the record of progress.**

Before changing a player, a feed or saved progress: [docs/edge-cases.md](docs/edge-cases.md).

## Commands

- `npm test`: core tests, in Node. Run before every commit.
- `npm start`: serves the app on http://localhost:8123.

## Rules

- **Test first:** failing test, least code that passes, refactor, commit. A bug fix starts with a test that
  reproduces it.
- **Core and app:** logic goes in `src/core` (no browser, no network, tested in Node). `src/app` stays thin and is
  checked in a browser with [docs/checklist.md](docs/checklist.md).
- **The least code that fully works.** Platform features first, no dependencies, nothing speculative.
- **Commits:** small, one behaviour each, `feat:`, `fix:`, `refactor:`, `test:`, `docs:` or `chore:`.
- **Be exact about proof:** "tests pass", "seen in a desktop browser" and "seen on the phone" are three different things.
- **Saved progress is precious:** never rename a field or a lesson's id without converting what people have. Never
  overwrite progress that cannot be read.
- **Text from feeds is not trusted:** put it on the page as text, never as HTML.
- **YouTube only through its embedded player,** with nothing on top of it. No private API and no downloads.
- **Assume this repository is public:** no backups of progress, personal details, keys or logs.

## Style

Two spaces, double quotes, semicolons, lines up to 120. Whole words for names. Comments say why, not what.

## Ending a session

In the last commit: tick finished tasks in the plan, update "Now" and "Sessions" in the handoff, and add new pitfalls to
the edge cases.
