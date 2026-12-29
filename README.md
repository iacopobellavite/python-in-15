# Python in 15

A web app that teaches Python to complete beginners in 50 short lessons, one small step at a time. You read a card, guess what some code prints, fill in a blank, then write your own code and run it, all in the browser.

**Try it:** [brilliant-2.vercel.app](https://brilliant-2.vercel.app). No account needed.

<p>
  <img src="docs/path.jpg" width="240" alt="The path: chapters and lessons, with a 5-day streak and 120 XP">
  <img src="docs/predict.jpg" width="240" alt="A question asking what a short loop prints, answered correctly">
  <img src="docs/write.jpg" width="240" alt="A code editor with a for loop, its output and the message Correct">
</p>

## What's in it

- **50 lessons in 5 chapters**, from the first `print()` to small programs you write yourself: a grade book, a quiz, a shopping list, a word counter and a budget report. Each chapter ends with a challenge that opens the next one.
- **Four kinds of step:** read a short card, predict the output, fill in the blank, write code. Some exercises give you broken code to fix. Every answer gets feedback straight away.
- **Explain**, a button that recalls what you need to know without giving the answer.
- **Review**, a page with the skills you've unlocked.
- **XP and a daily streak.** Lessons unlock in order.

## How it works

- **Python runs in your browser.** [Pyodide](https://pyodide.org) runs real Python inside a Web Worker, so there is no server to send code to. If your code runs for more than 3 seconds, the worker is stopped and replaced: an infinite loop never freezes the page.
- **Lessons are data.** Each one is a JSON file in `content/lessons/`, checked against a schema. The schema also keeps the writing short: a card has at most 60 words, a hint at most 40.
- **Your code is checked by running it**, against the expected output or a few small Python tests.
- **Progress stays in your browser**, in local storage.
- **Updates reach open pages.** The app checks `/version`. When a newer build is live, it offers a button to reload, and a short note says what changed.

| Folder | What's there |
|---|---|
| `content/` | Lessons, chapters and their schema |
| `lib/python/` | The Python worker and its queue, with timeouts |
| `lib/checker.ts` | Checks each kind of answer |
| `lib/storage.ts` | Progress, XP and streak |
| `components/`, `app/` | The interface |
| `tests/` | Tests for the checker, the lessons and the progress |

Built with Next.js, React, TypeScript, Tailwind CSS, CodeMirror and Zod.

## Run it

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). Run the tests with `npm test`.

## Known limits

- The first visit downloads about 10 MB, because it loads Python itself.
- Typing code hasn't been tested on a real phone yet.
- Some exercises only compare the output, so you can pass them by printing the answer directly.

## About

A personal project, built with [Claude Code](https://claude.com/claude-code). It isn't connected to Brilliant.org or any other learning app.

[MIT licence](LICENSE).
