# Learning k6 step by step

A self-study course in 22 lessons, from installing k6 to correlation. Each lesson has a goal, the steps to follow, sample code, the command to run and a way to check that you got it right.

> Notes
> - Many older tutorials use the `test.k6.io` sites, which have been shut down. This guide uses QuickPizza instead: `https://quickpizza.grafana.com`.
> - QuickPizza is a public site, so keep practice runs at 10 VUs or fewer. Do not put heavy load on someone else's site.

## QuickPizza demo account (for lessons with login)

| Field | Value |
|-----------|---------|
| Base URL  | `https://quickpizza.grafana.com` |
| Username  | `default` |
| Password  | `12345678` |
| Token header | `Authorization: Token <token>` |

## Lesson 0: Set up the repo (already done)

The repo is at `C:\K6-Learning`:

```
K6-Learning/
├─ GUIDE.md      ← this file
├─ README.md
├─ scripts/      ← one script per lesson
├─ data/         ← test data files (json, csv)
├─ lib/          ← shared modules
└─ results/      ← run output (not committed)
```

What to do:

1. Open the repo in VS Code:
   ```powershell
   code C:\K6-Learning
   ```
2. Optionally, install a k6 extension for code hints: search for "k6" in the Extensions tab.
3. Commit after each lesson to save your progress:
   ```powershell
   git add .
   git commit -m "Lesson 4: first k6 test"
   ```

## Lessons 1-2: What k6 is

No code yet, just the ideas.

- k6 is a command-line tool for performance (load) testing. You write the scripts in JavaScript.
- It simulates many virtual users (VUs) calling an API or website at the same time, then measures response times and error rates.
- k6 does not run in a browser (apart from its separate browser module), and it is not Node.js, so npm packages such as `axios` or `fs` will not work.

Common test types:

| Type | Purpose |
|------|---------|
| Smoke test | A few VUs for a short time, to check that the script works |
| Load test | Normal, realistic traffic |
| Stress test | Load beyond normal levels, to find the breaking point |
| Spike test | A sudden jump in traffic |
| Soak test | Moderate load for a long time (hours), to find memory leaks |

## Lesson 3: Install k6

1. Open PowerShell and run:
   ```powershell
   winget install k6 --source winget
   ```
   You can also download the `.msi` installer from https://grafana.com/docs/k6/latest/set-up/install-k6/ and run it.
2. Close and reopen PowerShell and VS Code.
3. Check the install:
   ```powershell
   k6 version
   ```
   Check: you see a line like `k6 v1.x.x ...`.

## Lesson 4: Run your first k6 test

1. Create `scripts/01-first-test.js`:

```javascript
import http from 'k6/http';
import { sleep } from 'k6';

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1); // think time: wait 1 second like a real user
}
```

2. Run it:
   ```powershell
   k6 run scripts/01-first-test.js
   ```
3. Check: a results table appears at the end, and `http_req_failed` is `0.00%`.

How it works: `export default function` is what each VU does, over and over. By default k6 runs 1 VU for 1 iteration.

Tip: `k6 new scripts/test.js` creates a sample script for you.

## Lesson 5: Read the results (metrics)

Run the lesson 4 script again with 5 VUs for 20 seconds:

```powershell
k6 run --vus 5 --duration 20s scripts/01-first-test.js
```

The numbers that matter most in the results table:

| Metric | Meaning |
|--------|---------|
| `http_req_duration` | Time for one request, the most important metric. Look at `avg`, `p(90)` and `p(95)` |
| `http_req_failed` | Share of failed requests (status 400 or above, or a network error) |
| `http_reqs` | Total requests and requests per second |
| `iterations` | How many times the default function finished |
| `vus`, `vus_max` | VUs running now and the maximum reached |
| `checks` | Share of checks that passed (covered in lesson 9) |

p(95) = 300ms means 95% of requests finished within 300 ms. Performance targets are usually set on p(95), because the average hides slow requests.

Save the results to a file:

```powershell
k6 run --vus 5 --duration 20s --out json=results/lesson05.json scripts/01-first-test.js
```

Recent k6 versions include a web dashboard:

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="results/lesson05-report.html"
k6 run --vus 5 --duration 30s scripts/01-first-test.js
```

Open `http://localhost:5665` while the test runs, and the HTML file in `results/` when it finishes.

## Lesson 6: Options and stages

Instead of passing `--vus` on the command line, put the settings in the script with `options`.

File `scripts/02-options-stages.js`:

```javascript
import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  // Ramp up -> hold -> ramp down
  stages: [
    { duration: '10s', target: 5 }, // go from 0 to 5 VUs in 10s
    { duration: '20s', target: 5 }, // stay at 5 VUs for 20s
    { duration: '10s', target: 0 }, // go down to 0 VUs in 10s
  ],
};

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1);
}
```

```powershell
k6 run scripts/02-options-stages.js
```

Check: while it runs, the VU count climbs from 0 to 5 and then drops back to 0.

Exercise: change `stages` to simulate a spike test, for example 1 VU, then 10 VUs within 5 seconds, then back to 1.

## Lesson 7: k6 Cloud and pricing

k6 Cloud is now called Grafana Cloud k6. The free tier includes a monthly allowance of VU hours.

1. Sign up for a Grafana Cloud account.
2. Go to Testing & synthetics → Performance → Settings and copy your API token.
3. Log in from your machine:
   ```powershell
   k6 cloud login --token <YOUR_TOKEN>
   ```
4. Run a test in the cloud:
   ```powershell
   k6 cloud run scripts/02-options-stages.js
   ```
   Or run it on your machine and send the results to the cloud:
   ```powershell
   k6 run --out cloud scripts/02-options-stages.js
   ```

Warning: never commit the token to git.

## Lesson 8: Record a session

The k6 Browser Recorder Chrome extension used to be the usual choice. Grafana now recommends Grafana k6 Studio, a free desktop app:

1. Download k6 Studio: https://grafana.com/docs/k6-studio/
2. Click Record and use `quickpizza.grafana.com` as a normal visitor would (click "Pizza, Please!").
3. Stop the recording, generate a script and save it as `scripts/03-recorded.js`.
4. Run it with `k6 run`.

Another option: export a HAR file from the browser's DevTools (Network tab → Save all as HAR) and convert it to a script in k6 Studio.

## Lesson 9: check()

`check` verifies that a response is correct, like an assertion. A failed check does not stop the test. k6 only records the pass rate.

File `scripts/04-checks.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export default function () {
  const res = http.get('https://quickpizza.grafana.com/api/names');

  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
    'has pizza names': (r) => r.json('names').length > 0,
  });

  sleep(1);
}
```

Check: the output includes `✓ status is 200` and `checks......: 100.00%`.

Exercise: write a check that is wrong on purpose (for example `r.status === 201`) to see the `✗` mark.

## Lesson 10: Checks and thresholds, run locally and in the cloud

A threshold is the pass/fail rule for the whole test. When one is crossed, k6 reports an error and exits with a non-zero code, which you can use to stop a CI/CD pipeline.

File `scripts/05-thresholds.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<800'], // 95% of requests under 800ms
    http_req_failed: ['rate<0.01'],   // less than 1% errors
    checks: ['rate>0.99'],            // more than 99% checks pass
  },
};

export default function () {
  const res = http.get('https://quickpizza.grafana.com/api/quotes');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
```

```powershell
k6 run scripts/05-thresholds.js
echo "Exit code: $LASTEXITCODE"
```

Check: every threshold has a ✓ next to it and the exit code is 0.

Exercise: change the threshold to `p(95)<10`. The threshold fails and the exit code is 99.

To run it in the cloud, use `k6 cloud run scripts/05-thresholds.js` and look at the threshold results in the browser.

## Lesson 11: Groups and per-group thresholds

`group` puts several requests under one business step (for example "Home page" or "Login") so you can see the numbers for each step.

File `scripts/06-groups.js`:

```javascript
import http from 'k6/http';
import { group, check, sleep } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';

export const options = {
  vus: 3,
  duration: '20s',
  thresholds: {
    'http_req_duration{group:::01_Home}': ['p(95)<1000'],
    'http_req_duration{group:::02_Browse}': ['p(95)<500'],
  },
};

export default function () {
  group('01_Home', () => {
    const res = http.get(`${BASE_URL}/`);
    check(res, { 'home 200': (r) => r.status === 200 });
  });

  group('02_Browse', () => {
    http.get(`${BASE_URL}/api/names`);
    http.get(`${BASE_URL}/api/quotes`);
  });

  sleep(1);
}
```

Check: the results include separate lines such as `http_req_duration{group:::01_Home}`.

## Lesson 12: Test data from JSON

Read test data from a file so that VUs use different values.

1. Create `data/users.json`:

```json
[
  { "username": "default", "password": "12345678" },
  { "username": "default", "password": "12345678" },
  { "username": "default", "password": "12345678" }
]
```

2. File `scripts/07-data-json.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

// SharedArray: file is loaded ONCE and shared by all VUs (saves memory)
const users = new SharedArray('users', function () {
  return JSON.parse(open('../data/users.json'));
});

export const options = { vus: 3, iterations: 6 };

export default function () {
  const user = users[Math.floor(Math.random() * users.length)];

  const res = http.post(
    'https://quickpizza.grafana.com/api/users/token/login',
    JSON.stringify({ username: user.username, password: user.password }),
    { headers: { 'Content-Type': 'application/json' } },
  );

  check(res, { 'login 200': (r) => r.status === 200 });
}
```

Warning: paths in `open()` are relative to the script file, so use `../data/...`.

## Lesson 13: Test data from CSV

1. Create `data/users.csv`:

```csv
username,password
default,12345678
default,12345678
```

2. File `scripts/08-data-csv.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

const users = new SharedArray('users-csv', function () {
  return papaparse.parse(open('../data/users.csv'), { header: true, skipEmptyLines: true }).data;
});

export const options = { vus: 2, iterations: 4 };

export default function () {
  const user = users[Math.floor(Math.random() * users.length)];
  console.log(`Logging in as ${user.username}`);

  const res = http.post(
    'https://quickpizza.grafana.com/api/users/token/login',
    JSON.stringify(user),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
}
```

## Lesson 14: Unique data

Lessons 12 and 13 pick a random row, so two VUs can end up with the same one. To give every iteration a different row, use `k6/execution`.

File `scripts/09-unique-data.js`:

```javascript
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const items = new SharedArray('items', () => [
  'row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6',
]);

export const options = {
  scenarios: {
    unique: {
      executor: 'shared-iterations',
      vus: 3,
      iterations: items.length, // one iteration per data row
    },
  },
};

export default function () {
  // iterationInTest is unique across ALL VUs: 0, 1, 2, ...
  const row = items[exec.scenario.iterationInTest];
  console.log(`VU ${exec.vu.idInTest} uses ${row}`);
}
```

Check: the log shows each `row-x` exactly once.

Older scripts often use `__VU` (the VU number, starting at 1) and `__ITER` (that VU's iteration number, starting at 0).

## Lesson 15: Environment variables

Use environment variables to switch environments (dev, staging) without editing code.

File `scripts/10-env.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export default function () {
  const res = http.get(`${BASE_URL}/api/names`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  console.log(`Tested against ${BASE_URL}`);
}
```

```powershell
k6 run -e BASE_URL=https://quickpizza.grafana.com scripts/10-env.js
```

Pass passwords and tokens with `-e` as well, instead of hard-coding them.

## Lesson 16: Import modules

Move shared code into `lib/` to keep scripts short.

1. File `lib/auth.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export function login(username, password) {
  const res = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username, password }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
  return res.json('token');
}

export function authHeaders(token) {
  return { headers: { Authorization: `Token ${token}` } };
}
```

2. File `scripts/11-modules.js`:

```javascript
import http from 'k6/http';
import { BASE_URL, login, authHeaders } from '../lib/auth.js';

export default function () {
  const token = login('default', '12345678');
  const res = http.get(`${BASE_URL}/api/tools`, authHeaders(token));
  console.log(res.body);
}
```

You can also import libraries from the internet at `https://jslib.k6.io/...`, as papaparse does in lesson 13.

## Lesson 17: Test life cycle

| Stage | Runs | Used for |
|-----------|--------------|---------|
| init (code outside functions) | Once per VU | Imports, reading files, declaring `options` |
| setup() | Once, before the test | Preparing data, getting a token |
| default() | Repeatedly, in every VU | The main load |
| teardown(data) | Once, after the test | Cleaning up data |

File `scripts/12-lifecycle.js`:

```javascript
import http from 'k6/http';
import { login, authHeaders, BASE_URL } from '../lib/auth.js';

console.log('1. init');

export const options = { vus: 2, iterations: 4 };

export function setup() {
  console.log('2. setup - runs once');
  const token = login('default', '12345678');
  return { token }; // passed to default() and teardown()
}

export default function (data) {
  console.log('3. default - every iteration');
  http.get(`${BASE_URL}/api/ratings`, authHeaders(data.token));
}

export function teardown(data) {
  console.log('4. teardown - runs once');
}
```

Check: in the log, `init` appears several times (once per VU), while `setup` and `teardown` appear once each.

## Lesson 18: Scenarios and executors

An executor decides how k6 drives the load.

| Executor | Controlled by | Use when |
|----------|-----------------|----------|
| `shared-iterations` | A total iteration count, shared across VUs | You need to go through N data rows |
| `per-vu-iterations` | N iterations for each VU | Each user does something exactly N times |
| `constant-vus` | A fixed number of VUs for a duration | A simple load test |
| `ramping-vus` | VUs rising and falling in stages | The same as `stages` in lesson 6 |
| `constant-arrival-rate` | A fixed number of requests per second | The target is something like "100 req/s" |
| `ramping-arrival-rate` | A request rate that rises and falls | Raising throughput step by step |

File `scripts/13-executors.js`:

```javascript
import http from 'k6/http';

export const options = {
  scenarios: {
    fixed_rate: {
      executor: 'constant-arrival-rate',
      rate: 5,             // 5 iterations...
      timeUnit: '1s',      // ...per second
      duration: '30s',
      preAllocatedVUs: 5,  // VUs ready at start
      maxVUs: 10,          // k6 may add more if responses are slow
    },
  },
};

export default function () {
  http.get('https://quickpizza.grafana.com/api/names');
}
```

Check: `iterations` is about 5/s × 30s, around 150.

## Lesson 19: Several scenarios at once

Simulate groups of users doing different things at the same time.

File `scripts/14-multi-scenarios.js`:

```javascript
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';

export const options = {
  scenarios: {
    browsers: {
      executor: 'constant-vus',
      exec: 'browse',        // function to run
      vus: 3,
      duration: '30s',
    },
    readers: {
      executor: 'per-vu-iterations',
      exec: 'readQuotes',
      vus: 2,
      iterations: 5,
      startTime: '10s',      // start 10s after the test begins
    },
  },
  thresholds: {
    'http_req_duration{scenario:browsers}': ['p(95)<1000'],
  },
};

export function browse() {
  http.get(`${BASE_URL}/`);
  sleep(1);
}

export function readQuotes() {
  http.get(`${BASE_URL}/api/quotes`);
  sleep(1);
}
```

## Lesson 20: Debug a script

| Goal | Command or code |
|------|-------------|
| Run exactly once with 1 VU | `k6 run -u 1 -i 1 scripts/x.js` |
| Print to the log | `console.log(res.status, res.body)` |
| See full requests and responses | `k6 run --http-debug="full" -i 1 scripts/x.js` |
| See headers only | `k6 run --http-debug -i 1 scripts/x.js` |
| Write the log to a file | `k6 run --console-output=results/debug.log scripts/x.js` |

Exercise: run `scripts/11-modules.js` with `--http-debug="full"` and find the `Authorization: Token ...` header in the log.

## Lesson 21: Correlation and dynamic data

Correlation means taking a value from one response (a token, an id) and using it in a later request. You need it in almost every script for a real system.

File `scripts/15-correlation.js`:

```javascript
import http from 'k6/http';
import { check, group } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 1, iterations: 1 };

export default function () {
  let token;
  let pizzaId;

  group('01_Login', () => {
    const res = http.post(
      `${BASE_URL}/api/users/token/login`,
      JSON.stringify({ username: 'default', password: '12345678' }),
      { headers: JSON_HEADERS },
    );
    token = res.json('token'); // <-- extract dynamic value
    check(token, { 'got token': (t) => !!t });
  });

  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };

  group('02_Get_Pizza', () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify({
        maxCaloriesPerSlice: 1000,
        mustBeVegetarian: false,
        excludedIngredients: [],
        excludedTools: [],
        maxNumberOfToppings: 5,
        minNumberOfToppings: 2,
      }),
      auth,
    );
    pizzaId = res.json('pizza.id'); // <-- extract id from response
    console.log(`Recommended pizza: ${res.json('pizza.name')} (id ${pizzaId})`);
    check(res, { 'pizza 200': (r) => r.status === 200 });
  });

  group('03_Read_Ratings', () => {
    const res = http.get(`${BASE_URL}/api/ratings`, auth); // <-- reuse token
    check(res, { 'ratings 200': (r) => r.status === 200 });
  });
}
```

Ways to extract a dynamic value:

| Source | Code |
|-------|------|
| JSON body | `res.json('pizza.id')` |
| Header | `res.headers['Location']` |
| Cookie | `res.cookies['sessionid'][0].value` |
| HTML or text (regex) | `res.body.match(/name="csrf" value="(.+?)"/)[1]` |
| HTML (selector) | `import { parseHTML } from 'k6/html'` → `parseHTML(res.body).find('input[name=csrf]').attr('value')` |

## Lesson 22: Final exams (required)

The course ends with two required exams, done without help. `scripts/16-final.js` is free practice and does not count toward the course.

### Final exam 01: nopCommerce (local installation)

| Part | Requirement | Executor |
|---|---|---|
| A | 5 concurrent users register a new account. Ramp up 10s to 5 users, load 1 minute, ramp down 10s | `ramping-vus` |
| B | 10 concurrent users log in, browse products, some of them (random) add products to the cart. Each user runs 5 iterations | `per-vu-iterations` |

- Script: `scripts/exam-01.js`
- Needs a local nopCommerce store: follow [nopcommerce/README.md](nopcommerce/README.md) (WSL + Docker Desktop).
- Run: `k6 run -e BASE_URL=http://localhost:5000 scripts/exam-01.js`

Open a few store pages before the run. Right after a restart the .NET app is still warming up, and my first run failed the login threshold with p(95) 5.94 s; the second run on the warm store got 203 ms.

### Final exam 02: test API site

| Part | Requirement | Executor |
|---|---|---|
| A | 5 concurrent users register a new account, 5 iterations in total | `shared-iterations` |
| B | 10 concurrent users log in, create a new record, then log out. Rate of 5 iterations per second for 30 seconds | `constant-arrival-rate` |

The course site `test-api.k6.io` is shut down (it redirects to QuickPizza), so the script uses the QuickPizza equivalents:

| test-api.k6.io | QuickPizza |
|---|---|
| `POST /user/register/` | `POST /api/users` |
| `POST /auth/token/login/` | `POST /api/users/token/login` |
| `POST /my/crocodiles/` (new record) | `POST /api/ratings` |
| logout | `POST /api/users/token/logout` |

- Script: `scripts/exam-02.js`
- Run: `k6 run scripts/exam-02.js`

My first exam 02 runs failed about 75% of logins with 401. QuickPizza runs several servers behind a load balancer, each with its own user store. The `AWSALB` cookie keeps a VU on one server, but k6 clears cookies after every iteration, so later iterations landed on servers that did not know the account. The script now sets `noCookiesReset: true`, and each VU registers its own account instead of using `setup()`.

## Progress checklist

- [x] Lesson 3: install k6, `k6 version` works
- [x] Lesson 4: `01-first-test.js`
- [x] Lesson 5: read the metrics, export an HTML report
- [x] Lesson 6: `02-options-stages.js`
- [x] Lesson 7: log in to k6 Cloud, run one test in the cloud
- [x] Lesson 8: `03-recorded.js` from k6 Studio
- [x] Lesson 9: `04-checks.js`
- [x] Lesson 10: `05-thresholds.js`
- [x] Lesson 11: `06-groups.js`
- [x] Lesson 12: `07-data-json.js`
- [x] Lesson 13: `08-data-csv.js`
- [x] Lesson 14: `09-unique-data.js`
- [x] Lesson 15: `10-env.js`
- [x] Lesson 16: `lib/auth.js` + `11-modules.js`
- [x] Lesson 17: `12-lifecycle.js`
- [x] Lesson 18: `13-executors.js`
- [x] Lesson 19: `14-multi-scenarios.js`
- [x] Lesson 20: debug with `--http-debug`
- [x] Lesson 21: `15-correlation.js`
- [x] Lesson 22 (practice): `16-final.js`
- [x] Final exam 02: `exam-02.js`, all thresholds passed
- [x] Final exam 01: `exam-01.js` on local nopCommerce, all thresholds passed
