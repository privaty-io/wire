# Privaty Wire

What crosses the wire between a front end and an API, specified apart from
any language and implemented in TypeScript and in Go.

A format here is a document first. The document says what is sent, what is
valid and what it means, with fixtures that any implementation runs as they
are. The implementations follow it: a TypeScript package for the browser
and for a server written in TypeScript, and a Go package for an API written
in Go.

This file is the tracker: what the repository holds, what was decided, the
order of the work and how far it is.

## Contents

- [The pieces](#the-pieces)
- [Where we are](#where-we-are)
- [Documents](#documents)
- [Decisions](#decisions)
- [Open questions](#open-questions)
- [Build progress](#build-progress)

## The pieces

| Piece          | What it is                                                                                        | TypeScript                                                                   | Go                       |
| -------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------ |
| **Query**      | Filtering, sorting and paging as plain data: a definition, the wire format, validation, execution | `@privaty/wire-query`, and `@privaty/wire-query-drizzle`, which is specified | `query`, to be specified |
| **Validation** | Rules for what a form sends, said once and held in both languages                                 | To be specified                                                              | To be specified          |

The user interface for a query (the filter bar, the query state of a list)
is no part of this repository. It is `@privaty/ui-query`, in the
[UI repository](https://github.com/privaty-io/ui), built on the TypeScript
package here.

## Where we are

| #   | Step                                                                                                                                                                                             | Status                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| 0   | The repository: its tooling for both languages, the query engine and its specs moved from the UI repository, CI and the release                                                                  | Built 2026-12-17, see [progress](#build-progress) |
| 1   | A first release, `0.1.0`. Then `@privaty/ui-query` takes the engine from here, the UI repository drops its copy, and `@privaty/query` is taken off npm, or deprecated where the registry refuses | Not started                                       |
| 2   | The spec of the Go side of query: definitions, validation, the SQL builder and its dialects, the generated TypeScript definition                                                                 | Not started                                       |
| 3   | Go: definitions and validation, held to `validation.json`                                                                                                                                        | Not started                                       |
| 4   | Go: the SQL builder for Postgres and SQLite, held to `semantics.json` on a real database of each                                                                                                 | Not started                                       |
| 5   | A TypeScript definition generated from a Go one                                                                                                                                                  | Not started                                       |
| 6   | The drizzle converter, `@privaty/wire-query-drizzle`, for a server written in TypeScript                                                                                                         | Specified, see [query](query/converters.md)       |
| 7   | Validation across the two languages: its spec first                                                                                                                                              | Not started                                       |

## Documents

| Document                                           | What it holds                                                                                 | Status   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------- |
| [query/README.md](query/README.md)                 | The query engine: scope, public surface, catalogue, decisions                                 | Approved |
| [query/wire-format.md](query/wire-format.md)       | The JSON format of a query, version 1, in language-neutral terms. Stands alone                | Approved |
| [query/definition.md](query/definition.md)         | The TypeScript side: fields, definitions, limits, the types of a query value, `validateQuery` | Approved |
| [query/converters.md](query/converters.md)         | The converter contract, the drizzle converter and the array converter                         | Approved |
| [query/ui-integration.md](query/ui-integration.md) | What a user interface reads from a definition, and the helpers for building query values      | Approved |

The four documents of the query engine were written and approved in the UI
repository (2026-12-02), where its TypeScript side was first built.

## Decisions

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W1  | **One repository for both languages, named `wire`.** The wire format is the product, and its implementations are held to one set of fixtures in one place. `go.mod` is at the root, so the module is `github.com/privaty-io/wire` and one tag is the version of everything. A Go package is named for what it does (`query`), never `wire`: that name means Google's dependency injection to a Go developer.                                                                                                                                                                                          |
| W2  | **The npm packages are `@privaty/wire-*`**, as the UI family's are `@privaty/ui-*`: `ui-` is what is seen, `wire-` what is sent. `@privaty/wire-query` is what `@privaty/query` was. `@privaty/ui-query` keeps its name and its place: it is user interface.                                                                                                                                                                                                                                                                                                                                          |
| W3  | **Everything here is released together, at one version, on a cycle of its own.** One tag `v<version>` is the version of every npm package of this repository and of the Go module, by the same script and workflow as the UI repository has. The line starts at `0.1.0` and has nothing to do with the versions of the UI family, which takes these packages as any project does. Before `1.0.0` a change that breaks a project is a new minor version; `1.0.0` waits for the Go side to pass the fixtures. The version of the wire format (1) is the format's own, and stands in every fixture file. |
| W4  | **The history starts here.** The engine came from the UI repository as it stood at `v1.0.0-alpha.1` there (commit `4a19788`), without that repository's commits, which mix the engine with the family. The copy there is frozen and goes in step 1.                                                                                                                                                                                                                                                                                                                                                   |
| W5  | **Query first.** Validation across languages comes after a spec of its own, which has to say what it adds over what a Go API has already: its structs, the OpenAPI document made from them, and the types generated from that.                                                                                                                                                                                                                                                                                                                                                                        |
| W6  | **The Go SQL builder depends on no driver and no ORM.** It takes a validated query and the columns its fields are bound to, and gives SQL text and arguments, which `database/sql`, pgx and generated query code all take. Postgres and SQLite are the first dialects. The format stays neutral: another database is another dialect, and an ORM an adapter in a package of its own.                                                                                                                                                                                                                  |
| W7  | **A definition is written once in a project.** A project that is SvelteKit alone writes it in TypeScript, where the browser and the server share it. A project with a Go API writes it in Go, and its own generate step writes the TypeScript definition from that, typed as a hand-written one is. Metadata sent at run time stays possible, without the types.                                                                                                                                                                                                                                      |
| W8  | **The fixtures have one copy**, in the TypeScript package that publishes them. The Go tests read it from there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| W9  | **Go comes before the drizzle converter.** The query spec called that converter the first thing to build in the engine's own project. The usual backend of the projects that use this is a Go API, so its validation and its SQL builder are the main road, and the drizzle converter follows.                                                                                                                                                                                                                                                                                                        |
| W10 | **A fixture case has a name of its own within its suite** (2026-12-17). The Go harness found five names used twice in `validation.json` on its first run: the text operators on a string field, once with a percent sign in the text and once without. A failure in another language is read by the name alone, so the first five say what sets them apart, and both languages now fail on a name that is used twice.                                                                                                                                                                                 |
| W11 | **The drizzle converter is a package of its own, `@privaty/wire-query-drizzle`** (2026-12-17). The query spec had it as an entry of the engine's package, and its move as an open question of the converters (QY11), leaning yes. As a package, `drizzle-orm` is a peer of that package alone and no optional peer of the engine, and the databases it is tested on stay out of the engine's tests.                                                                                                                                                                                                   |

## Open questions

| #   | Question                                                                                                                                  | Leaning                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| WQ2 | Do the Go tests of a project that uses the module need the fixtures, embedded in a Go package?                                            | Not for using the module. To settle in the spec of the Go side.           |
| WQ3 | Where does the spec of the Go side stand: a document beside the TypeScript one in `query/`, or the Go doc comments with a short document? | A document, `query/go.md`, written before the code as every spec here is. |

WQ1, whether the drizzle converter is a package of its own, is settled
([W11](#decisions)). The open questions of the query engine itself (QY1 to QY3) are in
[its spec](query/README.md#open-questions).

## Build progress

| Step | What was built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Status           |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 0    | The repository. The tooling of the UI repository without what a user interface needs: pnpm with the release age, turbo, oxfmt, type-aware oxlint, Vitest in Node, and Go beside them, in the same five gates. `@privaty/wire-query`, which is `@privaty/query` under its new name, with its 916 tests and its two fixture files; the wire format's document is now published with it. The Go module with the package `query`, which so far holds the harness that reads both fixture files and holds them to their form. A check that installs the packed package into a project outside the workspace. CI, and the release script and publish workflow. | Built 2026-12-17 |
