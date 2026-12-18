// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const C = require(path.join(__dirname, "..", "calc.js"));
const paid = require("./fixtures/paid-sheet-example.json");

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("quick cost per mile matches the paid sheet's example", () => {
  const r = C.costPerMile(paid.costInputs);
  assert.ok(r.ok);
  close(r.fixed, 0.475);
  close(r.fuel, 3.75 / 6.5);
  close(r.total, paid.operatingCostPerMile);
});

test("rates per total mile match the paid sheet", () => {
  const r = C.checkLoad({ loadedMiles: 100, deadheadMiles: 0, costPerMile: paid.operatingCostPerMile,
    payPerMile: paid.payPerMile, feePct: paid.feePct, marginPct: paid.marginPct });
  close(r.breakEven.perTotalMile, paid.breakEvenPerTotalMile);
  close(r.withPay.perTotalMile, paid.lowestPerTotalMile);
  close(r.target.perTotalMile, paid.targetPerTotalMile);
});

for (const L of paid.loads) {
  test(`same verdict and money left as the paid sheet: ${L.name}`, () => {
    const r = C.checkLoad({ loadedMiles: L.loaded, deadheadMiles: L.deadhead, costPerMile: paid.operatingCostPerMile,
      payPerMile: paid.payPerMile, feePct: paid.feePct, marginPct: paid.marginPct, rate: L.rate });
    assert.equal(C.VERDICTS[r.offer.verdict], L.verdict);
    close(r.offer.afterPay, L.leftAfterCostsAndPay, 1e-6);
  });
}

test("worked example: deadhead raises break-even per loaded mile", () => {
  // 500 loaded + 100 empty, $2.00 a mile to run the truck, no fees, no pay.
  const r = C.checkLoad({ loadedMiles: 500, deadheadMiles: 100, costPerMile: 2 });
  close(r.breakEven.total, 1200);          // 600 miles x $2.00
  close(r.breakEven.perLoadedMile, 2.4);   // $1,200 / 500 loaded miles
  close(r.noDeadheadBreakEvenPerLoadedMile, 2);
  close(r.deadheadCost, 200);
  close(r.deadheadShare, 100 / 600);
});

test("worked example: fees, pay and margin", () => {
  // 400 loaded + 50 empty, $1.50 cost, $0.50 pay, 5% fees, 10% margin.
  const r = C.checkLoad({ loadedMiles: 400, deadheadMiles: 50, costPerMile: 1.5, payPerMile: 0.5,
    feePct: 5, marginPct: 10, rate: 1000 });
  close(r.breakEven.total, 450 * 1.5 / 0.95);   // 710.53
  close(r.withPay.total, 450 * 2 / 0.95);       // 947.37
  close(r.target.total, 450 * 2 / 0.85);        // 1058.82
  close(r.withPay.perLoadedMile, 900 / 0.95 / 400);
  assert.equal(r.offer.verdict, "thin");        // $1,000 is above $947.37, below $1,058.82
  close(r.offer.fees, 50);
  close(r.offer.afterCosts, 1000 - 50 - 675);   // 275 before your pay
  close(r.offer.afterPay, 275 - 225);           // 50 after your pay
  close(r.offer.shortOfTarget, 450 * 2 / 0.85 - 1000);
});

test("a rate exactly at break-even counts as covering the truck", () => {
  const r = C.checkLoad({ loadedMiles: 300, costPerMile: 2, payPerMile: 0.5, rate: 600 });
  assert.equal(r.offer.verdict, "truck");
  close(r.offer.afterCosts, 0);
});

test("no pay and no margin collapse to break-even", () => {
  const r = C.checkLoad({ loadedMiles: 300, deadheadMiles: 30, costPerMile: 1.8, rate: 700 });
  close(r.withPay.total, r.breakEven.total);
  close(r.target.total, r.breakEven.total);
  assert.equal(r.offer.verdict, "good");
});

test("inputs with $ , and % are read", () => {
  assert.equal(C.num("$1,250.50"), 1250.5);
  assert.equal(C.num("3%"), 3);
  assert.equal(C.num(""), 0);
  assert.equal(C.num("abc"), 0);
});

test("bad inputs give a plain message, not NaN", () => {
  assert.equal(C.checkLoad({ loadedMiles: 0, costPerMile: 2 }).ok, false);
  assert.equal(C.checkLoad({ loadedMiles: 100, costPerMile: 0 }).ok, false);
  assert.equal(C.checkLoad({ loadedMiles: 100, costPerMile: 2, feePct: 60, marginPct: 40 }).ok, false);
  assert.equal(C.checkLoad({ loadedMiles: 100, costPerMile: 2, feePct: 50 }).ok, false);
  assert.equal(C.costPerMile({ monthlyMiles: 0, mpg: 6 }).ok, false);
  assert.equal(C.costPerMile({ monthlyMiles: 9000, mpg: 0 }).ok, false);
});
