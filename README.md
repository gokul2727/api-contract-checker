# API Contract Change Checker

A small tool that compares two versions of an OpenAPI specification, decides which changes would break existing API clients, runs only the tests linked to the changed endpoints, and writes a report for a person to review before release.

The demo uses a made-up bookshop API. No employer or client data is involved. The tool has no dependencies and needs only Node.js 20 or newer.

## How it works

1. **Compare.** `src/compare.js` reads the old and new specification and lists every difference in endpoints, parameters, request fields and response fields.
2. **Classify.** Each difference is marked as breaking, warning or non-breaking using fixed rules (see below).
3. **Select tests.** `api-tests/coverage.json` links each endpoint to its test files, and `src/select-tests.js` picks the files for changed endpoints. Changed endpoints with no tests are listed as gaps.
4. **Run.** `src/run-tests.js` starts the demo API and runs the selected test files.
5. **Report.** `src/report.js` writes a Markdown report with the changes, the test results and a decision section.
6. **Review.** The command exits with code 1 when there are breaking changes, so GitHub Actions can flag the pull request for a human decision.

## Classification rules

| Change | Severity |
| --- | --- |
| Endpoint removed | Breaking |
| New required parameter or request field | Breaking |
| Parameter or field became required | Breaking |
| Type changed (request or response) | Breaking |
| Response field removed, or no longer guaranteed | Breaking |
| Allowed request value removed from an enum | Breaking |
| Parameter or request field removed | Warning |
| New value may be returned in a response enum | Warning |
| Response status code removed | Warning |
| New endpoint, optional field, response field or allowed value | Non-breaking |

## Try it

```bash
npm run test:unit   # tests for the checker itself
npm run check       # compares v1 with v2, runs the selected tests, writes report.md
```

A sample result is in `docs/sample-report.md`. In the demo, version 2 of the API contains eight deliberate breaking changes. Four of the five selected test files fail because they were written for version 1, and the test for `GET /books/{id}` passes. The health check test is not selected because that endpoint did not change.

## Use it on your own API

1. Export your old and new specifications as JSON.
2. List your test files for each endpoint in `api-tests/coverage.json`.
3. Run `node bin/check.js old.json new.json --run --out report.md`.

## Limits of this first version

- It reads JSON specifications only, and `$ref` links must point inside the same file.
- It checks `application/json` bodies only.
- Test selection depends on the coverage map being kept up to date.

## Ideas for the next version

- Let an AI model explain each change in plain words and suggest tests for uncovered endpoints, with a person approving the suggestions.
- Read YAML specifications.
- Post the report as a pull request comment.
- Replace the built-in test runner with Playwright API tests.
