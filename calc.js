// Load profit checker math. No dependencies, runs in the browser and in Node.
// The formulas match the paid Cost Per Mile Calculator workbook:
//   break-even rate per total mile = operating cost per mile / (1 - percent fees)
//   lowest rate to accept          = (operating cost + your pay per mile) / (1 - percent fees)
//   target rate                    = (operating cost + your pay per mile) / (1 - percent fees - margin)
// "Per total mile" counts loaded and deadhead miles. This tool turns each rate into
// a total dollar amount for one load and a rate per LOADED mile, the way brokers quote.
(function (root) {
  "use strict";

  function num(v) {
    var n = typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(/[$,%\s]/g, ""));
    return isFinite(n) ? n : 0;
  }

  // Quick operating cost per mile from a normal month.
  function costPerMile(e) {
    var miles = num(e.monthlyMiles);
    var mpg = num(e.mpg);
    if (miles <= 0) return { ok: false, error: "Enter the miles you drive in a normal month." };
    if (mpg <= 0) return { ok: false, error: "Enter your average miles per gallon." };
    var fixed = num(e.monthlyFixed) / miles;
    var fuel = num(e.dieselPrice) / mpg;
    var other = num(e.otherPerMile);
    return { ok: true, fixed: fixed, fuel: fuel, other: other, total: fixed + fuel + other };
  }

  // One load. Inputs: loadedMiles, deadheadMiles, costPerMile, payPerMile,
  // feePct and marginPct as percents (3 means 3%), rate (optional, total $ offered).
  function checkLoad(i) {
    var loaded = num(i.loadedMiles);
    var dead = Math.max(0, num(i.deadheadMiles));
    var op = num(i.costPerMile);
    var pay = Math.max(0, num(i.payPerMile));
    var fee = num(i.feePct) / 100;
    var margin = Math.max(0, num(i.marginPct)) / 100;
    var rate = num(i.rate);

    if (loaded <= 0) return { ok: false, error: "Enter the loaded miles for this load." };
    if (op <= 0) return { ok: false, error: "Enter your cost per mile." };
    if (fee < 0 || fee >= 0.5) return { ok: false, error: "Percent fees should be between 0 and 50." };
    if (fee + margin >= 1) return { ok: false, error: "Fees plus profit margin must be under 100%." };

    var total = loaded + dead;
    function level(perTotalMile) {
      var dollars = perTotalMile * total;
      return { perTotalMile: perTotalMile, total: dollars, perLoadedMile: dollars / loaded };
    }

    var breakEven = level(op / (1 - fee));
    var withPay = level((op + pay) / (1 - fee));
    var target = level((op + pay) / (1 - fee - margin));

    // What deadhead does to the break-even per loaded mile.
    var noDeadheadBreakEven = op / (1 - fee);           // per loaded mile if every mile were paid
    var deadheadCost = dead * op;                        // truck cost of the empty miles

    var out = {
      ok: true,
      loadedMiles: loaded,
      deadheadMiles: dead,
      totalMiles: total,
      deadheadShare: dead / total,
      breakEven: breakEven,
      withPay: withPay,
      target: target,
      hasPay: pay > 0,
      hasMargin: margin > 0,
      deadheadCost: deadheadCost,
      noDeadheadBreakEvenPerLoadedMile: noDeadheadBreakEven
    };

    if (rate > 0) {
      var fees = rate * fee;
      var truckCost = total * op;
      var afterCosts = rate - fees - truckCost;          // left for you before your pay
      var afterPay = afterCosts - total * pay;           // left after your pay too
      var verdict;
      // Same order and wording as the paid sheet's Load Check tab.
      if (rate >= target.total - 0.005) verdict = "good";
      else if (rate >= withPay.total - 0.005) verdict = "thin";
      else if (rate >= breakEven.total - 0.005) verdict = "truck";
      else verdict = "loses";
      out.offer = {
        rate: rate,
        perLoadedMile: rate / loaded,
        perTotalMile: rate / total,
        fees: fees,
        truckCost: truckCost,
        afterCosts: afterCosts,
        afterPay: afterPay,
        verdict: verdict,
        shortOfBreakEven: Math.max(0, breakEven.total - rate),
        shortOfWithPay: Math.max(0, withPay.total - rate),
        shortOfTarget: Math.max(0, target.total - rate)
      };
    }
    return out;
  }

  var VERDICTS = {
    good: "Good load",
    thin: "OK: pays you, thin margin",
    truck: "Covers the truck, not you",
    loses: "Loses money"
  };

  var api = { num: num, costPerMile: costPerMile, checkLoad: checkLoad, VERDICTS: VERDICTS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LoadCalc = api;
})(this);
