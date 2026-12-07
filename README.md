# K6 Learning

Repo for self-studying k6 performance testing (22 lessons). I have finished all lessons and passed both final exams.

- Step-by-step guide: [GUIDE.md](GUIDE.md)
- Self-study report: [REPORT.md](REPORT.md)
- Practice target: https://quickpizza.grafana.com (Grafana's public demo app)

## Final exams

| Exam | Script | Target | Result |
|---|---|---|---|
| 01 | `scripts/exam-01.js` | Local nopCommerce in Docker, see [nopcommerce/README.md](nopcommerce/README.md) | Passed: 914/914 checks, 0% errors |
| 02 | `scripts/exam-02.js` | QuickPizza (the course site `test-api.k6.io` is shut down) | Passed: 770/770 checks, 0% errors |

Evidence: `results/exam-01.log`, `results/exam-01-report.html`, `results/exam-02.log`, `results/exam-02-report.html`.

## Layout

| Folder / file  | What goes here                                                          |
|----------------|-------------------------------------------------------------------------|
| `scripts/`     | One k6 script per lesson (`01-first-test.js`, …) and the exam scripts   |
| `data/`        | Test data files (`users.json`, `users.csv`)                             |
| `lib/`         | Shared helper modules imported by scripts                               |
| `results/`     | Run logs and HTML reports (committed); raw JSON output stays local      |
| `nopcommerce/` | Docker Compose file and steps for the local store used by exam 01       |
| `setup/`       | Tool check and the generator for `bootstrap.ps1`                        |
| `bootstrap.ps1`| Installs Git, VS Code, k6 and k6 Studio and recreates this repo on a new machine |

## Run a script

```powershell
k6 run scripts/01-first-test.js
```

## New machine

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\bootstrap.ps1                 # install tools + recreate the repo in C:\K6-Learning
```

After changing the repo, rebuild the snapshot inside `bootstrap.ps1`:

```powershell
powershell -ExecutionPolicy Bypass -File setup\make-bootstrap.ps1
```
