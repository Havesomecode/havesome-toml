# Contributing

## Commit messages and pull request titles

Write commit messages and pull request titles in English using `type(scope)!: description`. Use one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, or `revert`. The scope and breaking-change `!` are optional; a scope must be nonempty and contain no whitespace or parentheses. The description must start with a non-whitespace character.

Examples:

- `feat(editor): add TOML formatting`
- `fix!: reject invalid input`

## Lint and hooks

Pull requests check the title, every commit message, and code. Install dependencies with `npm ci`, then run `npm run lint` and `uvx ruff@0.17.8 check .` locally (install [uv](https://docs.astral.sh/uv/) for `uvx`). To check a commit message, run `npx --yes --package @commitlint/cli@21.3.0 --package @commitlint/config-conventional@21.3.0 commitlint --edit <message-file>`.

Optionally install [Lefthook](https://lefthook.dev/installation/) 2.3.3 and run `lefthook install` once. The hooks check commit messages and staged code on commit, and run both linters before push.
