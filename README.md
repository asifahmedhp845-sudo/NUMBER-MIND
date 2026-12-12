# NUMBER MIND

A premium, level-based number guessing adventure. Climb 20 levels of growing difficulty, crack each hidden number within a limited number of attempts, and build your score. Your progress and statistics are saved in your browser.

Built with plain HTML, CSS and JavaScript. No frameworks, no build step, no backend.

## Main features

- 20 levels with larger number ranges and tighter odds as you progress
- Random secret number for every round, hidden until the round ends
- Higher/lower feedback, attempt tracker and guess history
- Strict input validation (whole numbers within the level's range only)
- Score that rewards fewer attempts and harder levels
- Statistics: total score, best score, games played, levels completed, wins, losses, win rate and highest unlocked level
- Progress and statistics saved automatically with LocalStorage
- Separate reset buttons for level progress and statistics, each with a confirmation dialog
- Dark navy interface with electric blue and violet accents, responsive from phone to desktop
- Keyboard friendly: press Enter to submit a guess, with visible focus states

## The 20-level progression

| Level | Range | Attempts | | Level | Range | Attempts |
|------:|------:|---------:|-|------:|------:|---------:|
| 1 | 1 – 10 | 5 | | 11 | 1 – 1,000 | 9 |
| 2 | 1 – 25 | 5 | | 12 | 1 – 1,500 | 9 |
| 3 | 1 – 50 | 6 | | 13 | 1 – 2,000 | 9 |
| 4 | 1 – 75 | 6 | | 14 | 1 – 3,000 | 10 |
| 5 | 1 – 100 | 7 | | 15 | 1 – 5,000 | 10 |
| 6 | 1 – 150 | 7 | | 16 | 1 – 7,500 | 10 |
| 7 | 1 – 200 | 7 | | 17 | 1 – 10,000 | 11 |
| 8 | 1 – 300 | 8 | | 18 | 1 – 25,000 | 11 |
| 9 | 1 – 500 | 8 | | 19 | 1 – 50,000 | 12 |
| 10 | 1 – 750 | 8 | | 20 | 1 – 100,000 | 12 |

Only Level 1 is open at the start. Winning a level unlocks the next one. Completed levels can be replayed at any time. Locked levels cannot be opened.

All level values live in one place: the `LEVELS` array at the top of `script.js`.

## Game rules

1. Pick an unlocked level. The game chooses a secret whole number between 1 and the level's maximum.
2. Enter a guess and submit it. You'll be told whether the secret is higher or lower.
3. Each valid guess uses one attempt. Invalid input and repeated guesses do not cost an attempt.
4. Find the number before your attempts run out to complete the level.
5. If you run out of attempts, the secret number is revealed and you can retry the level.

### Scoring

```
score = level × 100 × (1 + attempts left ÷ maximum attempts)
```

"Attempts left" counts what remains after your winning guess, rounded to the nearest whole number. Guessing faster scores up to double the base value, and higher levels are worth more.

Your total score is the sum of your best score on each level. Replaying a level only adds points if you beat your previous best there.

## Technologies

- HTML5 (semantic markup, ARIA labels, native `<dialog>`)
- CSS3 (custom properties, grid, flexbox, media queries, `backdrop-filter`)
- Vanilla JavaScript (ES6+)
- Google Fonts (Space Grotesk and Inter) loaded from the web, with system font fallbacks if offline

## Project structure

```
number-mind/
├── index.html   # Page structure: header, level selection, game card, settings, dialog
├── style.css    # Design system, layout, level card states, responsive rules
├── script.js    # Level config, game engine, scoring, persistence, navigation
└── README.md    # This file
```

## Run locally

No installation is needed.

1. Download or clone the `number-mind` folder.
2. Open `index.html` in any modern browser.

Optionally, serve the folder with a local server instead:

```
cd number-mind
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy with GitHub Pages

1. Create a new repository on GitHub.
2. Upload `index.html`, `style.css`, `script.js` and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Choose the `main` branch and the `/ (root)` folder, then save.
6. After a minute or two, your game is live at `https://<your-username>.github.io/<repository-name>/`.

## LocalStorage

NUMBER MIND stores two entries in your browser:

| Key | Contents |
|-----|----------|
| `numbermind.progress.v1` | The list of completed levels. Unlocked levels are worked out from this list. |
| `numbermind.stats.v1` | Wins, losses, best score and your best score per level. |

Good to know:

- Data stays on your device and is never sent anywhere.
- Progress is tied to the browser and device you play on. Clearing site data, or using a private window, removes it.
- An unfinished round is not saved. Refreshing mid-round starts that level over with a new secret number, without affecting saved progress.
- If the saved data is damaged or edited by hand, it is validated on load, and any level that was not properly unlocked is ignored.
- If the browser blocks storage, the game still works for the current session and shows a notice that progress won't be saved.
- **Reset progress** locks every level except Level 1 and keeps your statistics. **Reset statistics** clears scores, wins and losses and keeps your unlocked levels.
