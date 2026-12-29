# Load Profit Checker

**[Try the demo](https://donalddlawrence.com/load-profit-checker.html)** — Estimate load break-even and target rates with your own assumptions, including deadhead miles.

![Load profit checker demo screenshot: sample offer and truck break-even, owner pay, target margin and deadhead effect.](docs/live-demo-screenshot-2026-12-22.jpg)

*Live demo screenshot: built-in illustrative example, not an actual load or income promise.*

A free one-page tool for owner-operators that answers one question before you book a load:

**What rate makes this load worth taking?**

Put in the loaded miles, the empty miles to get to the pickup, and what your truck costs to run per mile. The page shows:

- **Break-even** for this load: the total rate, and the rate per **loaded** mile, that covers the truck and your percent fees
- **Pays you too**: the rate that also covers what you want to take home (your floor)
- **Target**: the rate with your profit margin on top
- What the **deadhead** costs you, and how much it raises your break-even per loaded mile
- If you enter a broker's offer: a plain verdict (Good load, OK: pays you, thin margin, Covers the truck, not you, or Loses money), what's left after costs and your pay, and how much more to ask for

It runs entirely in the browser. Nothing is sent anywhere; your cost settings are kept in the browser's local storage so they're there next time.

## Why break-even per loaded mile

Brokers quote rates per loaded mile, but your truck burns money on every mile, empty ones included. A load at $2.00 a loaded mile with 120 miles of deadhead pays less per mile driven than it looks. This page spreads your cost over all the miles of the trip, then shows the rate you need per loaded mile so you can compare it straight to the offer.

## The math

With `op` = operating cost per mile, `pay` = your pay per mile, `fee` = percent fees, `margin` = profit margin, and total miles = loaded + deadhead:

| Rate | Per total mile | For this load |
|---|---|---|
| Break-even | `op / (1 - fee)` | per total mile x total miles |
| Pays you too | `(op + pay) / (1 - fee)` | per total mile x total miles |
| Target | `(op + pay) / (1 - fee - margin)` | per total mile x total miles |

Rate per loaded mile = rate for this load / loaded miles.

The optional quick estimate builds `op` from a normal month: fixed bills / monthly miles + diesel price / MPG + maintenance and other per mile.

These are the same formulas as the paid [Owner-Operator Cost Per Mile Calculator](https://dondavidlawrence.gumroad.com/l/cost-per-mile-calculator). The tests check this page against the five example loads in that workbook and get the same verdicts and the same dollars left over.

## Files

- `index.html`: the page and its styles
- `calc.js`: all the math, no dependencies, works in the browser and in Node
- `app.js`: reads the form, shows the results, saves your cost settings in the browser
- `tests/calc.test.js`: worked examples and the paid-workbook cross-check

## Run it

Open `index.html` in a browser. There is no build step.

Run the tests (Node 18 or later):

```bash
node --test
```

## Put it online with GitHub Pages

1. Push this folder to a public GitHub repository named `load-profit-checker`.
2. In the repository, open **Settings > Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, and save.
3. The page appears at `https://dondavidlawrence.github.io/load-profit-checker/` within a few minutes.

## Want to check more than one load?

This page checks one load at a time. The [Cost Per Mile Calculator](https://dondavidlawrence.gumroad.com/l/cost-per-mile-calculator) ($12, Excel and Google Sheets) builds your cost per mile from every bill line by line, checks up to 25 loads side by side, and shows what you need to gross each month.

---

A planning tool, not tax or financial advice. Income and self-employment taxes are not included.

Built by Don Lawrence, former owner of a small trucking company.

## Ownership and permissions

Project by Donald Lawrence. © 2026 Donald Lawrence, to the extent protected by applicable law. All rights reserved except as expressly licensed or otherwise permitted by law. Publicly available for portfolio review and exploration; sharing a link is welcome. There is no general license to reproduce, redistribute or commercialize protectable original material. Existing licenses, third-party terms, GitHub's terms and lawful uses remain unaffected. For reuse permissions or a commercial pilot, see [portfolio ownership and permissions](https://donalddlawrence.com/permissions.html).
