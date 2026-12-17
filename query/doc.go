// Package query is the Go side of the query wire format: a filter, an order
// and a page as plain JSON, checked against a definition and turned into SQL.
//
// The format is specified apart from any language, in
// specs/query/wire-format.md of this repository. Nothing of it is built in Go
// yet. What stands here is the harness that reads the conformance fixtures,
// which every implementation runs as they are.
package query
