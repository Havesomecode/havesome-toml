# Contributing

Please follow our [Code of Conduct](CODE_OF_CONDUCT.md) and [Security Policy](SECURITY.md).

## Commit messages and pull request titles

Write commit messages and pull request titles in English using `type(scope)!: description`. Use one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, or `revert`. The scope and breaking-change `!` are optional; a scope must be nonempty and contain no whitespace or parentheses. The description must start with a non-whitespace character.

Examples:

- `feat(editor): add TOML formatting`
- `fix!: reject invalid input`

## Lint and hooks

Pull requests check the title, every commit message, and code. Install dependencies with `npm ci`, then run `npm run lint` and `uvx ruff@0.17.8 check .` locally (install [uv](https://docs.astral.sh/uv/) for `uvx`). To check a commit message, run `npx --yes --package @commitlint/cli@21.3.0 --package @commitlint/config-conventional@21.3.0 commitlint --edit <message-file>`.

Optionally install [Lefthook](https://lefthook.dev/installation/) 2.3.3 and run `lefthook install` once. The hooks check commit messages and staged code on commit, and run both linters before push.

## Releases

Update the version in `package.json` and `package-lock.json`, then generate the next changelog section (replace `X.Y.Z` with the new version):

```sh
printf '{"version":"X.Y.Z"}\n' > release-context.json
npx --yes --package conventional-changelog@8.1.3 --package conventional-changelog-conventionalcommits@10.4.3 conventional-changelog -p conventionalcommits -c release-context.json -i CHANGELOG.md -s
rm release-context.json
```

Keep `# Changelog` at the top, review the generated entries, and merge the version and changelog changes. Then publish with `gh release create vX.Y.Z --generate-notes`.
