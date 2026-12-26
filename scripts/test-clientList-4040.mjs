import assert from "node:assert/strict";
import test from "node:test";
import { clientSortOptions, filterClients, openProjectOptions } from "../app/workspace/clientList.ts";

const clients = Object.freeze([
  { id: "a", name: "Zulu", updated_at: "2026-05-01T00:30:00+02:00", tag: "example" },
  { id: "b", name: "alpha", updated_at: "2026-04-30T23:00:00Z" },
  { id: "c", name: "Bravo", updated_at: null },
  { id: "d", name: "Delta", updated_at: "invalid" },
  { id: "e", name: "Echo" },
].map(Object.freeze));

const projects = Object.freeze([
  { client_id: "a", status: "completed" },
  { client_id: "a", status: "active" },
  { client_id: "a", status: "active" },
  { client_id: "b", status: "archived" },
  { client_id: "d", status: "active" },
  { client_id: null, status: "active" },
  { client_id: "c" },
  { status: "active" },
].map(Object.freeze));

const ids = rows => rows.map(row => row.id);

test("UI options match the supported values", () => {
  assert.deepEqual(clientSortOptions.map(o => o.value), ["recent", "oldest", "az", "za"]);
  assert.deepEqual(openProjectOptions.map(o => o.value), ["any", "yes", "no"]);
});

test("date sorts use instants and place all undated clients last by name", () => {
  assert.deepEqual(ids(filterClients(clients, projects, "recent", "any")), ["b", "a", "c", "d", "e"]);
  assert.deepEqual(ids(filterClients(clients, projects, "oldest", "any")), ["a", "b", "c", "d", "e"]);
});

test("name sorts are case insensitive and preserve client objects without sorting the input", () => {
  const result = filterClients(clients, projects, "az", "any");
  assert.notEqual(result, clients);
  assert.equal(result.at(-1), clients[0]);
  assert.deepEqual(ids(result), ["b", "c", "d", "e", "a"]);
  assert.deepEqual(ids(filterClients(clients, projects, "za", "any")), ["a", "e", "d", "c", "b"]);
});

test("only active projects count; multiple matches do not duplicate clients", () => {
  assert.deepEqual(ids(filterClients(clients, projects, "az", "yes")), ["d", "a"]);
  assert.deepEqual(ids(filterClients(clients, projects, "za", "no")), ["e", "c", "b"]);
  assert.deepEqual(filterClients(clients, [], "recent", "yes"), []);
  assert.deepEqual(filterClients([], projects, "recent", "no"), []);
});

test("equal dates and names have a stable ID tie-break independent of input order", () => {
  const rows = ["2", "1"].map(id => ({ id, name: "Same", updated_at: "2026-01-01" }));
  for (const { value } of clientSortOptions) {
    assert.deepEqual(ids(filterClients(rows, [], value, "any")), ["1", "2"]);
  }
});
