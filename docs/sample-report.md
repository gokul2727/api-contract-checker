# API contract change report

Compared **Demo Bookshop API 1.0.0** with **2.0.0**.

| Breaking | Warning | Non-breaking |
| --- | --- | --- |
| 8 | 0 | 4 |

## Changes

| Severity | Operation | Where | What changed |
| --- | --- | --- | --- |
| Breaking | `DELETE /books/{id}` | operation | Endpoint was removed. |
| Breaking | `GET /authors` | response 200 field [].bio | Response field was removed. |
| Breaking | `GET /books` | parameter query:region | New required parameter was added. |
| Breaking | `GET /books` | response 200 field [].price | Type changed from number to string. |
| Breaking | `GET /books/{id}` | response 200 field price | Type changed from number to string. |
| Breaking | `POST /books` | request field format | Allowed values removed: ebook. |
| Breaking | `POST /books` | request field isbn | New required request field was added. |
| Breaking | `POST /books` | response 201 field price | Type changed from number to string. |
| Non-breaking | `GET /books` | response 200 field [].rating | New response field was added. |
| Non-breaking | `GET /books/{id}` | response 200 field rating | New response field was added. |
| Non-breaking | `GET /books/{id}/reviews` | operation | New endpoint was added. |
| Non-breaking | `POST /books` | response 201 field rating | New response field was added. |

## Selected tests

- `api-tests/authors.test.js`
- `api-tests/book-create.test.js`
- `api-tests/book-delete.test.js`
- `api-tests/book-get.test.js`
- `api-tests/books-list.test.js`

## Changed operations with no tests

- `GET /books/{id}/reviews`

## Test results

| Test file | Result |
| --- | --- |
| `api-tests/authors.test.js` | Failed |
| `api-tests/book-create.test.js` | Failed |
| `api-tests/book-delete.test.js` | Failed |
| `api-tests/book-get.test.js` | Passed |
| `api-tests/books-list.test.js` | Failed |

### Likely affected by

- `api-tests/authors.test.js`: `GET /authors`
- `api-tests/book-create.test.js`: `POST /books`
- `api-tests/book-delete.test.js`: `DELETE /books/{id}`
- `api-tests/books-list.test.js`: `GET /books`

## Decision needed

This release has 8 breaking changes. A person should approve it, or ask for the API change to be reworked, before release.
