# Contributing to barshik-nepali-patro

Thanks for your interest in contributing! We welcome contributions of all kinds:

- **Data updates** — new BS year tables or corrected holidays.
- **Bug fixes** — converter edge cases, UI glitches, accessibility improvements.
- **Features** — new theme tokens, additional date formatting tokens, or UI polish.

Please note that participation in this project is governed by our
[Code of Conduct](CODE_OF_CONDUCT.md). By contributing, you agree that your
contributions will be licensed under the project's [MIT License](LICENSE).

## Development setup

```bash
git clone https://github.com/Abhishek-Gaire/nepali-patro.git
cd nepali-patro
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

All of the above must pass before a pull request can be merged.

## Data contributions

BS month lengths and public holidays vary year to year and cannot be derived
by formula, so data changes must be backed by an **official source**:

- Nepal Rajpatra (Gazette) notices for holiday lists, or
- Nepal Calendar Determination Committee (नेपाल पञ्चाङ्ग निर्णायक समिति)
  publications for month lengths.

Please link the source (volume/number/date, or announcement) in your PR and
cite it in the relevant code comment. Do not add holidays from third-party
websites, and do not guess dates for holidays the official source lists
without a BS date (e.g. Eid) — leave those out. For adding a whole new BS
year, see "Adding New Year Data" in the [README](README.md).

## Pull request guidelines

- Create a topic branch from `main` and keep the change focused.
- Include tests for any core logic changes. Test files live in the `test/`
  directory and mirror the `src/` layout.
- Follow the existing code and comment style; run ESLint before submitting.
- Describe what changed and why, and link any related issue.

## Reporting bugs

Please open a GitHub issue with:

- the BS and/or AD date involved,
- what you expected vs. what the library returned, and
- a minimal reproduction if possible (library entry point used, code snippet).
