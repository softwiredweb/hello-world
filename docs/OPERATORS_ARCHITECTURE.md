# Softwired Operators — Architecture & Strategy

Status: Draft for confirmation — reconstructed from the founding materials
(Inbound Operator one-pager, May–June 2026 strategy sessions). Correct
anything here before we build against it.

## What an Operator is

An Operator is an AI employee for a service business. It is not a chatbot
and not a dashboard — it runs a specific business function end-to-end,
24/7, and only pulls the owner in when it matters. Positioning:
"AI operations for service businesses" (Softwired AI, Bellingham, WA).

## Strategy

1. **Productized services, not retainers.** Operators are sold as packaged
   products with defined scope, setup fee, and flat monthly rate — a
   deliberate break from the traditional agency retainer model.
2. **Done-with-you engagement.** Phased client path: discovery call → a
   simple, high-impact pilot (e.g. database reactivation proof-of-concept)
   to build trust → advanced AI automation. Educate the client on CRM
   foundations along the way.
3. **Land with the Inbound Operator.** First product runs inbound lead
   qualification end-to-end. Founder's Cohort go-to-market: limited to 5
   clients, $3,500 setup (standard $6,000–$8,000), $1,497/mo locked for
   24 months, 90-day pilot then month-to-month. Includes custom
   qualification logic, GHL integration, case-study collaboration.
4. **CRM as the substrate.** GHL-based CRM with usage-based (token-driven)
   pricing rather than seat/feature fees; tiers (Core / Pro / Scale) with
   free 30-day white-glove onboarding.

## Architecture

1. **Model-agnostic agentic core.** Backend LLMs must be swappable without
   changing the client-facing behavior. Client data stays protected and
   portable — never locked to one model vendor.
2. **Operator app = CLI agents + MCP.** Operators are built on command-line
   agent tooling (Claude Code) using Model Context Protocol servers to
   reach the tool layer: CRM (GHL), Search Atlas, comms channels, and
   future integrations.
3. **Event-driven execution.** The Operator wakes on CRM events (form,
   phone, chat), acts, and goes quiet. Inbound Operator loop:
   - **Capture** — lead lands in the CRM; Operator wakes.
   - **Qualify** — score against client-specific rules: fit, intent,
     budget, urgency.
   - **Route** — hot leads routed instantly with context; low-fit
     dismissed or nurtured.
   - **Touch** — first-touch SMS/email in under 60 seconds; owner alerted
     only when it matters.
4. **Ascent / Peak.** Operator development lives inside the Ascent
   system's "Peak" phase architecture — the future-proof development
   process for building and shipping new Operators repeatably.

## Target outcomes (Inbound Operator)

| Metric | Target |
| --- | --- |
| Speed-to-lead | < 60 seconds |
| Triage time recovered | ~70% |
| Availability | 24/7 |
| Leads contextualized | 100% |
