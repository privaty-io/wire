// What a project does with the published package, by every entry it has. Node runs this as it
// stands, so the package is loaded as Node loads it, with no bundler in between.
import { existsSync } from "node:fs";
import {
  defineQuery,
  describeQuery,
  deserializeQuery,
  field,
  numberOperators,
  scalar,
  serializeQuery,
  validateQuery,
  type QueryInput,
} from "@privaty/wire-query";
import { arrayQuery } from "@privaty/wire-query/array";
import semantics from "@privaty/wire-query/fixtures/semantics.json" with { type: "json" };
import validation from "@privaty/wire-query/fixtures/validation.json" with { type: "json" };

const productQuery = defineQuery(
  {
    name: field({ kind: "string" }),
    price: field({ kind: "number", operators: numberOperators }),
    category: field({ kind: "string", allowedValues: ["cheese", "wine"], operators: scalar }),
  },
  { defaultLimit: 25 },
);

const products = [
  { id: 1, name: "Brie", price: 40, category: "cheese" },
  { id: 2, name: "Comt\u00E9", price: 90, category: "cheese" },
  { id: 3, name: "Chablis", price: 120, category: "wine" },
];

const failures: string[] = [];
function check(what: string, ok: boolean): void {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
}

const asked: QueryInput<typeof productQuery.fields> = {
  where: { category: { eq: "cheese" }, price: { gte: 50 } },
  orderBy: [{ field: "price", direction: "desc" }],
};
const checked = validateQuery(productQuery, asked);
check("a query that fits its definition is valid", checked.valid);
if (checked.valid) {
  const { rows, total } = arrayQuery(productQuery).apply(products, checked.query);
  check("the array converter answers it", total === 1 && rows.at(0)?.id === 2);
  const text = serializeQuery(checked.query);
  check("its text reads back as valid", deserializeQuery(describeQuery(productQuery), text).valid);
}
const refused = validateQuery(productQuery, { where: { name: { gte: "b" } } });
check("an operator that was not granted is refused", !refused.valid);

const count = (file: { suites: { cases: unknown[] }[] }): number =>
  file.suites.reduce((sum, suite) => sum + suite.cases.length, 0);
check("the validation fixtures come with the package", count(validation) === 193);
check("the semantics fixtures come with the package", count(semantics) === 66);

const home = new URL("../node_modules/@privaty/wire-query/", import.meta.url);
check("the wire format's document comes with it", existsSync(new URL("wire-format.md", home)));
check(
  "no test and no fixture of the source does",
  !existsSync(new URL("dist/entry.test.js", home)),
);

if (failures.length > 0) process.exitCode = 1;
