---
title: Resume Studio
url: https://getresumestudio.com
repo: https://github.com/davidsongeorgethomas-oss/resume-studio
type: project
slug: resume-studio
---

## What it is

Resume Studio is an AI resume app I built with Claude CLI, powered by the Claude API. The code is public at github.com/davidsongeorgethomas-oss/resume-studio. It's live at getresumestudio.com. It turns a job posting and a candidate's real experience into a tailored, ATS-ready resume: it reads the job like a recruiter, scores the resume like an applicant tracking system (ATS), interviews the candidate for missing facts, and exports a clean PDF or Word file. Visitors need no account and no Claude subscription.

## Features

* **Job decoder:** paste a posting and get a recruiter's breakdown: must-have skills, nice-to-haves, 20 to 30 ATS keywords, knockout requirements and honest red flags.
* **Resume review:** an instant ATS score, an ATS parse test that shows what a parser would extract, keyword hits and misses, and a full review with a recruiter's verdict, sub-scores, top fixes and bullet rewrites.
* **Fix and tailor:** rewrites the summary, bullets and skills for the job using only the candidate's own facts.
* **Interview builder:** no resume? An AI interviewer asks one question at a time and builds the resume live.
* **Live editor, three ATS-safe templates, and real-text PDF and Word exports.**
* **LinkedIn kit and mock interviews,** with each practice answer scored out of 10.

## The truth rule

Resume Studio has one strict rule: **it never invents experience.** Every number has to come from the candidate's own resume or answers. It's enforced in two layers:

1. **The AI instructions.** Every AI request carries a strict truth rule: never add employers, titles, dates, tools, numbers or achievements, and write [ADD METRIC] where a number is missing.
2. **A separate check in the browser, with no AI.** After every change, the page compares every number, employer, school and certification on the resume with the candidate's own material. Anything it can't trace is highlighted in red, and downloads warn the user while placeholders or untraceable facts remain.

## How it works

It's a static website plus one serverless function. Everything except the AI runs in the browser: file parsing (pdf.js and mammoth), the ATS score, keyword matching, the truth check and file generation (jsPDF and JSZip). There's no database; a user's work is saved in their own browser.

AI requests go to a small Vercel function that checks the request's origin, rate-limits each visitor, caps the prompt size, and calls Claude under a fixed system prompt that refuses anything that isn't a resume, job or interview task.

## Tech stack

Plain HTML, CSS and JavaScript (no framework), a Vercel serverless function in Node.js, the Anthropic SDK with Claude Opus 5.5, pdf.js, mammoth, jsPDF and JSZip. Hosted on Vercel at getresumestudio.com.

## Design decisions and why

* **No fake data, enforced in code,** because a resume with an invented number can cost someone a job offer. Prompts alone aren't enough, so a non-AI check backs them up.
* **The ATS score is calculated locally,** so it's instant, free and explainable: keywords, impact (bullets with real numbers), format checks and strong verbs, each with a fixed weight.
* **No accounts and no database,** so resumes are never stored on a server.
* **Clean, product-led design** where the home page hero is a live replica of the app.
