# BunkMate

A simple, interactive college attendance and holiday simulator built with vanilla HTML, CSS, and JavaScript.

**Live Demo:** [https://raghuvanshh.github.io/BunkMate/](https://raghuvanshh.github.io/BunkMate/)

![BunkMate Screenshot](assets/screenshot.png)

---

## Why I Built This
Every semester, students constantly do mental math to figure out if taking a few days off will drop their attendance below the 75% cutoff. I built **BunkMate** in my first semester while learning HTML, CSS, and JavaScript through YouTube tutorials alongside my Meta Front-End Developer coursework to make checking holiday impact quick and visual.

---

## Step-by-Step Guide: How to Use BunkMate
1. **Choose Attendance Mode:** Select **Day-wise** (1 working day = 1 unit) or **Period-wise** (1 lecture = 1 unit) under **Attendance Type**.
2. **Enter Current Baseline:** Type your **Conducted Days** and **Attended Days** (or lecture periods) to see your current attendance percentage and previously bunked units.
3. **Adjust Period Details (Period-wise Mode):** Set periods per day and edit the period override box if you only missed specific lectures, or click **Reset to formula** to sync back automatically.
4. **Configure Schedule & Select Holidays:** Toggle **Saturday Off** or **Saturday On** based on your college week, switch months with `<` and `>`, and click your start and end dates on the calendar.
5. **Review Predicted Standing:** Check **Current Attendance** vs. **Predicted Attendance**, unit breakdown, and the **75% target progress bar** to see if your planned leave keeps you safe.
6. **Reset Anytime:** Click **Clear** in the calendar bar to clear dates, or click the center **BunkMate** logo at the top to reset all inputs.

---

## Key Features
* **Day-wise & Period-wise Modes:** Track attendance by full working days or individual lecture periods.
* **Editable Period Override:** Customize attended periods manually or reset back to `attended days × periods per day` in one click.
* **Interactive Holiday Calendar:** Select start and end dates in either order to simulate upcoming time off.
* **Saturday Off / Saturday On Toggle:** Switch between a 5-day and 6-day college timetable.
* **75% Target Standing & Breakdown:** Compares current and predicted attendance with a visual progress bar and unit counts.

---

## How It Handles Edge Cases
* **Zero-division guard:** Displays `0.0%` cleanly before any conducted days or periods are entered.
* **Input validation:** Flags a warning if attended units exceed total conducted units.
* **Reverse date clicks:** Selecting an end date earlier than the start date still calculates the exact working-day range.

---

## Tech Stack
* **HTML5** — semantic layout and accessible form/switch controls
* **CSS3** — responsive 12-column grid, custom dark theme, and micro-interactions
* **JavaScript (ES6+)** — date-range calculations, weekend/Saturday logic, and live DOM updates

---

## Project Structure
```text
BunkMate/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── screenshot.png
    ├── bunkmate-logo.jpeg
    ├── linkedln-logo.png
    └── wtc-logo.jpeg