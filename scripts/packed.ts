// The packages as a project gets them: packed as a publish packs them, installed with their
// peers into a project that stands outside the workspace, type-checked there against the
// published types, and run by Node. Inside the workspace a package is its source, so nothing
// else shows a file the tarball lacks or an entry point that leads nowhere.
// The project is `consumer`, beside this file. It takes the newest of its other dependencies
// that the release age allows, as a new project does.
// usage: node scripts/packed.ts
// `PACKED_KEEP=1` leaves the folder where it is, and says where.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const consumer = fileURLToPath(new URL("consumer/", import.meta.url));
const room = mkdtempSync(join(tmpdir(), "privaty-wire-packed-"));

// What an install leaves behind, where the project was tried in its place.
const left = /node_modules/u;

/** Runs a command and gives what it printed, and whether it ended well. */
function run(command: string, parameters: string[], cwd: string): { ok: boolean; said: string } {
  const done = spawnSync(command, parameters, { cwd, encoding: "utf8" });
  const said = `${done.stdout}${done.stderr}${done.error?.message ?? ""}`.trim();
  return { ok: done.status === 0, said };
}

/** The first step that fails, with the end of what it printed, or nothing. */
function failure(): string | undefined {
  const packed = join(room, "packed");
  const app = join(room, "app");
  const pack = run(
    "pnpm",
    ["--filter", "./packages/*", "pack", "--pack-destination", packed],
    root,
  );
  if (!pack.ok) return `the packages do not pack\n${pack.said.slice(-1500)}`;
  const tarballs = readdirSync(packed)
    .filter((name) => name.endsWith(".tgz"))
    .map((name) => join(packed, name));
  cpSync(consumer, app, { recursive: true, filter: (source) => !left.test(source) });
  const steps: [string, string[]][] = [
    ["they do not install into a project of their own", ["add", "--save-dev", ...tarballs]],
    ["the project does not type-check against the published types", ["check"]],
    ["the project does not run", ["start"]],
  ];
  for (const [what, parameters] of steps) {
    const step = run("pnpm", parameters, app);
    if (!step.ok) return `${what}\n${step.said.slice(-1500)}`;
    if (parameters.at(0) === "start") console.log(step.said);
  }
  return undefined;
}

const failed = failure();
if (process.env.PACKED_KEEP === "1") console.log(`kept ${room}`);
else rmSync(room, { recursive: true, force: true });
if (failed === undefined) console.log("the packed packages work in a project of their own");
else {
  console.log(`FAIL ${failed}`);
  process.exitCode = 1;
}
