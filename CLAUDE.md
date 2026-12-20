# Shyfter frontend — workflow

This file covers the workflow (branches, commits, PRs). The code conventions are in `.claude/GUIDELINES.md`.

## Branches

- `prod` = production. It is the base of all work and the target of every PR.
- `dev` = staging. It holds work that is unvalidated, abandoned or not ready: what is on `dev` is not meant to reach production.

## Hard rules on `dev`

- Never merge `dev` anywhere: not into `prod`, not into a feature or fix branch (no `git merge origin/dev`, no `git pull origin dev`).
- Never create a branch from `dev`, and never rebase a branch onto `dev`.
- The only allowed direction is a work branch → `dev`, to test it on staging, and only when explicitly asked.
- A conflict while merging a branch into `dev` is resolved in the merge commit on `dev`, never by merging `dev` into the branch.

## Doing a feature or a fix

1. `git fetch`, then `git pull` `prod`.
2. Create the branch from `prod`: `fix/BUG-<number>-<description>` for a Notion bug, `feat/<description>` otherwise.
3. Commits in English, following conventional commits: `fix(scope): ...`, `feat(scope): ...`, `chore(scope): ...`.
4. Open the PR against `prod`, in English. To bring a branch up to date, merge or rebase `prod` into it.
5. Merge the branch into `dev` only when asked, to test it on staging.

Commit directly on `prod`, without a branch or a PR, only when explicitly asked.

## Always ask first

- Before pushing to `prod` or `dev`.
- Before merging a PR into `prod`.
- Never force push `prod` or `dev`.

## Other sessions' work

Several sessions work in this repo at the same time.

- Run `git status` before switching branches.
- Never overwrite, commit or stash uncommitted work that is not yours. No unnamed `git stash`.
- When in doubt, work in a worktree under `.claude/worktrees/` (ignored by git).

## Backends

The frontend calls two APIs. A bug seen in the frontend often comes from the backend: find out which API is called before fixing anything.

| API | Environment variable | Local repo | Production | Staging |
|---|---|---|---|---|
| V3 | `REACT_APP_API_URL` + `/v3/...` | `Desktop/Shyfter` | `master` | `develop` |
| V4 | `REACT_APP_API_URL_V4` | `Desktop/v4/api` | `main` | `develop` |

## Local checks

- Node 12.18.3 (through nvm). Use the project's binaries (`./node_modules/.bin/...`): `npx` fails with the global npm.
- Run one test file: `CI=true ./node_modules/.bin/craco test --watchAll=false <file>`.
- Do not reformat a whole file. Some files have not passed prettier for a long time: format only your own lines, to keep the diff readable.
