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

  function readNonnegative(i, fields) {
    var values = {};
    for (var key in fields) {
      var raw = i[key];
      var label = fields[key];
      if (raw == null || (typeof raw === "string" && raw.trim() === "")) {
        values[key] = 0;
        continue;
      }
      var clean = typeof raw === "string" ? raw.trim().replace(/[$,%\s]/g, "") : raw;
      var n = typeof clean === "number" ? clean :
        typeof clean === "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(clean) ? Number(clean) : NaN;
      if (!Number.isFinite(n)) return { ok: false, field: key, error: label + " must be a valid number." };
      if (n < 0) return { ok: false, field: key, error: label + " cannot be negative." };
      values[key] = n === 0 ? 0 : n;
    }
    return { ok: true, values: values };
  }

  // Quick operating cost per mile from a normal month.
  function costPerMile(e) {
    var parsed = readNonnegative(e, { monthlyMiles: "Miles in a normal month", monthlyFixed: "Fixed bills per month",
      dieselPrice: "Diesel price per gallon", mpg: "Miles per gallon", otherPerMile: "Maintenance, tires and other per mile" });
    if (!parsed.ok) return parsed;
    var v = parsed.values, miles = v.monthlyMiles, mpg = v.mpg;
    if (miles <= 0) return { ok: false, field: "monthlyMiles", error: "Enter the miles you drive in a normal month." };
    if (mpg <= 0) return { ok: false, field: "mpg", error: "Enter your average miles per gallon." };
    var fixed = v.monthlyFixed / miles;
    var fuel = v.dieselPrice / mpg;
    var other = v.otherPerMile;
    return { ok: true, fixed: fixed, fuel: fuel, other: other, total: fixed + fuel + other };
  }

  // One load. Inputs: loadedMiles, deadheadMiles, costPerMile, payPerMile,
  // feePct and marginPct as percents (3 means 3%), rate (optional, total $ offered).
  function checkLoad(i) {
    var parsed = readNonnegative(i, { loadedMiles: "Loaded miles", deadheadMiles: "Empty miles to pick up",
      rate: "Rate offered", costPerMile: "Cost per mile", payPerMile: "Your pay per mile",
      feePct: "Percent fees", marginPct: "Profit margin" });
    if (!parsed.ok) return parsed;
    var v = parsed.values, loaded = v.loadedMiles, dead = v.deadheadMiles, op = v.costPerMile;
    var pay = v.payPerMile, fee = v.feePct / 100, margin = v.marginPct / 100, rate = v.rate;

    if (loaded <= 0) return { ok: false, field: "loadedMiles", error: "Enter the loaded miles for this load." };
    if (op <= 0) return { ok: false, field: "costPerMile", error: "Enter your cost per mile." };
    if (fee >= 0.5) return { ok: false, field: "feePct", error: "Percent fees must be at least 0 and less than 50." };
    if (fee + margin >= 1) return { ok: false, field: "marginPct", error: "Fees plus profit margin must be under 100%." };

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
