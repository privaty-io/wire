import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// An invisible or look-alike character in source is written as an escape, never as itself.
// No editor shows a slip, so this reads the source of both languages.

const repository = new URL("../", import.meta.url);
const source = /\.(?:ts|js|go)$/u;
// A no-break space, an en dash, a minus sign, and the marks that take no room at all.
const slip = /[\u00A0\u2013\u2212\u200B-\u200F\u202A-\u202F\u2060\uFEFF]/u;

// The folders that hold Go, as the Go commands of `package.json` name them.
const goFolders = ["query/"];

function packageSources(): URL[] {
  return readdirSync(new URL("packages/", repository), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => new URL(`packages/${entry.name}/src/`, repository));
}

function slips(folder: URL): string[] {
  const entries = readdirSync(folder, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && source.test(entry.name))
    .filter((entry) => !entry.parentPath.includes("node_modules"))
    .flatMap((entry) => {
      const path = `${entry.parentPath}/${entry.name}`;
      const lines = readFileSync(path, "utf8").split("\n");
      return lines.flatMap((line, index) => {
        const found = slip.exec(line)?.[0].codePointAt(0);
        if (found === undefined) return [];
        const code = found.toString(16).toUpperCase().padStart(4, "0");
        return [`${path.slice(repository.pathname.length)}:${String(index + 1)} U+${code}`];
      });
    });
}

describe("the source of the repository", () => {
  it("writes every invisible and look-alike character as an escape", () => {
    const folders = [
      ...packageSources(),
      ...goFolders.map((folder) => new URL(folder, repository)),
      new URL("scripts/", repository),
    ];
    expect(folders.length).toBeGreaterThan(2);
    expect(folders.flatMap((folder) => slips(folder))).toEqual([]);
  });
});
