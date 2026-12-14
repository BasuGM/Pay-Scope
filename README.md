# PayScope

![Node.js 22](https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0F766E?logo=tailwindcss&logoColor=white)
![Apache ECharts 6](https://img.shields.io/badge/Apache_ECharts-6-A91B60?logo=apacheecharts&logoColor=white)
[![Next.js CI](https://github.com/BasuGM/Pay-Scope/actions/workflows/nextjs.yml/badge.svg)](https://github.com/BasuGM/Pay-Scope/actions/workflows/nextjs.yml)

**Your salary is more than a number.** PayScope is a set of compensation tools for a resident salaried person in India. The working calculation is the page.

- **Read a package.** Split CTC into cash, employer cost, tax, and regular monthly take-home.
- **Compare the tax treatment.** See the default regime beside opting out, or enter a manual annual tax.
- **Follow the money.** Compare offers, map a month of cash, sketch a career, and project a corpus. One sample profile feeds every tool.

![PayScope home page with the salary headline and a live take-home of the sample CTC](docs/images/hero.jpg)

**Home.** The landing page opens on a live Salary Explorer for the sample profile, then links each later stage back to the same figures.

## Quick start

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open [PayScope in development](http://127.0.0.1:3000). Build the static site and preview it with these commands.

```sh
npm run build
npm run serve
```

Open [the static preview](http://127.0.0.1:8080/). The build writes the site to `out/`. Use a static host with directory indexes for the trailing-slash routes. Charts and fonts are bundled. `next start` is not used for the exported site.

Set `NEXT_PUBLIC_BASE_PATH` on both the build and the preview when the site is served from a subpath. The value is read at build time and is not hardcoded to a repository name. Set `PAYSCOPE_PORT` to choose a different local preview port.

```sh
NEXT_PUBLIC_BASE_PATH=/Pay-Scope npm run build
NEXT_PUBLIC_BASE_PATH=/Pay-Scope npm run serve
```

Open [the project-site preview](http://127.0.0.1:8080/Pay-Scope/). For an origin-root export, omit the variable from both commands.

## Screens

![Salary Explorer with the CTC preset, component breakdown, and monthly take-home](docs/images/salary.jpg)

**Salary Explorer.** Enter an annual CTC or switch to explicit components. The preset discloses its ratios. Employer PF and the gratuity provision stay on the cost side, and unpaid variable pay stays unpaid.

![Tax Studio comparing default and opt-out tax, with bracket bars and a calculation trace](docs/images/tax.jpg)

**Tax Studio.** Compare the default regime with opting out on the same salary. Effective rate, marginal rate, cess, and the deduction trace stay next to the result. Applying a choice writes it back to the shared profile.

![Offer Compare table for a current package and a larger-city offer, with recurring savings](docs/images/compare.jpg)

**Offer Compare.** Place two or three packages side by side under the same tax assumptions. Each row is a difference by metric. A higher CTC is not ranked as the better offer.

![Money Flow Sankey from monthly income into spending, savings, and unallocated cash](docs/images/cashflow.jpg)

**Money Flow.** Start from regular monthly take-home, or override that income. Categories are spending or savings. Unallocated cash and a shortfall stay visible, and planned savings can be sent to Wealth.

![Career Simulator chart comparing a stay path with a path that includes switches](docs/images/career.jpg)

**Career Simulator.** Project gross compensation for 5 to 30 years. A promotion, a switch, or a break replaces that year's ordinary increment. The stay path drops scheduled switches and explicit switch events.

![Wealth Projection stacked chart of contributed principal and gain over twenty years](docs/images/wealth.jpg)

**Wealth Projection.** Compound a monthly contribution, with an optional yearly step-up. The chart splits principal from gain and states the corpus in today's prices. Taxes and fees are outside this model.

![Learn page explaining CTC, tax year, and progressive tax with engine-computed examples](docs/images/learn.jpg)

**Learn.** Short explanations use the same engines as the tools. The examples are computed, and each section links to the statutory sources or the related screen.

## How a figure is produced

Every screen reads one persisted profile. Engines run in the browser. A later stage does not reach back and change an earlier one.

```mermaid
flowchart LR
  profile["Sample or edited profile"]
  salary["Salary Explorer"]
  tax["Tax Studio"]
  offers["Offer Compare"]
  flow["Money Flow"]
  career["Career Simulator"]
  wealth["Wealth Projection"]
  learn["Learn"]

  profile --> salary
  profile --> tax
  profile --> offers
  profile --> career
  salary --> flow
  flow --> wealth
  tax --> learn
  salary --> learn
```

Salary, tax, and net pay move in one direction: compensation, then taxable income, then tax, then net.

```mermaid
flowchart TD
  draft["Compensation draft"] --> compensation["compensation.ts"]
  compensation --> gross["Gross salary"]
  gross --> taxable["taxable.ts"]
  taxable --> income["Total income"]
  income --> choice{"Tax treatment"}
  choice -->|"Default or opt-out"| slabs["tax.ts"]
  choice -->|Manual| entered["Entered annual tax"]
  slabs --> net["net.ts"]
  entered --> net
  net --> result["Take-home, allocation, and rates"]
```

The tax treatment follows the regime selected on the profile. Manual tax replaces the slab engine and stays labeled as manual.

```mermaid
flowchart TD
  salary["Salary used for tax"] --> regime{"Treatment"}
  regime -->|Default| std75["Standard deduction of ₹75,000"]
  std75 --> drop["Professional tax, section 123, and entered exemptions stay out"]
  drop --> s202["Section 202 slabs"]
  s202 --> rebateDefault["Section 156 rebate, with marginal relief"]
  regime -->|"Opt out"| std50["Standard deduction of ₹50,000"]
  std50 --> extras["Professional tax, section 123 up to ₹1,50,000, entered exemption"]
  extras --> oldSlabs["Under-60 opt-out slabs"]
  oldSlabs --> rebateOld["Section 156 rebate, without marginal relief"]
  rebateDefault --> tail["Surcharge, marginal relief, and 4% cess"]
  rebateOld --> tail
  tail --> rupee["Half-up to the nearest rupee"]
  regime -->|Manual| manual["Use the entered annual tax"]
  manual --> labeled["Show the result as manual"]
```

CTC is the employer's annual cost. Take-home uses expected cash, tax, and payroll deductions.

```mermaid
flowchart TD
  ctc["Annual CTC"] --> cash["Fixed cash: basic, HRA, other cash"]
  ctc --> variable["Variable bonus"]
  ctc --> employer["Employer PF, gratuity provision, other non-cash"]
  variable --> expected["Expected payout"]
  variable --> unpaid["Unpaid share"]
  cash --> gross["Gross salary"]
  expected --> gross
  perquisites["Taxable perquisites entered by you"] --> gross
  gross --> tax["Tax"]
  cash --> expectedCash["Expected cash"]
  expected --> expectedCash
  tax --> payroll["Employee PF, professional tax, other payroll"]
  expectedCash --> payroll
  payroll --> monthly["Regular monthly take-home"]
  employer --> cost["Remains an employer cost"]
```

A month of cash can become the contribution used by the wealth projection.

```mermaid
flowchart LR
  takeHome["Regular monthly take-home"] --> income["Monthly income"]
  override["Optional income override"] --> income
  income --> spend["Spending categories"]
  income --> save["Savings categories"]
  income --> remainder["Unallocated cash or a deficit"]
  save --> source{"Wealth contribution"}
  source -->|Linked| contribution["Planned savings"]
  source -->|Custom| own["Separate monthly figure"]
  own --> contribution
  contribution --> corpus["Nominal corpus, principal, gain, and real corpus"]
```

Each career year updates the rate before recording what was earned. A break records zero pay for that year and still lets the rate move.

```mermaid
flowchart TD
  start["Starting compensation"] --> year["This year"]
  year --> kind{"What happens"}
  kind -->|"Year 1"| opening["Keep the starting rate"]
  kind -->|Promotion| promotion["Apply the promotion and skip the ordinary increment"]
  kind -->|Switch| switch["Apply the switch and skip the ordinary increment"]
  kind -->|"Scheduled switch"| scheduled["Apply the switch increment"]
  kind -->|Otherwise| ordinary["Apply the ordinary increment"]
  opening --> earned{"Career break?"}
  promotion --> earned
  switch --> earned
  scheduled --> earned
  ordinary --> earned
  earned -->|Yes| zero["Earn nothing this year"]
  earned -->|No| pay["Earn the updated rate"]
  zero --> more{"Another year?"}
  pay --> more
  more -->|Yes| year
  more -->|No| paths["Keep the switching path beside the stay path"]
```

The page never sends the profile to a server. Persistence is local, and a blocked `localStorage` falls back to memory for the session.

```mermaid
flowchart TD
  input["Controls on the page"] --> store["Zustand profile"]
  store --> engines["Finance engines"]
  engines --> view["Figures, tables, and charts"]
  store --> disk["localStorage key payscope"]
  disk --> store
  disk -.->|"Unavailable"| memory["In-memory session"]
```

## Stack

| Area | Tools |
| --- | --- |
| Application | Next.js App Router, React, static export |
| Language and styling | TypeScript, Tailwind CSS, Cal Sans, Inter |
| Charts | Apache ECharts: Sankey, bar, and line |
| Profile | Zustand persist, Zod, browser local storage |
| Money model | Integer paise, Indian grouping, lakh and crore notation |
| Testing | ESLint, TypeScript, Vitest, Playwright |

Cal Sans and Inter ship under the [SIL Open Font License](public/licenses/cal-sans-OFL.txt). The Inter notice is in [public/licenses/inter-OFL.txt](public/licenses/inter-OFL.txt).

## Tax year 2026–27

Income from 1 April 2026 to 31 March 2027 under the Income-tax Act, 2025. This edition is for tax year 2026–27. Assessment year 2026–27 under the 1961 Act is the previous year's income.

Scope is an ordinary resident individual under 60 with salary income. There is no account. What you see is an estimate from the inputs on the page. Filing a return, employer TDS, and choosing investments stay outside the tools.

Sources, reviewed 14 December 2026:

- [Income-tax Act, 2025, as amended by the Finance Act, 2026](https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf) — sections 19, 123, 124, 156, 202, and 17(1)(h)
- [Memorandum explaining the Finance Bill, 2026](https://www.incometaxindia.gov.in/documents/81799/11848482/memo-2026.pdf) — opt-out slabs, surcharge, and Health and Education Cess
- [Threshold limits under the Income-tax Act](https://www.incometaxindia.gov.in/w/threshold-limits-under-income-tax-act)

The default regime uses section 202(1) slabs, a ₹75,000 standard deduction, and the section 156(2) rebate. Opting out uses the under-60 schedule, a ₹50,000 standard deduction, user-entered professional tax and section 123 deductions capped at ₹1,50,000, and the section 156(1) rebate with no marginal relief.

Amounts are integer paise, up to ₹100 crore. Income, slab tax, surcharge, and cess round half-up to the nearest rupee. Nearest-₹10 rounding from the 1961 Act was not found in the 2025 Act text reviewed, so it is not applied.

## Package preset

In preset mode, basic pay is 40% of CTC, HRA is 50% of basic, employer PF is 12% of basic up to the ₹15,000 monthly wage ceiling, and gratuity is 4.81% of basic. Those ratios are a disclosed package convention. Employee PF matches that preset until payroll figures are edited. Professional tax stays at zero because there is no national rate.

## Method notes

- Gross salary is expected cash plus taxable perquisites you enter. Employer PF, the gratuity provision, and other non-cash CTC costs stay out of that salary figure.
- Regular monthly take-home spreads annual tax over 12 months and leaves variable pay out. Expected annual net includes the expected variable payout.
- Offer savings subtract annual living costs from expected annual net. First-year savings also subtract the relocation amount you enter.
- Money Flow counts a category as spending or savings. Planned savings are separate from unallocated cash. A deficit appears when categories exceed income.
- Career results are gross compensation for the increments and events you enter. Inflation adjusts the earned series and the final rate.
- Wealth compounds monthly from the annual return, steps the contribution up at each year end, and divides the final corpus by cumulative inflation. An alternative path uses the return gap you set. The projection excludes taxes and fees.

## Limits

- Residents abroad, business income, special-rate income, and senior-citizen slabs are outside the engines.
- House rent exemption is a user-entered opt-out figure. Rent and salary do not produce it.
- Employer contributions under section 124, and the employee NPS deduction, are outside the model.
- Gratuity in CTC is an employer provision. The gratuity received on leaving is a separate amount.
- If employer PF alone exceeds ₹7,50,000, the tool warns and leaves the section 17(1)(h) perquisite for you to enter.
- Offer Compare reports differences. It does not choose a winner.

## Verification

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright serves only `out/` on loopback and checks the home page and each workspace route. Pass the same `NEXT_PUBLIC_BASE_PATH` used for the build when you want to exercise a subpath export.

## GitHub Actions and Pages

[Next.js CI](.github/workflows/nextjs.yml) runs lint, type checks, unit tests, the static build, and Chromium tests on pushes and pull requests to `main`. It verifies both an origin-root export and a `/Pay-Scope` project-path export.

[Deploy PayScope to Pages](.github/workflows/pages.yml) builds `out/` with GitHub Pages’ configured base path and deploys it through the `github-pages` environment. It runs on pushes to `main` and can also be run manually from that branch. The repository’s Pages source is **Settings → Pages → Build and deployment → Source → GitHub Actions**. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
