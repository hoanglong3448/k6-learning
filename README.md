# K6 Learning

Repo for self-studying k6 performance testing (22 lessons).

- Step-by-step guide: [GUIDE.md](GUIDE.md)
- Final exams: `scripts/exam-01.js` (local nopCommerce, see [nopcommerce/README.md](nopcommerce/README.md)) and `scripts/exam-02.js`
- Self-study report: [REPORT.md](REPORT.md)
- Practice target: https://quickpizza.grafana.com (Grafana's public demo app)

## Layout

| Folder     | What goes here                                   |
|------------|--------------------------------------------------|
| `scripts/` | One k6 script per lesson (`01-first-test.js`, …) |
| `data/`    | Test data files (`users.json`, `users.csv`)      |
| `lib/`     | Shared helper modules imported by scripts        |
| `results/` | Run outputs and HTML reports (git-ignored)       |

## Run a script

```powershell
k6 run scripts/01-first-test.js
```
