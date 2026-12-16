# Contributing

Thanks for your interest in this project.

## Getting started

1. Fork the repository and clone your fork.
2. Create a branch for your change: `git checkout -b fix/short-description`
3. Make your change, keeping it focused on one problem.
4. Test your change before opening a pull request (see the README for how to run/build it).
5. Open a pull request against `main` describing what changed and why.

## Where to start (new contributors)

1. Look for issues labeled **`good first issue`** (smallest, newcomer-sized)
   or **`help wanted`** in the issue tracker.
2. Comment on the issue to claim it before starting, so two people do not
   duplicate the same work.
3. Ask questions on the issue — a clarifying answer there is part of the
   contribution process, not a failure.

Run these before opening a PR (all must pass on a clean tree):

```sh
npm test        # Vitest suite — paste the summary line in your PR
npm run lint    # ESLint
npm run build   # production build
```

## Ground rules

- Keep pull requests small and focused; one concern per PR.
- Follow the existing code style of the project.
- If you add or change behavior, update the README or docs when relevant.
- Be respectful in issues and reviews — see `CODE_OF_CONDUCT.md`.

## Reporting bugs

Open an issue with steps to reproduce, expected vs actual behavior, and your environment (board/OS/toolchain versions where relevant). For security vulnerabilities, do **not** open a public issue — see `SECURITY.md`.
