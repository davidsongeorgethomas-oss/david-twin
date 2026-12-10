---
title: Portfolio website
url: https://davidsongeorgethomas.com
repo: https://github.com/davidsongeorgethomas-oss/portfolio
type: project
slug: portfolio
---

## What it is

My portfolio at davidsongeorgethomas.com is a hand-built, single-page site that answers three questions for a recruiter fast: who I am, what I've built, and how to reach me. Each of my five main projects has a live animated panel that shows how the thing works instead of just describing it. Numbers inside the demo panels are clearly labelled as illustrations or sample data.

It also has Byte, a small 3D security robot in the corner that follows your cursor, blinks, comments on each section, and jumps and spins when you click it. There's a Red and Green theme switcher too.

I also build animated and 3D marketing sites for small businesses.

## How it's built

Plain HTML, CSS and JavaScript, with no framework and no build step. GSAP with ScrollTrigger and SplitText for animation, Lenis for smooth scrolling, three.js for Byte, and a canvas for the floating ember particles. Fonts are Archivo and JetBrains Mono. It's hosted on Vercel with a custom domain.

## Security

The site scores A+ (130, 12 of 12 tests passed) on the Mozilla HTTP Observatory. I set a strict Content-Security-Policy that only allows scripts from the site itself, self-hosted and hash-verified every library and font, blocked clickjacking, enabled HSTS, and added a security.txt file for vulnerability reports. Docs and automation code are kept off the live website.

## Design decisions and why

* **Content first:** nothing important waits for an animation, and every demo shows its finished state before it starts looping.
* **Only animate what's on screen,** so the page stays smooth.
* **Respect the visitor:** if someone prefers reduced motion, all the animation is skipped and the page is fully readable.
* **No third-party scripts,** which is what makes the strict security policy possible.
