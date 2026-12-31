(function () {
  "use strict";
  var C = window.LoadCalc;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "load-profit-checker:v1";

  var money0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  var money2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  function usd(n) { return money0.format(Math.round(n)); }
  function perMi(n) { return money2.format(n) + "/mi"; }
  function cents(n) { return money2.format(n); }
  function pct(n) { return Math.round(n * 100) + "%"; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var saved = document.querySelectorAll("[data-save]");

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "{}");
      saved.forEach(function (el) { if (s[el.id] != null) el.value = s[el.id]; });
    } catch (e) { /* private mode: nothing saved */ }
  }
  function save() {
    try {
      var s = {};
      saved.forEach(function (el) { if (el.value !== "") s[el.id] = el.value; });
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) { /* ignore */ }
  }

  function row(label, sub, lvl, key) {
    return '<tr' + (key ? ' class="key"' : "") + '><td>' + label + (sub ? "<small>" + sub + "</small>" : "") +
      "</td><td>" + usd(lvl.total) + "</td><td>" + cents(lvl.perLoadedMile) + "</td><td>" + cents(lvl.perTotalMile) + "</td></tr>";
  }

  var loadFields = { loadedMiles: "loaded", deadheadMiles: "deadhead", rate: "rate", costPerMile: "cpm",
    payPerMile: "pay", feePct: "fee", marginPct: "margin" };
  var estimateFields = { monthlyMiles: "eMiles", monthlyFixed: "eFixed", dieselPrice: "eDiesel", mpg: "eMpg", otherPerMile: "eOther" };
  function clearInvalid(fields) {
    Object.keys(fields).forEach(function (key) {
      var el = $(fields[key]); el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby");
    });
  }
  function markInvalid(fields, key, messageId) {
    if (!fields[key]) return;
    var el = $(fields[key]);
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", messageId);
  }
  function render() {
    var box = $("results");
    clearInvalid(loadFields);
    var hasAny = Object.keys(loadFields).some(function (key) { return $(loadFields[key]).value.trim() !== ""; });
    var r = C.checkLoad({
      loadedMiles: $("loaded").value, deadheadMiles: $("deadhead").value, rate: $("rate").value,
      costPerMile: $("cpm").value, payPerMile: $("pay").value, feePct: $("fee").value, marginPct: $("margin").value
    });
    var h = "<h2>Rates for this load</h2>";
    if (!r.ok) {
      box.innerHTML = h + (hasAny ? '<p id="load-error" class="error">' + esc(r.error) + "</p>"
        : '<p class="empty">Enter the loaded miles and your cost per mile to see the rates.</p>');
      if (hasAny) markInvalid(loadFields, r.field, "load-error");
      return;
    }

    var floor = r.hasPay ? r.withPay : r.breakEven;
    h += '<p class="answer">Take it at <strong>' + usd(floor.total) + "</strong> or more, which is <strong>" +
      cents(floor.perLoadedMile) + "</strong> a loaded mile" +
      (r.hasPay ? ". That covers the truck, fees and your pay." : ". That covers the truck and fees, with nothing left for you.") + "</p>";

    h += "<table><thead><tr><th></th><th>Total rate</th><th>Per loaded mile</th><th>Per total mile</th></tr></thead><tbody>";
    h += row("Break-even", "Covers the truck and fees, $0 for you", r.breakEven, !r.hasPay);
    if (r.hasPay) h += row("Pays you too", "Your floor for this load", r.withPay, true);
    if (r.hasMargin) h += row("Target", "Adds your profit margin", r.target, false);
    h += "</tbody></table>";

    if (r.deadheadMiles > 0) {
      h += '<p class="note">The ' + int.format(r.deadheadMiles) + " empty miles are " + pct(r.deadheadShare) +
        " of this trip and cost about " + usd(r.deadheadCost) + " to run. With no deadhead, break-even would be " +
        cents(r.noDeadheadBreakEvenPerLoadedMile) + " a loaded mile instead of " + cents(r.breakEven.perLoadedMile) + ".</p>";
    } else {
      h += '<p class="note">No deadhead entered, so loaded and total miles are the same. Add the empty miles to the pickup to see what they cost you.</p>';
    }

    var o = r.offer;
    if (o) {
      var label = C.VERDICTS[o.verdict];
      h += '<div class="verdict v-' + o.verdict + '"><h3>' + esc(label) + "</h3>";
      h += "<p>" + usd(o.rate) + " is " + cents(o.perLoadedMile) + " a loaded mile (" + cents(o.perTotalMile) + " over all miles).</p>";
      var feeText = o.fees > 0 ? "After truck costs, fuel included, and " + usd(o.fees) + " in fees" : "After truck costs, fuel included";
      if (o.afterCosts >= 0) {
        h += "<p>" + feeText + ", about " + usd(o.afterCosts) + " is left before you pay yourself.";
      } else {
        h += "<p>" + feeText + ", you'd be " + usd(-o.afterCosts) + " in the hole before paying yourself.";
      }
      if (r.hasPay && o.afterCosts >= 0) {
        if (o.afterPay >= 0) h += " After your pay, " + usd(o.afterPay) + " is left.";
      }
      h += "</p>";
      if (o.verdict === "loses") h += "<p>Ask for at least " + usd(r.breakEven.total) + " just to cover the truck" + (r.hasPay ? ", or " + usd(r.withPay.total) + " to pay you too." : ".") + "</p>";
      else if (o.verdict === "truck") h += "<p>Ask for " + usd(o.shortOfWithPay) + " more to reach your floor of " + usd(r.withPay.total) + ".</p>";
      else if (o.verdict === "thin" && r.hasMargin) h += "<p>" + usd(o.shortOfTarget) + " more would reach your target of " + usd(r.target.total) + ".</p>";
      h += "</div>";
    }
    box.innerHTML = h;
  }

  function renderEstimate() {
    clearInvalid(estimateFields);
    var e = C.costPerMile({ monthlyMiles: $("eMiles").value, monthlyFixed: $("eFixed").value,
      dieselPrice: $("eDiesel").value, mpg: $("eMpg").value, otherPerMile: $("eOther").value });
    var any = ["eMiles", "eFixed", "eDiesel", "eMpg", "eOther"].some(function (id) { return $(id).value !== ""; });
    $("estOut").classList.toggle("error", any && !e.ok);
    if (!any) { $("estOut").textContent = ""; return null; }
    if (!e.ok) { $("estOut").textContent = e.error; markInvalid(estimateFields, e.field, "estOut"); return null; }
    $("estOut").textContent = "About " + perMi(e.total) + ": fixed " + perMi(e.fixed) + ", fuel " + perMi(e.fuel) + ", other " + perMi(e.other) + ".";
    return e;
  }

  document.getElementById("f").addEventListener("input", function (ev) {
    if (ev.target.hasAttribute("data-save")) save();
    if (ev.target.id.charAt(0) === "e") renderEstimate();
    render();
  });

  $("useEst").addEventListener("click", function () {
    var e = renderEstimate();
    if (e) { $("cpm").value = e.total.toFixed(3); save(); render(); }
  });

  $("example").addEventListener("click", function () {
    var ex = { loaded: 915, deadhead: 120, rate: 2100, cpm: 1.342, pay: 0.60, fee: 3, margin: 10,
      eMiles: 10000, eFixed: 4750, eDiesel: 3.75, eMpg: 6.5, eOther: 0.29 };
    Object.keys(ex).forEach(function (k) { $(k).value = ex[k]; });
    save(); renderEstimate(); render();
  });

  $("clear").addEventListener("click", function () {
    document.querySelectorAll("#f input").forEach(function (el) { el.value = ""; });
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    renderEstimate(); render();
  });

  load();
  if ($("eMiles").value) { $("est").open = true; renderEstimate(); }
  render();
})();
