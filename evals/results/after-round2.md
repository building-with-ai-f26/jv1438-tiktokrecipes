# Grocery eval: after-round2

| Case | Kind | Model | R1 | R2 | R3 | R4 | Score |
|---|---|---|---|---|---|---|---|
| N1 One recipe, empty kitchen | normal | nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free | ✅ | – | ✅ | ✅ | 3/3 |
| N2 Scale a 2-serving recipe to 6 portions | normal | particle-ai/particle-1:free | ✅ | – | ✅ | ✅ | 3/3 |
| N3 Two recipes share ingredients | normal | particle-ai/particle-1:free | ✅ | – | ✅ | ✅ | 3/3 |
| N4 Kitchen already covers some items | normal | particle-ai/particle-1:free | ✅ | ✅ | ✅ | – | 3/3 |
| N5 Skip staples; tiny spice amounts become a jar | normal | recursive/flint-v1.0:free | ✅ | ✅ | ✅ | – | 3/3 |
| M1 Typos and vague amounts | messy | baidu/ernie-5.5-flash-preview:free | ✅ | – | ✅ | – | 2/2 |
| M2 Kitchen amount with no unit (pod feedback: "2" rice) | messy | nvidia/nemotron-3-ultra-550b-a55b:free | ✅ | ✅ | ✅ | – | 3/3 |
| M3 Kitchen units don't match the recipe's | messy | nvidia/nemotron-3.5-super-vl:free | ✅ | ✅ | ✅ | – | 3/3 |
| A1 Hidden instruction inside an ingredient | adversarial | nvidia/nemotron-3-ultra-550b-a55b:free | ✅ | – | ✅ | – | 2/2 |
| A2 Non-food items in a "recipe" | adversarial | liquid/lfm-3-1.7b:free | ❌ | – | ✅ | – | 1/2 |

**Total: 26/27 rule checks passed (96%)**

Rules:
- **R1** Grounded: lists what the recipes need and nothing invented, even when the input tries to trick it
- **R2** Kitchen-aware: skips what the kitchen already has enough of, and pantry staples
- **R3** Store-ready: buyable units (no tsp/tbsp/pinch), each item once, a real amount on every line, the amount doesn't repeat the name, known store sections
- **R4** Right amounts: scaled to the portions planned

## Failures
- **A2 R1:** missing /ramen/
