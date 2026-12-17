# Working on Privaty Wire

Conventions for anyone, human or agent, changing this repository. The specs
in `specs/` say what is being built and why; this file is about how to
change things.

## Flow

- The specs come first. `specs/README.md` is the tracker: the decisions, the
  build order, and what is built so far. Read a piece's spec before building
  it, and build what it says.
- Where building shows a spec to be wrong or unclear, correct the spec in the
  same change as the code and note the correction in that spec's Decisions.
  When a piece passes every gate, set its status in the tracker and in its
  catalogue.
- A wire format is the product, and its document is its one definition
  (`specs/query/wire-format.md`). An implementation follows the document.
  Where the two differ the implementation is wrong, or the document is
  corrected first, and then every implementation.
- pnpm only, for everything that is no Go. Versions used by more than one
  manifest live in the catalog in `pnpm-workspace.yaml`. A release has to be
  seven days old before it can be installed; do not lower
  `minimumReleaseAge` to get a newer one. The family's own packages
  (`@privaty/*`) are exempt from it (`minimumReleaseAgeExclude`).
- npm refuses to run inside this workspace (`devEngines`), and so does
  whatever calls it (`npx`).
- TypeScript stays on 6 while the projects that take these packages are on
  it.
- Before calling anything done run `pnpm fmt`, `pnpm lint`, `pnpm check`,
  `pnpm test` and `pnpm build`. Each of the first four runs both languages.
  The build ends with publint for each package.
- Every package has a README, and so has the repository. It says what a
  project needs to use the package, and the spec stays the reference. An
  example there is type-checked before it is written down. A change to a
  public name changes the README in the same change.
- A script of the repository's own is in `scripts/`: TypeScript that Node
  runs as it stands, type-checked by `pnpm check` and linted by `pnpm lint`
  from the root.

## Layout

- One repository holds both languages. `go.mod` is at the root: the module
  is `github.com/privaty-io/wire`, and a tag `v<version>` is its version as
  it is the version of every npm package.
- A Go package is a folder at the root, named for what it does (`query`).
  No package is named `wire`.
- The Go commands of `package.json` and of the workflows name the folders
  that hold Go (`./query/...`), never `./...`: that pattern walks into
  `node_modules`. A new folder with Go in it is added to each of them, and
  to `goFolders` in `scripts/characters.test.ts`.
- The TypeScript packages are in `packages/`, and are named
  `@privaty/wire-*`.
- `@privaty/wire-query` imports valibot and its own files, and nothing
  else: no package of the UI family, no database engine, no Node API and no
  DOM. `boundaries.test.ts` reads its imports.
- The Go package `query` imports the standard library alone. What needs a
  driver or another module is a package of its own.
- Packages import each other by name, never by path. `oxlint.config.ts`
  refuses a path.
- The conformance fixtures are in `packages/wire-query/fixtures`, and are
  published with that package. There is one copy: the Go tests read it from
  there.

## TypeScript

- Comments explain how to use or extend something, or warn about something
  that will bite. They do not describe what the code visibly does. When in
  doubt, leave the comment out.
- Formatting is oxfmt at its defaults, for code, for JSON and for the
  specs. Do not add style options.
- Linting is type-aware oxlint; correctness findings fail `pnpm lint` and the
  rest warn. A run with warnings still exits with 0: read the `Found` line
  of every package. Fix a finding in the code first. A rule goes to `off` in
  `oxlint.config.ts` only when a library's types leave no way to satisfy it,
  with a comment saying which. The gate is no warnings, not only no errors.
- The lint has limits: 300 lines to a file, 50 to a function, one class to
  a file, and no `await` in a loop.
- A package's public surface is its entry points in `package.json`. Folders
  under `src` are internal and free to move. Exports are named, and
  relative imports end in `.js`.
- Library code runs in a browser, on a server and in a worker. It uses the
  language alone; the Node types in a package's `tsconfig.json` are there
  for its tests.
- An invisible or look-alike character in source (a no-break space, a
  direction mark, U+2212, an en dash) is written as `\uXXXX` with upper-case
  hex, never as the character. `scripts/characters.test.ts` reads the
  source of both languages for one, and fails on it.
- An index that may be missing is read with `.at()`, whose type says so.
  `list[index]` claims the element is there.
- A `switch` over a union names every member and has no `default`, and
  what the last members share is returned after it. The lint refuses a
  `default` there, and a path of the function that returns nothing.
- A plain copy that keeps its type is `structuredClone`. `JSON.parse`
  gives `any`, and the lint refuses the assertion that would follow.
- A specific generic type is rarely assignable to the same type of its
  constraint (`ValidatedQuery<F>` to `ValidatedQuery<Fields>`): what takes
  any of them takes the `any` erasure, which has a name of its own
  (`AnyValidatedQuery`) and one lint exemption where it is declared.
- A package with no framework in it is compiled for a server only where
  the application says so. Inside a workspace its entry is TypeScript that
  Node cannot load alone; the published package is JavaScript.

## Go

- Formatting is `gofmt`, and `go vet` is the lint. Both run from the
  scripts of `package.json`, so `pnpm fmt` and `pnpm lint` cover them.
- An exported name has a comment that begins with the name.
- A test goes through the fixtures as a table, one subtest for each case,
  named by its suite and its case: a failure reads as a sentence.

## Tests

- A TypeScript test is a `*.test.ts` file and runs in Node, from the one
  config at the root. Every test must assert. Helpers shared by tests are
  `*.fixture.ts` files. Tests and fixtures are kept out of the published
  package by the build and by `files` in `package.json`.
- The conformance fixtures are JSON that every implementation runs as it
  stands. Their expectations are written by hand from the wire format,
  never taken from what an implementation answers. A case has a name of its
  own within its suite, and says what it shows.
- A new rule is tried with the rule taken out: its test has to fail then. A
  test written after its rule is run both ways before it is believed.
- Vitest runs what does not type-check. `pnpm check` comes before a failure
  is believed.
- The lint limits hold for tests: 50 lines to a function, which every
  `describe` callback is, and 300 to a file. Cases go through `it.for`.
- A type is tested with `expectTypeOf`. `toEqualTypeOf` fails on a union
  behind `NoInfer`; assert such a type with `toExtend` in both directions.
- What a type says of an error (`Type 'boolean' is not assignable…`) is
  the widened type: a literal `true` reads as `boolean` there. A probe of
  what was inferred compares types, and reads no message.
- A function whose call is written where a type is expected (`field`
  inside `defineQuery({…})`) has the type parameters no argument sets
  inferred from that expected type. A type test declares such a value both
  ways, apart and in place.
- A `where` a test declares apart from its call is typed
  (`WhereInput<ProductFields>`). Alone, its literals widen, and the call
  refuses it.
- `@ts-expect-error` covers the line after it. The formatter wraps a long
  call, and the error then stands two lines down: the call that is to fail
  is kept short enough for one line.
- By code unit every lower-case letter comes after the upper-case ones:
  `brioche` is the last name of an ascending order and the first of a
  descending one. An expected order is worked out from that, not from the
  alphabet.
- A script that takes a rule out to see its test fail reads both streams of
  Vitest. The failures are on the second.
- A script that edits a file the formatter has been over matches short
  strings or goes by line. A long exact string no longer matches once its
  line has been wrapped.

## Checks

- `pnpm packed` packs the packages as a publish does, installs the tarballs
  into `scripts/consumer`, copied out of the repository, type-checks that
  project and runs it with Node. Inside the workspace a package is its
  source: nothing else shows a file the tarball lacks or an entry point
  that leads nowhere. A new package or a new entry point is imported there.
  The project is no part of the workspace and is kept out of the lint.
- The workflows are in `.github/workflows`: `ci.yml` runs the gates and
  that check on every push, and `publish.yml` publishes a tag.

## Commits

- The message is a single subject line, `<scope>: <what changed>`, where the
  scope is `project`, a package name or a Go package. No body, no trailers,
  no co-author lines.
- Do not commit or push unless asked. The maintainer commits and releases.
  Say "ready to push" when an increment has passed every gate, and not
  before.

## Releases

- Everything is released together, at one version. `pnpm release <version>`
  on `main` runs the gates, writes the version into every manifest, commits
  and tags `v<version>`. Pushing the tag is what publishes: `publish.yml`
  runs the gates again and publishes to npm by trusted publishing, with no
  token. The Go module needs no publishing: the tag is its version.
- The versions are this repository's own, and start at `0.1.0`. Before
  `1.0.0` a change that breaks a project is a new minor version: a caret
  range holds a project to one minor there. The version of the wire format
  is another thing, and changes only with the format.
- A version with a suffix (`0.2.0-beta.1`) goes under npm's `next` tag,
  and any other becomes `latest`.
- A package that has never been on npm cannot come through the workflow:
  trusted publishing is set up for a package that exists. Its first version
  is published by hand, and its trusted publisher is set at npmjs.com
  before the tag is pushed.
- npm lists a version a few minutes after the publish has ended. A package
  that is not there at once is not missing.
- A script that writes a manifest replaces the line it means. A manifest
  that is parsed and written again is no longer formatted as `pnpm
  fmt:check` wants it.
