# Superseded case-study copy

Archived 2026-10-19 when the live copy (previously swapped in at runtime by
`js/flow-content-sync.js`) was written into the static HTML, so crawlers, no-JS visitors, and first
paint show the same words every visitor already saw. Nothing below was visible to JavaScript-enabled
visitors after the content refresh; it is kept here so no wording is lost. The full prior files are
also in git history at commit `abae940`.

Each entry shows the static text before the change and the text that replaced it.

## projects/agentic-knowledge-runtime.html

**Paragraph**

- Before: A multi-agent platform that turns scattered source material — web pages, video, code repositories, research feeds, social posts — into cited, fact-checked research artifacts.
- Now: I built this because a useful research answer needs more than a strong prompt. It needs source collection, retrieval, claim-level evidence, review, and a workflow that survives interruption.

**Section heading**

- Before: Proof & impact
- Now: What the implementation proves

**Section heading**

- Before: What it does
- Now: Why I built it

**Paragraph**

- Before: Most "AI research assistant" tools take a prompt and hallucinate an answer in one shot. This platform instead treats research as a pipeline with an auditable paper trail: every claim it publishes has to trace back to a specific chunk of a specific source document, and every output passes through an automated review stage before it's considered final.
- Now: A one-shot answer can look finished while the supporting evidence is weak or missing. I wanted every material claim to keep a path back to its source.

**Section heading**

- Before: Engineering discipline
- Now: What keeps it inspectable

**Paragraph**

- Before: This wasn't built as a weekend prototype. The repository has 92 commits, 98% of them authored solo, delivered through 14 phased, evidence-gated releases — each phase required passing acceptance tests before the next could start. It's deployed on Azure Container Apps behind a VPN-gated, fail-closed security posture, with 200+ automated tests currently passing and real (metered, capped) API usage in its live runs.
- Now: Source adapters, evidence relationships, durable workflows, evaluation, and repair all stay visible after the prose is generated.

## projects/mlops-solution-accelerator.html

**Paragraph**

- Before: An end-to-end Azure ML pipeline that automatically finds, tunes, and registers the best model for a dataset — classification, regression, or clustering — with no manual model selection.
- Now: I built one reusable pipeline instead of repeating the same training setup for every dataset. Configuration defines the job, and the data, comparisons, final check, and registered result stay connected.

**Section heading**

- Before: Proof & impact
- Now: What the implementation proves

**Section heading**

- Before: What it does
- Now: Why I built it

**Paragraph**

- Before: Feed it a dataset and a config file. It runs a tournament between hundreds of candidate model configurations, tunes the best one, evaluates it on held-out data, and registers the winner in Azure ML's model registry — the same decisions a data science team would make by hand, but systematic and reproducible.
- Now: A notebook can print a good score and still lose the settings and transformations that produced it. I wanted the path to the result to remain inspectable.

**Section heading**

- Before: Applied to telecom churn
- Now: Decisions that mattered

**Paragraph**

- Before: One of the platform's configs is built for telecom customer-churn prediction: dual-engine baselines, Boruta feature selection, SMOTE class-imbalance handling, and a 50-trial Optuna hyperparameter search — a direct application of the platform to a real churn-prediction problem.
- Now: The pipeline starts with configuration, runs fast baselines before a larger search, checks the selected result again, and records the run lineage.

## projects/my-seventh-meal.html

**Paragraph**

- Before: A confirmation-first nutrition product concept for South Asian home-cooked food. The architecture rejects the false precision of photo-only calorie estimates: multimodal AI identifies plausible components and uncertainty, users answer the smallest set of high-impact questions, and a deterministic nutrition service calculates a traceable range.
- Now: A photo can suggest what is on a plate. It cannot reveal every recipe choice, ingredient amount, or serving size. I designed the product around that gap instead of treating the first model answer as final.

**Section heading**

- Before: The product problem
- Now: What is proposed and what is not

**Section heading**

- Before: Proposed technical stack
- Now: Why I am working on it

## projects/where-it-happened.html

**Paragraph**

- Before: A mobile-first memory-map studio and storefront that turns a meaningful location into a personalized visual product. The implementation combines global place discovery, live map composition, shareable design state, browser-native commerce, export, and a checkout path that fails honestly when payments are not configured.
- Now: I built this to test how far a static site could go as a real product. One browser-owned design state drives the map, poster, saved draft, shared link, and cart snapshot.

**Section heading**

- Before: The product problem
- Now: What works today

**Section heading**

- Before: Interaction and performance decisions
- Now: Why I built it

**Section heading**

- Before: Skills demonstrated
- Now: Decisions that mattered
