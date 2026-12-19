# The buyer's shortlist: a fixed, repeated web panel

The historical archives record what happens to a ranking when its measurement rules change. A separate panel asks what happens when the **buyer** names a product in an otherwise open request. The response is one first choice. Being named in the question, being cited and being selected are different events.

## Reading the data

[questions.py](questions.py) regenerates the exact English wording via `design(False)`. Each key in [web_choices.csv](results/web_choices.csv) joins to one prompt. Run `python web_panel.py` for an offline check against [the published summary](results/web_summary.json). The ledger contains coded outcomes, not the reviewers' private keys or raw conversations.

| Column | Meaning |
|---|---|
| uid | Lookup key for category, need, naming condition, wording and repeat |
| session, position | Four questions per fresh context, numbered 1–4 within context |
| bundle | Fixed combination of four questions, repeated in the same positions across three sessions |
| date | Local date (UTC+8) of the saved response file |
| state, pick | One first choice, several coequal choices, none or unclear; named product only for a single choice |
| mismatch | Independent review flagged a clearly off-topic or misaligned answer |
| stable | Whether ordinary independent, identically distributed runs within bundle were retained as a working model for precision |
| citations, linked | Distinct cited URLs in the answer, and the subset associated with the first choice. Association does not verify a feature claim. |

## The measurement

For each of six purchasing needs in each category, we vary whether the buyer mentions neither product, A only, B only or both. Each prompt explicitly allows alternatives. When both are mentioned, three needs per category list A first and three list B first. This controls aggregate order balance; it does not identify an order effect within a need.

| Category | A | B |
|---|---|---|
| CRM | HubSpot | Pipedrive |
| Project management | Asana | ClickUp |
| Video meetings | Zoom | Microsoft Teams |
| SEO research | Ahrefs | Semrush |

The four prompts in a session come from four different categories. A fresh Codex research agent receives that one packet with no parent conversation, searches separately for each request and writes one answer and its sources per request. The service does not expose a locked search index or a verifiable model snapshot. Different sessions can encounter the same underlying sources. The panel measures this workflow, with its particular neighboring questions and positions, not an isolated consumer chat.

The primary contrast averages the change in each product's selection rate when it is named, balancing whether the other product is also named. Let A and B denote the corresponding choice indicators. Score each answer by condition:

| Neither | A only | B only | Both |
|---|---|---|---|
| −(A+B) | A−B | B−A | A+B |

The mean score H is the mean of the 144 session means. Each product has twelve named and twelve unnamed opportunities in a scenario. Equivalently H is one quarter of the sum of two changes: (a) the A-minus-B lead under A only versus B only and (b) their combined share under both versus neither. A third product contributes zero. A complete answer with no unique pick also scores zero. An unclassifiable choice is an interval: [−1,0], [−1,1], [−1,1] or [0,1] in column order. Average endpoints with all original weights intact. Repeat after treating mismatches as unclassifiable.

For fixed bundles and independent sessions with stable within-bundle distributions, sum the 48 sample variances of three four-question means and divide by 3 × 48². This estimates variance of H and allows arbitrary dependence inside a session. A normal interval using 1.96 standard errors is approximate. Report each round separately; do not use that interval after a known common service change or dependence between sessions. A zero variance estimate only indicates agreement in these repeats.

## Secondary comparisons

Two additional diagnostics were chosen during collection, after reviewing the dates and the first batch's product vocabulary. Zoom Meetings and Zoom Workplace map to Zoom, while Zoom Webinars is a distinct named application. We also recalculate the overall contrast merging Zoom Webinars into Zoom. Separately, we set aside every bundle started on December 12, including its later repeats. The remainder gives a mean signed score for a reduced set of bundles, not a balanced factorial estimate or an estimate of calendar time effects.

Each need and naming condition has three repetitions per wording. For within-wording disagreement use all six same-wording unordered pairs across the two wordings. For cross-wording disagreement use the nine mixed pairs. The excess is the second proportion minus the first. Distinct alternatives remain distinct. We count a strict lead reversal only if the A-minus-B differences under the two single-brand conditions have opposite signs. A tie in either condition is its own case. We also recompute H excluding each need in turn.

The 64 pilot answers tested the workflow only. The main schedule and scoring were frozen locally before collecting the main panel, not registered externally. Two fresh readers receive independently shuffled answers and URLs without prompts or condition labels. A third reads disputed records. The answer itself may reveal a cue. Another check compares the response to the underlying need. The research agents generating and reviewing the material share a platform, so agreement is a reproducibility check rather than independent human validation.
