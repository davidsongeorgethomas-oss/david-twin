---
title: Geotab service desk automations
url: https://davidsongeorgethomas.com/#work
repo: https://github.com/davidsongeorgethomas-oss/portfolio/tree/main/automation/geotab
type: project
slug: geotab-automations
---

## What it is

As an IT Support Specialist intern at Geotab (September 2025 to May 2026), I built several automations that turned recurring service desk work, like equipment requests, device offboarding and asset records, into scheduled or one-command jobs. They connected Jira, ManageEngine, ITAM and BigQuery through REST APIs, reduced manual ticket handling and improved SLA adherence. The source code is published in my portfolio repo. Colleagues' names and account IDs are replaced with placeholders, and no credentials are in the files. It was written for Geotab's internal environment, so it won't run anywhere else as is; it's published to show how the automations were designed.

## ManageEngine toolkit

A Python command-line toolkit I built so device work in ManageEngine takes one command instead of clicking through three consoles. It wraps the ManageEngine Endpoint Central API, the ManageEngine MDM API and the IT asset management (ITAM) API.

Its main command, delete-by-email, handles offboarding end to end: it finds every device a leaver has in MDM and ITAM, then wipes each one (corporate wipe or factory reset, with the right wipe reason detected per device), removes it from Endpoint Central and unassigns the asset. It runs as a dry run by default, so nothing changes until you add --execute, and it reports each system's result separately so a partial failure is obvious.

It can also run PowerShell on a managed Windows machine through the Endpoint Central API, batching all commands into one deployment (about 30 seconds instead of 2 to 3 minutes), and run a compliance check that confirms required security agents such as CrowdStrike, Duo and osquery, cross-checked with BigQuery. It uses OAuth 2.0 with automatic token refresh and a local device cache built with parallel workers.

## Peripheral and monitor ticket automations

I built the peripheral automation platform as an agentic Python workflow with GIA CLI. Two scheduled scripts process equipment request tickets in Jira Service Management every 5 minutes on weekdays and resolve them without manual handling. I also tracked resolution trends and SLA compliance, automated follow-up emails through a Gmail service account, and documented the workflow in the knowledge base.

The peripheral automation finds new requests for keyboards, mice, headsets and similar items, skips items that aren't ordered through the vendor, checks the requester is eligible (using BigQuery), assigns the ticket to the next teammate in a round-robin rotation, posts a comment explaining how to order from the vendor (SHI), labels and resolves the ticket, and emails a summary.

The monitor automation does the same intake, runs an approval workflow for larger monitors, watches for the shipment email to get the serial number, follows up with the requester while waiting, then creates the asset record in ITAM and resolves the ticket.

## Onboarding and offboarding automation

Built on the same idea: a ticket comes in and the routine work happens on its own. For onboarding, the new hire's ticket triggers an order through the SHI vendor API for their laptop, headset and other equipment, and a Google Chat webhook reminds the team to create the new hire's credentials, so it never slips. Offboarding runs end to end through the ManageEngine toolkit.

## Action server: humans stay in the loop

When the automation isn't sure about a ticket, it doesn't guess. It sends a review email with one-click "Process" and "Skip" buttons, handled by a small local Python server. Each decision is fed back into a keyword list, so the automation needs fewer human decisions over time.

## Tech stack

Python, GIA CLI, Bash, jq, curl, the ManageEngine Endpoint Central and MDM APIs, an ITAM API, Jira Service Management, BigQuery, Google Secret Manager, Gmail, Google Chat webhooks, OAuth 2.0, PowerShell and macOS launchd schedules.

## Design decisions and why

* **Dry run by default** for anything destructive, with an explicit --execute.
* **No secrets in code:** Jira credentials come from Google Secret Manager at run time, other tokens from local config files.
* **Every API call has a timeout,** and every failure is reported per system instead of stopping silently.
* **Uncertain tickets go to a human** instead of being guessed, and every automation-touched ticket gets a label so it can be audited.
