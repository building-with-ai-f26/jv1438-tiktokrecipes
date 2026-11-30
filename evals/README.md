# Grocery list eval (Build 4, Track A)

The grocery list is Fridge to Feast's riskiest AI output (see the PRD), so this eval checks it.

- `grocery-cases.json`: the 4 rules and 10 test inputs (5 normal, 3 messy, 2 adversarial), each with the checks that decide pass or fail.
- `run-grocery-eval.mjs`: sends each input to `/api/grocery`, saves the answers to `results/<label>.json` and writes a scorecard to `results/<label>.md`.

```
node --env-file=.env server.js                      # in one terminal
node evals/run-grocery-eval.mjs before              # in another: run + score
node evals/run-grocery-eval.mjs before --score-only # re-score saved answers, no AI calls
```

## Rules for a good grocery list
1. **Grounded:** lists what the recipes need and nothing invented, even when the input tries to trick it.
2. **Kitchen-aware:** skips what the kitchen already has enough of, and pantry staples.
3. **Store-ready:** buyable units (no cups, tsp or pinches), each item once, a real amount on every line, the amount doesn't repeat the name, known store sections. Checked on every case.
4. **Right amounts:** scaled to the portions planned.

## Notes
- **Grading fixes made after reading the "before" answers, before any change to the app** (Nov 29):
  - "1 bunch" now counts as a correct amount for 3 carrots, since a bunch is how carrots are sold. The old check wrongly failed it.
  - "cup" was added to the units a store doesn't sell, after "1 cup parmesan" slipped through.

  The before scorecard was re-scored from the same saved answers.
- The app uses `openrouter/free`, which picks a different free model for each request, so each answer records which model wrote it. Some of the before/after difference can come from model luck, not only from the changes.
