# Sponsor Memo: Fridge to Feast

Juhi Vyas · December 14, 2026 · [Live app](https://fridge-to-feast-oguz.onrender.com) · [Product Page](https://building-with-ai-f26.github.io/jv1438-tiktokrecipes/)

## Decision: pause

I'm keeping Fridge to Feast live on free tiers and I'll keep using it myself, but I'm not building more for now.

## Why pause, not kill

It works, and I use it every week. I save my kitchen once, plan the week from what I have (or from a TikTok recipe), and shop from one list with exact amounts. My pod won Top Pod at Demo Day with it. That isn't a dead end, so I'm not killing it.

## Why pause, not continue

1. **It's too slow for a stranger, and the fix costs money I can't yet back with evidence.** On the free OpenRouter router, recipe ideas took 81 seconds on the live site. My eval took the grocery list from 24/27 to 26/27, but it also showed that the free router sometimes picks a tiny model that makes mistakes no prompt fixes. I have **not** evaluated a pinned paid model yet, so I can't honestly price "the model that's good enough." Quoting a cheap model my evals haven't tested would be a guess.
2. **I don't have proof that people outside class come back.** My testers were my pod and one outside reviewer. Their feedback shaped the product: portions instead of "Serves 4", grams and kg, saved recipes and a meal history. Weekly use by one person (me) isn't enough to justify paying for it.

## What the pause costs

- **Fixed:** $0/month. Render, Supabase and PostHog are all on free plans. The OpenRouter key has a $1/month hard cap with no auto top-up.
- **Variable:** $0 per completed plan today (free model), paid for in waiting time instead.
- **Already spent:** about 22–25 hours over 6 weeks, plus about $9 as my share of a Claude subscription.

## Risks while paused

- **Operational:** the free Render server sleeps after 15 minutes, so the first visit can take up to a minute. Supabase can pause a free project after a week without activity. My OpenRouter key expires on **February 7, 2027**, and the AI features stop then unless I renew it.
- **Security:** keys stay in Render's environment settings, never in the code or git history (checked Dec 7). Each visitor gets 20 AI requests a minute, and requests are capped at 3 MB.
- **Cost:** none while it stays on the free model. The $1 cap limits the worst case.

## What would make me continue

1. **Prove a model is good enough:** re-run my 10-case grocery eval on one or two pinned models (for example DeepSeek V4 Flash, under 1¢ for the whole run). Pick the cheapest one that scores at least 26/27 and answers in under 10 seconds. At the estimated ~$0.0003 per request, one week's plan (about 3 AI calls) would cost about 0.1¢, so 100 weekly users would cost about $0.40 a month. That's an estimate until the eval confirms the model.
2. **Prove people come back:** 5 people outside class planning a second week, measured in PostHog.

If both happen, the realistic needs are small: a paid model (pennies a month), Render's Starter plan (~$7/month) so the app doesn't sleep, and a domain (~$12/year). On top of that, an hour with a dietitian or an experienced meal prepper to check portion sizes and store-size amounts. That's the domain expertise the AI can't check for itself. I don't need a stakeholder meeting yet.
