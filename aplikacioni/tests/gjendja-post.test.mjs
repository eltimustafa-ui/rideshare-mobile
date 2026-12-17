import assert from "node:assert/strict";
import test from "node:test";
import { postGjendja } from "../src/lib/gjendja-post.ts";

function setup({ sessionId = "driver-7", ownerId = "driver-7", transactionRows = [] } = {}) {
  let transactionCount = 0;
  const statements = [];
  const sql = Object.assign(
    (strings, ...values) => {
      const text = strings.join("");
      statements.push({ text, values });
      if (text.includes("SELECT shofer_id FROM udhetimet")) {
        return Promise.resolve([{ shofer_id: ownerId }]);
      }
      if (text.includes("WITH kandida AS MATERIALIZED")) {
        return Promise.resolve([]);
      }
      assert.fail(`Pyetje SQL e papritur: ${text}`);
    },
    {
      transaction: async () => {
        transactionCount += 1;
        return [transactionRows];
      },
    },
  );
  const dependencies = {
    getSession: async () => ({ user: { id: sessionId, name: "Dritoni" } }),
    getSql: () => sql,
  };
  const context = { params: Promise.resolve({ id: "U7" }) };
  const request = new Request("http://localhost/api/udhetimet/U7/gjendja", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ veprim: "prano", kerkesaId: "2" }),
  });

  return {
    call: () => postGjendja(request, context, dependencies),
    statements,
    transactionCount: () => transactionCount,
  };
}

test("pranimi i vlefshem kthen sukses pas konfirmimit nga transaksioni", async () => {
  const scenario = setup({
    transactionRows: [{ kerkesa_id: "2", njoftim_id: "9" }],
  });

  const response = await scenario.call();

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ruajtur: true, status: "pranuar" });
  assert.equal(scenario.transactionCount(), 1);
  const acceptanceQuery = scenario.statements.find(({ text }) =>
    text.includes("WITH kandida AS MATERIALIZED"),
  ).text;
  assert.match(acceptanceQuery, /SET vende = u\.vende - 1/);
});

test("vendi i fundit i zene kthen konflikt pa pranuar kerkesen", async () => {
  const scenario = setup({ transactionRows: [] });

  const response = await scenario.call();

  assert.equal(response.status, 409);
  assert.equal(scenario.transactionCount(), 1);
  const acceptanceQuery = scenario.statements.find(({ text }) =>
    text.includes("WITH kandida AS MATERIALIZED"),
  ).text;
  assert.match(acceptanceQuery, /u\.vende > 0/);
  assert.match(acceptanceQuery, /k\.status = 'nepritje'/);
});

test("shoferi tjeter refuzohet para transaksionit", async () => {
  const scenario = setup({ sessionId: "driver-9", ownerId: "driver-7" });

  const response = await scenario.call();

  assert.equal(response.status, 403);
  assert.equal(scenario.transactionCount(), 0);
});
