# MSTest: CPSS IAF – Colour Reaction Test

A high-speed, mobile-friendly cognitive reflex and psychomotor practice test modeled after the **Colour Game** of the **Indian Air Force (IAF) Computerised Pilot Selection System (CPSS)**.

Built as a minimal, lightweight, zero-dependency web application ready for instant deployment on **Vercel**, GitHub Pages, or any static host.

---

## ⚡ Live Features

- **No Auth / Frictionless**: Anyone can open the page and click **START TEST** immediately. No logins, accounts, or databases required.
- **Mobile-First Responsive Design**: 
  - All 4 answer boxes remain visible on mobile screens with zero scrolling.
  - Large thumb-friendly tap targets with `touch-action: manipulation` (zero 300ms tap lag).
- **Accurate 60-Second Timer**: Uses an elapsed-time countdown (`performance.now()`), unaffected by tab throttling.
- **Unfixed Question Pacing**: Dynamically serves as many questions as your reaction speed allows within 60 seconds.
- **Rapid-Tap & Race Condition Protection**: Debounces hardware bounce and synthetic double taps.
- **Minimal Black & Charcoal Theme**: Deep black (`#08090d`) cockpit aesthetic with soft lavender highlights (`#b8b5ff`) and vibrant, high-contrast Stroop color buttons.
- **Detailed Mission Debrief**:
  - Total Attempted
  - Correct Responses
  - Incorrect Responses
  - Score Ratio & Accuracy: $\text{Score} = \left(\frac{\text{Correct}}{\text{Attempted}}\right) \times 100$
  - Average Reaction Latency (in milliseconds)
  - Safe handling of zero attempts ($0 / 0 \rightarrow 0.0\%$).

---

## 🎮 Game Rules & Cognitive Logic

In the center, a **Stimulus** flashes consisting of a colour name printed in a potentially different font ink colour (e.g., the word **RED** printed in **BLUE** ink).

Directly below the stimulus, two decision indicators are shown: **WORD** and **COLOUR**. Exactly one will be active (`✓`) and the other inactive (`✗`).

| Condition | Active Rule | Target Box to Tap |
| :--- | :--- | :--- |
| **`[ ✓ ] WORD` &nbsp; `[ ✗ ] COLOUR`** | Match by Word Meaning | Select the **Word's text** (e.g. **RED**) |
| **`[ ✗ ] WORD` &nbsp; `[ ✓ ] COLOUR`** | Match by Font Ink Colour | Select the **Font colour** (e.g. **BLUE**) |

Tapping any of the 4 boxes (**RED, YELLOW, ORANGE, BLUE**) immediately records your answer and transitions to the next question with zero delay.

---

## ⌨️ Desktop Keyboard Shortcuts

For laptop and desktop practice:

| Key | Action / Colour |
| :--- | :--- |
| `1` / `R` / `↑` / `W` | Select **RED** |
| `2` / `Y` / `→` / `D` | Select **YELLOW** |
| `3` / `O` / `←` / `A` | Select **ORANGE** |
| `4` / `B` / `↓` / `S` | Select **BLUE** |
| `Space` / `Enter` | Start Test / Play Again |

---

## 📂 Project Architecture

```
MSTest/
├── index.html                  # Semantic, accessible HTML5 layout
├── styles.css                  # Charcoal/black minimal CSS with mobile clamping
├── gameLogic.js                # Pure business logic (Stroop generator, scoring, validation)
├── app.js                      # UI controller, elapsed timer, touch & keyboard event handling
├── verify_all_requirements.js  # Automated verification suite (11 test suites, 243 assertions)
├── server.js                   # Lightweight Node.js local network server
├── .gitignore                  # Git ignore rules
└── README.md                   # Project documentation
```

---

## 🚀 Deployment (Vercel)

This project has zero dependencies and requires no build step.

To deploy on **Vercel**:
1. Push this repository to GitHub: `https://github.com/Anjan-Kumar-Sahoo/MSTest.git`
2. Go to [Vercel](https://vercel.com) and click **"Add New Project"**.
3. Import the `MSTest` repository.
4. Leave all build settings as default (Framework Preset: **Other** / Static).
5. Click **Deploy**. Your website will be live in seconds!

---

## 💻 Local Development & Testing

### 1. Direct Browser Opening
Simply double-click `index.html` in Chrome, Safari, Edge, or Firefox.

### 2. Local Wi-Fi Testing (Play on your phone)
```bash
node server.js
```
Then visit `http://<YOUR_LOCAL_IP>:3000` on your mobile phone browser.

### 3. Run Automated Test Suite
```bash
node verify_all_requirements.js
```

---

## 📜 License
MIT License. Free for personal and competitive pilot psychomotor test preparation.
