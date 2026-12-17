package query

import (
	"encoding/json"
	"os"
	"testing"
)

// The fixtures are published with the TypeScript package, and are read from
// there: one copy, which both implementations run.
const fixtures = "../packages/wire-query/fixtures/"

// The version of the wire format these fixtures are written for.
const wireFormatVersion = 1

type fixtureFile struct {
	About   string         `json:"about"`
	Version int            `json:"version"`
	Suites  []fixtureSuite `json:"suites"`
}

type fixtureSuite struct {
	Name       string            `json:"name"`
	Definition json.RawMessage   `json:"definition"`
	Rows       []json.RawMessage `json:"rows"`
	Cases      []fixtureCase     `json:"cases"`
}

// A case of either file. A validation case says whether its query is valid,
// and where it is not, the code and the path of its one defect. A semantics
// case says which rows its query returns, by id and in order.
type fixtureCase struct {
	Name  string          `json:"name"`
	Query json.RawMessage `json:"query"`
	Text  *string         `json:"text"`
	Valid *bool           `json:"valid"`
	Code  string          `json:"code"`
	Path  []any           `json:"path"`
	IDs   *[]int          `json:"ids"`
}

func readFixtures(t *testing.T, name string) fixtureFile {
	t.Helper()
	text, err := os.ReadFile(fixtures + name)
	if err != nil {
		t.Fatalf("reading %s: %v", name, err)
	}
	var file fixtureFile
	if err := json.Unmarshal(text, &file); err != nil {
		t.Fatalf("parsing %s: %v", name, err)
	}
	if file.Version != wireFormatVersion {
		t.Fatalf("%s is for version %d of the wire format, not %d", name, file.Version, wireFormatVersion)
	}
	return file
}

// Every case of a file, with a name that says its suite, and the count.
func eachCase(t *testing.T, file fixtureFile, check func(t *testing.T, suite fixtureSuite, given fixtureCase)) int {
	t.Helper()
	count := 0
	for _, suite := range file.Suites {
		if len(suite.Definition) == 0 {
			t.Errorf("suite %q has no definition", suite.Name)
		}
		seen := map[string]bool{}
		for _, given := range suite.Cases {
			count++
			if given.Name == "" || seen[given.Name] {
				t.Errorf("suite %q: a case needs a name of its own, got %q", suite.Name, given.Name)
			}
			seen[given.Name] = true
			t.Run(suite.Name+": "+given.Name, func(t *testing.T) {
				check(t, suite, given)
			})
		}
	}
	return count
}

func TestValidationFixtures(t *testing.T) {
	file := readFixtures(t, "validation.json")
	count := eachCase(t, file, func(t *testing.T, _ fixtureSuite, given fixtureCase) {
		if given.Valid == nil {
			t.Fatal("the case does not say whether its query is valid")
		}
		if len(given.Query) == 0 && given.Text == nil {
			t.Error("the case has neither a query nor a text")
		}
		if *given.Valid && (given.Code != "" || given.Path != nil) {
			t.Error("a valid case names no defect")
		}
		if !*given.Valid && (given.Code == "" || given.Path == nil) {
			t.Error("an invalid case names the code and the path of its defect")
		}
	})
	if count != 193 {
		t.Errorf("validation.json holds %d cases, and the specification counts 193", count)
	}
}

func TestSemanticsFixtures(t *testing.T) {
	file := readFixtures(t, "semantics.json")
	count := eachCase(t, file, func(t *testing.T, suite fixtureSuite, given fixtureCase) {
		if len(suite.Rows) == 0 {
			t.Fatal("the suite has no rows to answer from")
		}
		if len(given.Query) == 0 {
			t.Error("the case has no query")
		}
		if given.IDs == nil {
			t.Fatal("the case does not say which rows it returns")
		}
		if len(*given.IDs) > len(suite.Rows) {
			t.Errorf("the case returns %d rows of %d", len(*given.IDs), len(suite.Rows))
		}
	})
	if count != 66 {
		t.Errorf("semantics.json holds %d cases, and the specification counts 66", count)
	}
}
