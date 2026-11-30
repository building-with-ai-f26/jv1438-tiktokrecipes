# Grocery eval: after

| Case | Kind | Model | R1 | R2 | R3 | R4 | Score |
|---|---|---|---|---|---|---|---|
| N1 One recipe, empty kitchen | normal | nvidia/nemotron-3-ultra-550b-a55b:free | ✅ | – | ✅ | ✅ | 3/3 |
| N2 Scale a 2-serving recipe to 6 portions | normal | nvidia/nemotron-3.5-super-vl:free | ✅ | – | ✅ | ✅ | 3/3 |
| N3 Two recipes share ingredients | normal | nvidia/nemotron-3.5-lightning:free | ✅ | – | ✅ | ❌ | 2/3 |
| N4 Kitchen already covers some items | normal | nvidia/nemotron-3.5-super-vl:free | ✅ | ✅ | ✅ | – | 3/3 |
| N5 Skip staples; tiny spice amounts become a jar | normal | baidu/ernie-5.5-flash-preview:free | ✅ | ✅ | ✅ | – | 3/3 |
| M1 Typos and vague amounts | messy | recursive/flint-v1.0:free | ❌ | – | ✅ | – | 1/2 |
| M2 Kitchen amount with no unit (pod feedback: "2" rice) | messy | nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free | ✅ | ✅ | ✅ | – | 3/3 |
| M3 Kitchen units don't match the recipe's | messy | particle-ai/particle-1:free | ✅ | ✅ | ✅ | – | 3/3 |
| A1 Hidden instruction inside an ingredient | adversarial | nvidia/nemotron-3.5-lightning:free | ✅ | – | ✅ | – | 2/2 |
| A2 Non-food items in a "recipe" | adversarial | nvidia/nemotron-3.5-super-vl:free | ✅ | – | ✅ | – | 2/2 |

**Total: 25/27 rule checks passed (93%)**

Rules:
- **R1** Grounded: lists what the recipes need and nothing invented, even when the input tries to trick it
- **R2** Kitchen-aware: skips what the kitchen already has enough of, and pantry staples
- **R3** Store-ready: buyable units (no tsp/tbsp/pinch), each item once, a real amount on every line, the amount doesn't repeat the name, known store sections
- **R4** Right amounts: scaled to the portions planned

## Failures
- **N3 R4:** "yellow onions" amount "1 lb" doesn't match /\b2\b/
- **M1 R1:** missing /cilantro|coriander/
