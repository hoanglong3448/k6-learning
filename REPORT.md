# k6 performance testing: self-study report

Author: Long Le Hoang
Repository: `K6-Learning` 

## Summary

I finished all 22 lessons of a k6 course, including the two required final exams. The lessons go from installation and a first script to correlation, scenarios and Grafana Cloud.

I wrote 27 k6 scripts. The lesson scripts and Exam 02 ran against QuickPizza, Grafana's public demo app, and Exam 01 ran against a nopCommerce store I set up locally in Docker. Every run passed its checks and thresholds with 0% failed requests. The exceptions are a few scripts that fail a check or threshold on purpose, to show what a failure and exit code 99 look like.

Final exam status:

| Exam | Status | Result |
|---|---|---|
| Exam 02: register users, then log in, create a record and log out at 5 iterations/s for 30 s | Passed | 770 of 770 checks, 6 of 6 thresholds, 0% errors, 0 dropped iterations |
| Exam 01: register users on a local nopCommerce store (ramp 10 s, 1 min load, ramp down 10 s), plus 10 shoppers who log in, browse and add to cart, 5 iterations each | Passed | 914 of 914 checks, 6 of 6 thresholds, 0% errors, 50 shopper iterations, 309 registrations, login p(95) 203 ms |

I also wrote a free practice script (`16-final.js`). Two user groups run in parallel, test data comes from a file, the token and pizza id are passed between requests, and thresholds decide pass or fail. It finished with 198 of 198 checks and 4 of 4 thresholds passing.

I can now write a load test for one of our REST APIs and run it in a CI/CD pipeline.

## Tools

| Tool | Used for |
|---|---|
| k6 v2.4.0 | Writing load tests in JavaScript and running them from the command line |
| Grafana k6 Studio v2.1.3 | Recording browser traffic and generating a script from it |
| Grafana Cloud k6 (free tier) | Running tests on Grafana's cloud infrastructure and reading results in the browser |
| k6 web dashboard | Live charts while a test runs, plus an exported HTML report |
| Git, VS Code | Version control, one commit per lesson |

## What I did

| Topic | Lessons | Work | Result |
|---|---|---|---|
| Basics | 3-5 | Installed k6, wrote a first test, read the metrics, exported JSON and an HTML report | 0% errors, p(95) around 300 ms |
| Load shapes | 6 | Ramp up, hold and ramp down; a spike test from 1 to 10 VUs | Passed |
| Cloud | 7, 10 | Logged in to Grafana Cloud and ran tests there | Cloud threshold test passed (exit code 0) |
| Recording | 8 | Recorded a session in k6 Studio and adjusted the generated script | 304 of 304 checks passed |
| Validation | 9-11 | `check`, `threshold`, `group`, thresholds per group on `group_duration`, and `http.batch` | A failed threshold returns exit code 99, which can stop a CI build. Three requests sent with `http.batch` took 230 ms, against 1.21 s one after another |
| Test data | 12-15 | Data from JSON and CSV files, unique rows per iteration, environment variables | Each data row was used exactly once |
| Code structure | 16-17 | A shared module (`lib/auth.js`) and the init, setup, default and teardown stages | Passed |
| Load control | 18-19 | Executors driven by VU count or by request rate; several scenarios at once | Exactly 150 iterations for a target of 5 req/s over 30 s |
| Debugging | 20 | `--http-debug` and writing console output to a file | Passed |
| Correlation | 21 | Reading a token and an id from one response and sending them in the next request | Passed |
| Practice exercise | 22 | One script that uses all of the above (`16-final.js`) | 198 of 198 checks, 4 of 4 thresholds |
| Final exam 02 | 22 | `shared-iterations` registration plus a `constant-arrival-rate` login, create and logout flow (`exam-02.js`) | Passed: 770 of 770 checks, 151 iterations at 5/s, 0% errors |
| Final exam 01 | 22 | `ramping-vus` registration plus `per-vu-iterations` shoppers on nopCommerce, with the anti-forgery token read from HTML (`exam-01.js`) | Passed: 914 of 914 checks, 0% errors, login p(95) 203 ms on a warm store |

## What I learned about k6

k6 is Grafana's open-source load testing tool. You write scripts in JavaScript, and a single Go binary runs them, so one laptop can simulate many users. It does not run on Node.js, so npm packages are not available.

Each virtual user (VU) runs the script's `default` function in a loop. The metrics I relied on most were `http_req_duration` (response time), `http_req_failed` (error rate) and `http_reqs` (throughput). Response time is usually judged by p(95) because the average hides slow outliers.

A check is an assertion on a single response. A failed check is recorded as a pass rate and the test keeps running. A threshold is the pass/fail rule for the whole test. When a threshold fails, k6 exits with a non-zero code, so a pipeline can use it as a quality gate with no extra tooling.

There are two ways to model load. A closed model sets the number of VUs, fixed or changing in stages. An open model sets the request rate (`constant-arrival-rate`), which matches requirements written as "the system must handle 100 requests per second".

Correlation means reading dynamic values such as tokens, ids and CSRF fields from one response and sending them in later requests. Recorded scripts for real systems need it almost everywhere.

For test data, `SharedArray` loads a file once and shares it across all VUs to save memory. `k6/execution` gives each iteration its own data row.

Smoke, load, stress, spike and soak tests differ only in their stages or executor settings, so one business script can serve all of them.

## Problems and how I handled them

| Problem | What I did and learned |
|---|---|
| Older tutorials use `test.k6.io`, which has been shut down | Switched to QuickPizza |
| A "response time under 500 ms" check failed on the first request (574 ms) | The first request pays for the TLS handshake. Time limits work better as a p(95) threshold over many requests than as a check on one request |
| k6 Studio generated a script with 20 VUs for 5 minutes 30 seconds | Reduced it to 5 VUs because QuickPizza is a public site. Generated load settings always need a review |
| The recorded script contained a hard-coded token, and the recording included a WebSocket connection | k6 Studio left the WebSocket out of the HTTP script. On a real system the hard-coded token should be replaced with correlation |
| Exam 02: the exam site `test-api.k6.io` has been shut down | Mapped each exam step to the matching QuickPizza endpoint (register, token login, create a rating as the new record, token logout) |
| Exam 02: about 75% of logins failed with 401 although a single-user debug run worked | QuickPizza runs several servers behind a load balancer, each with its own user store, and the `AWSALB` cookie keeps a client on one server. k6 clears cookies after every iteration, so later iterations reached servers that did not know the account. I fixed it with `noCookiesReset: true` and by having each VU register its own account instead of using `setup()`. My 1-VU debug run had passed because the problem only appeared across iterations and VUs |
| Exam 01: the nopCommerce install failed on PostgreSQL (`type "citext" does not exist`) | Switched the local database to SQL Server, which is what nopCommerce's own Docker setup uses. After the install wizard the app stops itself, so the container needs `restart: unless-stopped` |
| Exam 01: the first run failed only the login threshold, p(95) 5.94 s with a median of 109 ms | The store had just restarted, and 10 users logged in during the first second while .NET was still warming up. On a warm store login p(95) was 203 ms. Next time I will warm the system up, or keep the warm-up out of the thresholds, before judging response times. The cold run is in `results/exam-01-cold-start.log` |
| After finishing, I went back through all the course videos and compared them with my scripts | I added what I had skipped: `http.batch`, a JSON file wrapped in an object, looping over CSV rows, passing several `-e` variables, the three kinds of import, and pulling values out of HTML with `html().find()` and `findBetween`. The video's `externally-controlled` executor and the `k6 scale`/`pause`/`resume` commands no longer exist in k6 v2.4, so I couldn't repeat that part |
| I first used the wrong kind of token to log in to Grafana Cloud | k6 needs a Personal token, which is separate from the access policy tokens other Grafana products use. Tokens stay out of git |

## Applying this to our projects

- Load tests for REST APIs, with login, correlation, file-based test data and SLA targets written as thresholds, for example `p(95)<800` and an error rate under 1%.
- A k6 smoke test after each deployment, where a failed threshold stops the pipeline.
- The same script for dev, staging and production, with the URL and credentials passed in as environment variables (`-e BASE_URL=...`).
- Results shared as an exported HTML report, or in Grafana Cloud, where runs can be compared over time.

## Next steps

1. Try k6 on a real project API in dev or staging, starting with a smoke test and a small load test.
2. Agree performance targets with the team so they can be written as thresholds.
3. Add k6 to the CI pipeline (Azure DevOps or GitHub Actions) as a quality gate.
4. Learn the `k6/browser` module for front-end performance, gRPC and WebSocket testing, `xk6` extensions, and sending metrics to Grafana or Prometheus.

The scripts for each lesson are in `scripts/`, and the lesson guide is `GUIDE.md`.
