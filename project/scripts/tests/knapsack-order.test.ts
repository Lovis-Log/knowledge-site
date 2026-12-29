import assert from "node:assert/strict";
import { test } from "node:test";
import { comparePasses, pack, type Job } from "../../components/interactive/scenes/knapsack-order-model";
const jobs = [[2,3],[3,4],[4,5],[5,6]].map(([weight,value],i) => ({id:"ABCD"[i],weight,value}));

function brute(capacity: number, items: Job[]) {
  return Math.max(...Array.from({length: 2 ** items.length}, (_, mask) => {
    const subset = items.filter((_, i) => mask & (1 << i));
    return subset.reduce((s, j) => s + j.weight, 0) <= capacity ? subset.reduce((s, j) => s + j.value, 0) : 0;
  }));
}

test("every visible cell comes from the right pass, including overwritten ties", () => {
  for (let j = 3; j <= 8; j++) {
    const [down, up] = comparePasses(j, jobs.slice(0, 2));
    for (const step of [down, up]) {
      for (const [k,value] of step.rowAfter.entries()) {
        const copies = step === down ? Number(k >= j) : k <= j ? Math.floor(k / 3) : 0;
        assert.equal(value, brute(k, [jobs[0], ...Array(copies).fill(jobs[1])]));
      }
      assert.equal(step.from, j - 3);
      assert.equal(step.readRound, step === up && j >= 6 ? "current" : "previous");
      assert.equal(step.after, Math.max(step.before, step.candidate));
      assert.equal(step.selectedIds.join(""), j < 5 ? "B" : step === down || j === 5 ? "AB" : j === 8 ? "ABB" : "BB");
    }
  }
  const tie = pack(2, [{id:"Z",weight:1,value:0}], "ascending").rounds[0][1];
  assert.equal(tie.readRound, "current");
  assert.deepEqual(tie.selectedIds, []);
});

test("independent rows, identity, reset, zero capacity, overload and exact fit", () => {
  const same = [6,5,5].map((weight,i) => ({weight, value:i ? 45 : 60, id:String(i)}));
  assert.deepEqual(pack(10, same).selected[10], ["1","2"]);
  assert.deepEqual(pack(8, jobs).selected[8], ["B","D"]);
  for (const items of [jobs, same, [], [jobs[0], {...jobs[0],id:"copy"}]]) {
    for (let n = 0; n <= 12; n++) {
      let previous = Array(n + 1).fill(0);
      for (const {weight, value} of items) previous = previous.map((v, k) => k < weight ? v : Math.max(v, previous[k-weight]+value));
      assert.deepEqual(pack(n, items).values, previous);
      assert.equal(previous[n], brute(n, items));
    }
  }
  assert.throws(() => pack(10000, jobs), RangeError);
});
