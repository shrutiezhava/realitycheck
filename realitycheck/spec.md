# RealityCheck
## A Behavioral Friction Browser Extension

### Overview
RealityCheck is a Firefox browser extension designed to reduce time spent on distracting websites by confronting users with their own behavioral data instead of blocking access outright.

The extension tracks time spent on user-defined distracting sites and introduces gentle but unavoidable friction based on past behavior.

---

## Core Design Philosophy
- No hard blocking
- No moral language
- Data over guilt
- Friction over force
- Awareness beats restriction

---

## Core Features

### 1. Site Time Tracking
- Track active tab time per domain
- Only count time when:
  - tab is active
  - browser window is focused
- Store per-site session durations locally

---

### 2. Degenerate Site List
- Default list includes:
  - facebook.com
  - instagram.com
  - twitter.com / x.com
  - reddit.com
  - youtube.com
- User can add/remove domains
- No cloud sync (local-only)

---

### 3. Average Session Calculation
For each tracked site:
- Maintain rolling average session duration
- Minimum sample size: configurable (default: 5 sessions)
- Ignore sessions under X seconds (default: 10s)

---

### 4. Prediction Prompt (Core Interaction)
When user opens a tracked site:
- Show a modal overlay before page interaction
- Text:
  “On average, you think you’ll spend 16 minutes here.
   You usually spend 31 minutes.
   How many minutes do you think you’ll spend this time?”

- User inputs a number (minutes)
- Timer starts immediately after confirmation

---

### 5. Friction Mode (Black & White)
When predicted time expires:
- Page is converted to grayscale using CSS filter
- Browsing continues uninterrupted
- No popups
- No forced redirects

Optional:
- Small unobtrusive banner:
  “You said X minutes.”

---

### 6. Session Completion
- Session ends when:
  - tab closes
  - user switches domains
  - browser closes
- Actual time stored and added to rolling average

---

## UI / UX

### Popup UI
- Today’s total time on tracked sites
- Per-site averages
- Edit degenerate site list
- Reset data button

### Modal Style
- Minimal
- Neutral tone
- No animations
- Keyboard-friendly

---

## Data & Privacy
- All data stored locally using browser.storage.local
- No external servers
- No analytics
- No tracking beyond listed domains

---

## Technical Requirements

### Browser
- Firefox (Manifest V3 compatible)
- No Chrome-only APIs

### Stack
- JavaScript (no frameworks)
- WebExtensions API
- CSS for visual effects

---

## Constraints
- Use only free, built-in browser APIs
- No paid services
- No remote calls
- No telemetry

---

## Deliverables
- Fully functional Firefox extension
- Icons and basic branding
- README with install instructions
- Clean, readable source code

---

## Project Goal
To reduce compulsive browsing by exposing the gap between intention and behavior using real usage data and subtle discomfort.
