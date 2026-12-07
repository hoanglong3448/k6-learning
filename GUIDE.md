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
- k6 sends only the requests you write. `http.get` on a web page downloads the HTML and stops there; it does not load the page's images, CSS and JavaScript the way a browser does. To include them you script those requests yourself or record them (lesson 8).
- Writing and running scripts is free. Running large tests on Grafana's cloud is the paid part (lesson 7), much like JMeter is free but hosted load generators cost money.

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

The course video goes through every line of the summary. The rest of the lines mean:

| Metric | Meaning |
|--------|---------|
| `data_received`, `data_sent` | Bytes downloaded from and uploaded to the server |
| `http_req_blocked` | Time waiting for a free connection slot before the request could start |
| `http_req_connecting` | Time to open the TCP connection |
| `http_req_tls_handshaking` | Time to set up the TLS (HTTPS) session |
| `http_req_sending` | Time to send the request |
| `http_req_waiting` | Time waiting for the first byte of the answer (server processing time) |
| `http_req_receiving` | Time to download the answer |
| `iteration_duration` | Time for one full run of the default function, including `sleep()` |

`http_req_duration` = `http_req_sending` + `http_req_waiting` + `http_req_receiving`. It leaves out blocked, connecting and TLS time, which is why the first request of a test is often slower than the rest.

When the test time runs out, k6 does not cut off an iteration in the middle. It waits up to 30 seconds (`gracefulStop: 30s`, shown in the header of every run) for running iterations to finish, then stops them.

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

You can set the load on the command line. Each flag has a short form:

```powershell
k6 run -u 10 -d 30s scripts/01-first-test.js   # 10 VUs for 30 seconds (--vus, --duration)
k6 run -u 10 -i 20 scripts/01-first-test.js    # 20 iterations in total, shared by 10 VUs (--iterations)
```

With `-i 20` the 10 VUs share the 20 iterations: a fast VU can run more of them than a slow one.

The same settings can live in the script, in `options`. File `scripts/02a-options.js`:

```javascript
import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1);
}
```

```powershell
k6 run scripts/02a-options.js
```

Check: the header says `10 looping VUs for 30s`. A flag on the command line overrides the value in `options`.

To change the number of VUs during the test, use `stages`. File `scripts/02-options-stages.js`:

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

5. Open the run in the web app. A test started from the command line is read-only there: you can rerun it, but not change its script or settings.
6. To edit a test in the browser, create one there: **Create new test → Script editor**, paste a script, change it (for example lower the VUs or the stage durations) and click **Create and run**. The other choice, **Test builder**, builds the requests with a form instead of code.

Why the cloud at all: one laptop cannot generate the load of thousands of users, and results from a single machine inside your own network do not show what users in other countries see. In the cloud you can pick where the load comes from:

```javascript
export const options = {
  cloud: {
    distribution: {
      ashburn: { loadZone: 'amazon:us:ashburn', percent: 50 },
      singapore: { loadZone: 'amazon:sg:singapore', percent: 50 },
    },
  },
};
```

The free tier has limits on VUs and test runs. In the 2022 course video the free plan allowed 50 cloud runs a month and the cheapest paid plan was 99 USD a month for 100 VUs; check the current Grafana Cloud pricing page before you plan a big test.

## Lesson 8: Record a session

The k6 Browser Recorder Chrome extension used to be the usual choice. Grafana now recommends Grafana k6 Studio, a free desktop app:

1. Download k6 Studio: https://grafana.com/docs/k6-studio/
2. Click Record and use `quickpizza.grafana.com` as a normal visitor would (click "Pizza, Please!").
3. Stop the recording, generate a script and save it as `scripts/03-recorded.js`.
4. Run it with `k6 run`.

Another option: export a HAR file from the browser's DevTools (Network tab → Save all as HAR) and convert it to a script in k6 Studio.

In the course video the old Chrome extension uploaded the recording straight to k6 Cloud. There it showed two views: a builder view (the requests as a list you can click through) and the script view. The uploaded test was read-only, so to change it you used **Create a test from script**, edited the VUs and duration, and saved.

Whichever tool you use, do not trust a recorded script as it is:

- The recorder tries to correlate dynamic values (tokens, ids) for you, but it misses some. Lesson 21 shows how to do it by hand.
- Run the script with 1 VU first, then with several VUs and different data, before you use it for a real load test.
- Check the load settings the recorder put in. k6 Studio gave my script 20 VUs for 5 minutes 30 seconds, too much for a public demo site.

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

`check` also returns `true` when every condition passed and `false` otherwise, so you can act on the result. The course video uses it to log what came back. File `scripts/04c-check-result.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export default function () {
  const res = http.get('https://quickpizza.grafana.com/api/names');

  const ok = check(res, { 'status is 500': (r) => r.status === 500 });

  if (ok) {
    console.log('yes, it is 500');
  } else {
    console.log(`no, it is ${res.status}`);
  }

  sleep(1);
}
```

Check: the log shows `no, it is 200` and the summary shows `✗ status is 500`. Change the condition to `200` and run again: the log says `yes` and the mark turns to `✓`.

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

- You only log in once. `k6 cloud login --token ...` saves the token in the k6 config file, so later cloud runs reuse it.
- Cloud numbers won't match local numbers. The cloud load generator is in a different place on the network, so response times change.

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

### Part 2: sequential requests vs `http.batch` (what the video shows)

The video compares two groups. `individualRequests` sends three GETs one after another. `batchRequests` sends the same three with `http.batch`, which fires them in parallel. The thresholds use `group_duration`, which is the time of the whole group, instead of the time of each request.

File `scripts/06b-group-batch.js`:

```javascript
import http from 'k6/http';
import { group, sleep } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';

export const options = {
  thresholds: {
    'group_duration{group:::individualRequests}': ['avg < 1000'],
    'group_duration{group:::batchRequests}': ['avg < 1000'],
    // sleep(1) alone makes the iteration longer than 1s, so this one fails on purpose
    iteration_duration: ['avg < 1000'],
  },
};

export default function () {
  group('individualRequests', function () {
    http.get(`${BASE_URL}/`);
    http.get(`${BASE_URL}/api/names`);
    http.get(`${BASE_URL}/api/quotes`);
  });

  group('batchRequests', function () {
    http.batch([
      ['GET', `${BASE_URL}/`],
      ['GET', `${BASE_URL}/api/names`],
      ['GET', `${BASE_URL}/api/quotes`],
    ]);
  });

  sleep(1);
}
```

The video calls `test-api.k6.io/public/crocodiles/`, which Grafana has shut down, so I used QuickPizza pages instead.

My run (1 VU, 1 iteration, `results/06b-group-batch.log`): batch 230ms, individual 1.21s, iteration 2.44s, exit code 99. The batch group is about 5 times faster because the requests overlap. `iteration_duration` fails as expected because of the 1s sleep. My individual group also went over 1s, since the first request has to open the connection.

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

### Part 2: an object with a `users` list (what the video shows)

In the video the JSON file is an object, `{ "users": [ ... ] }`, with 20 users, so the loader returns `.users`. The script prints the first two users, then loops over all of them.

`data/users-object.json` (20 dummy users, user01/pass01 to user20/pass20):

```json
{
  "users": [
    { "username": "user01", "password": "pass01" },
    { "username": "user02", "password": "pass02" }
  ]
}
```

File `scripts/07b-data-json-loop.js`:

```javascript
import { SharedArray } from 'k6/data';

// Without SharedArray every VU would run this function and keep its own copy of the file
const data = new SharedArray('some data name', function () {
  return JSON.parse(open('../data/users-object.json')).users;
});

export default function () {
  console.log(data[0].username);
  console.log(data[0].password);
  console.log(data[1].username);
  console.log(data[1].password);

  for (const user of data) {
    console.log(JSON.stringify(user));
  }
}
```

Check: the console shows user01, user02, then all 20 rows (`results/07b-data-json-loop.log`).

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
// Option 1: import papaparse straight from the URL
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';
// Option 2: download index.js next to the script and import it locally
// import papaparse from './papaparse.js';

const users = new SharedArray('users-csv', function () {
  return papaparse.parse(open('../data/users.csv'), { header: true, skipEmptyLines: true }).data;
});

export const options = { vus: 2, iterations: 4 };

export default function () {
  // console.log on an object prints nothing useful, so turn each row into a string first
  for (const row of users) {
    console.log(JSON.stringify(row));
  }

  // Math.floor rounds down, so the index is always 0 .. length-1
  const user = users[Math.floor(Math.random() * users.length)];
  console.log(`Logging in as ${user.username} (typeof password: ${typeof user.password})`);

  const res = http.post(
    'https://quickpizza.grafana.com/api/users/token/login',
    JSON.stringify(user),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
}
```

k6 can't read CSV by itself, so the video uses the papaparse library. You can import it from the URL, or download `index.js`, put it next to the script and import it as `./papaparse.js`. `header: true` turns each row into an object keyed by the column names.

`console.log(row)` doesn't show what's inside an object, so the loop prints `JSON.stringify(row)`. `typeof` tells you the type of a value; CSV values always come back as strings.

In the video the login POST to `test.k6.io/login.php` returns 403 because that demo site rejects the request. The QuickPizza login here returns 200 (`results/08-data-csv.log`).

## Lesson 14: Unique data

Lessons 12 and 13 pick a random row, so two VUs can end up with the same one. To give every iteration a different row, use `k6/execution`.

File `scripts/09-unique-data.js` (reuses `data/users-object.json` from lesson 12):

```javascript
import http from 'k6/http';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const users = new SharedArray('users', function () {
  return JSON.parse(open('../data/users-object.json')).users;
});

export const options = {
  scenarios: {
    'use-all-the-data': {
      executor: 'shared-iterations',
      vus: 4,
      iterations: 16, // must be <= users.length, or the last rows are undefined
      maxDuration: '1h',
    },
  },
};

export default function () {
  // iterationInTest is unique across ALL VUs (0, 1, 2, ...), also in the cloud
  const user = users[exec.scenario.iterationInTest];
  console.log(`VU ${exec.vu.idInTest}: ${JSON.stringify(user)}`);
  http.get('https://quickpizza.grafana.com/');
}
```

Check: the log shows 16 different users and none of them twice (`results/09-unique-data.log`).

`shared-iterations` means the 4 VUs share one pool of 16 iterations. They don't get 4 each. A VU that starts first or finishes fast takes more of them; in the video VU 1 ran 5 times. In my run they happened to split 4/4/4/4. Either way, each iteration gets its own row because the counter is shared by all VUs.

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

  // A variable you didn't pass with -e is undefined
  if (__ENV.MESSAGE) {
    console.log(`MESSAGE: ${__ENV.MESSAGE}`);
  } else {
    console.log('MESSAGE is undefined');
  }
}
```

```powershell
k6 run -e BASE_URL=https://quickpizza.grafana.com -e MESSAGE="for test hihi" scripts/10-env.js
```

- Repeat `-e` once for each variable. The name can't contain spaces.
- Put the value in double quotes when it contains a space, like `"for test hihi"`.
- If you run without `-e MESSAGE=...`, the script prints `MESSAGE is undefined`.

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

### The three kinds of import (what the video shows)

The video puts all three side by side: a built-in k6 module, a file you wrote, and a remote file served over https. A remote module is just a `.js` file on a website; open the jslib URL in a browser and you see the code.

3. File `lib/utils.js`:

```javascript
export function randomIntBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}
```

4. File `scripts/11b-modules-three-kinds.js`:

```javascript
import http from 'k6/http'; // 1. built-in k6 module
import { randomIntBetween } from '../lib/utils.js'; // 2. local file module
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js'; // 3. remote https module

export default function () {
  console.log('randomIntBetween(3, 50):', randomIntBetween(3, 50));
  console.log('randomIntBetween(3, 50):', randomIntBetween(3, 50));
  console.log('randomIntBetween(3, 50):', randomIntBetween(3, 50));

  console.log('randomString(5):', randomString(5));
  console.log('randomString(5):', randomString(5));

  const res = http.get('https://quickpizza.grafana.com/api/names');
  console.log('status:', res.status);
}
```

Check: a different number between 3 and 50 on each line and a random 5-letter string each time (`results/11b-modules-three-kinds.log`). The video uses k6-utils 1.0.0; I used 1.4.0, which also has `randomIntBetween` if you don't want to write your own.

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

The video runs it with 1 VU and 5 iterations from the command line, which overrides `options`, so the order is easy to read:

```powershell
cd scripts
k6 run -u 1 -i 5 12-lifecycle.js
```

You get `setup` once, `default` five times, then `teardown` once (`results/12-lifecycle-cli.log`). `init` still shows up a few extra times because k6 also runs the init code to read the options and to prepare setup and teardown.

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
| `externally-controlled` | Changed by hand while the test runs | Removed in k6 v2 (see below) |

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

### More detail from the video

- `shared-iterations` with `vus: 10, iterations: 200, maxDuration: '30s'`: the 10 VUs share 200 iterations. They don't each do 20; a fast VU takes more. If 30s runs out first, the rest is dropped.
- `per-vu-iterations` with `iterations: 20, maxDuration: '20s'`: each VU does exactly 20.
- `ramping-vus` is the one you use most. Real users never arrive all at once, so you ramp up. `startVUs: 0`, then `{ duration: '20s', target: 10 }` adds about one VU every 2 seconds, and `{ duration: '10s', target: 0 }` ramps down.
- `constant-arrival-rate` with `rate: 30, timeUnit: '1s'`: k6 starts 30 iterations every second, however long they take. `preAllocatedVUs` are ready at the start; if they're all busy, k6 adds more, up to `maxVUs`. If even `maxVUs` isn't enough, the rate isn't reached and k6 counts `dropped_iterations`.
- `ramping-arrival-rate` changes the rate in stages. The video's example (from the k6 docs):

```javascript
export const options = {
  discardResponseBodies: true,
  scenarios: {
    contacts: {
      executor: 'ramping-arrival-rate',
      startRate: 300,          // 300 iterations per timeUnit at the start
      timeUnit: '1m',          // so: 300 per minute
      preAllocatedVUs: 2,
      maxVUs: 50,
      stages: [
        { target: 300, duration: '1m' }, // stay at 300/min for 1 minute
        { target: 600, duration: '2m' }, // ramp up to 600/min over 2 minutes
        { target: 600, duration: '4m' }, // hold 600/min for 4 minutes
        { target: 60, duration: '2m' },  // ramp down to 60/min over 2 minutes
      ],
    },
  },
};
```

I didn't run this one against QuickPizza because 600 iterations a minute is too much for a shared demo site.

### `externally-controlled` (doesn't work on k6 v2)

The video's last executor lets you change a running test from a second terminal:

```javascript
scenarios: {
  contacts: { executor: 'externally-controlled', vus: 10, maxVUs: 50, duration: '10m' },
},
```

Then, in another terminal: `k6 status`, `k6 scale --vus 20`, `k6 pause`, `k6 resume`.

I tried it on k6 v2.4.0. The run stops straight away with `unknown executor type 'externally-controlled'`, and `k6 status`/`scale`/`pause`/`resume` are no longer commands (`results/13b-external-control-k6v2-error.log`). So the version I have no longer supports either of them. To watch a test while it runs, use the web dashboard from lesson 5. If you really need this feature, install an older k6 like the one in the video.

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

- Without `exec`, a scenario runs `export default function`. If the script has no default function and a scenario has no `exec`, k6 refuses to start: `executor contacts01: function 'default' not found in exports`. Each scenario has to point at a function it can find.
- Scenarios run at the same time unless you add `startTime`. The video starts the second one at 10s. To run them one after another, set `startTime` to the first scenario's duration (for example `'30s'`).
- Check: `readers` starts 10 seconds after `browsers` (`results/14-multi-scenarios.log`).

## Lesson 20: Debug a script

| Goal | Command or code |
|------|-------------|
| Run exactly once with 1 VU | `k6 run -u 1 -i 1 scripts/x.js` |
| Print to the log | `console.log(res.status, res.body)` |
| See full requests and responses | `k6 run --http-debug="full" -i 1 scripts/x.js` |
| See headers only | `k6 run --http-debug -i 1 scripts/x.js` |
| Write the log to a file | `k6 run --console-output=results/debug.log scripts/x.js` |

Exercise: run `scripts/11-modules.js` with `--http-debug="full"` and find the `Authorization: Token ...` header in the log.

`--http-debug` shows the request and response headers. `--http-debug="full"` adds the response body. With 20 requests and long HTML pages the log gets hard to scroll through, which is why the video moves on to a proxy.

### Look at the traffic in a web debugging proxy (Fiddler)

A proxy such as Fiddler (port 8888), Charles (8888) or mitmproxy (8080) shows each request in a window, with tabs for headers, body and raw text. Start the proxy, then point k6 at it through environment variables, in the same terminal:

```powershell
$env:HTTP_PROXY="http://localhost:8888"; $env:HTTPS_PROXY="http://localhost:8888"
k6 run --insecure-skip-tls-verify -u 1 -i 1 scripts/01-first-test.js
```

- Set both variables, or you only capture one kind of traffic.
- The proxy decrypts HTTPS with its own certificate. If k6 rejects it, `--insecure-skip-tls-verify` gets past that. Only use it while debugging.
- Turn the proxy off before a real load test (`$env:HTTP_PROXY=""; $env:HTTPS_PROXY=""`). It slows every request down and can't keep up with many VUs.

I don't have Fiddler on this machine, so I haven't tried this part myself.

### Don't trust a green run

The point the teacher makes at the end: a run that finishes with green ticks doesn't prove the script did what you think. In a functional automation test you check one user and one value. In a load test many users run at once, so make sure all of them really logged in, really created data, and really got the right response. Use checks on the response content, run with 1 VU and `--http-debug` first, then scale up. Exam 02 is my example: a 1-VU run passed, but with more VUs and iterations about 75% of logins returned 401 (the AWSALB problem in lesson 22). Only the checks caught it.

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
| HTML (selector, shorter) | `res.html().find('input[name=csrf]').first().attr('value')` |
| Text between two markers | `findBetween(res.body, 'left', 'right')` from `https://jslib.k6.io/k6-utils/1.4.0/index.js` |

### What the video adds

#### JSON

A parsed JSON object works like nested arrays: `data.users[0]` is the first user, `data.users[1].name` the name of the second, `data.users[0].password` the password of the first. Indexes start at 0, so with two users there is no `users[2]`.

#### HTML pages

For a web app, the value you need is often hidden in the page. The video records a login on nopCommerce (localhost:5000) with the cloud recorder. The login page contains a hidden `__RequestVerificationToken` input that changes every time, and the recorder writes the correlation for you:

```javascript
vars['__RequestVerificationToken1'] = response
  .html()
  .find('input[name=__RequestVerificationToken]')
  .first()
  .attr('value');
```

The next POST sends it back with the email and password: ``__RequestVerificationToken: `${vars['__RequestVerificationToken1']}` ``. My `exam-01.js` uses the same pattern in `verificationToken()`. The other option is `findBetween`: give it the text just before the value and the text just after it.

File `scripts/15b-extract-html.js` tries both on the QuickPizza home page (nopCommerce is no longer installed on this machine):

```javascript
import http from 'k6/http';
import { check } from 'k6';
import { findBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

export const options = { vus: 1, iterations: 1 };

export default function () {
  const res = http.get('https://quickpizza.grafana.com/');

  // 1. CSS selector, the same pattern the recorder wrote for nopCommerce:
  //    response.html().find('input[name=__RequestVerificationToken]').first().attr('value')
  const description = res.html().find('meta[name=description]').first().attr('content');

  // 2. findBetween: the text between a left and a right marker
  const title = findBetween(res.body, '<title>', '</title>');

  console.log(`description: ${description}`);
  console.log(`title: ${title}`);

  check(res, {
    'status 200': (r) => r.status === 200,
    'found description': () => description === 'QuickPizza',
    'found title': () => title === 'QuickPizza',
  });
}
```

Check: both values print as `QuickPizza` and all three checks pass (`results/15b-extract-html.log`).

#### Did the login really work?

A recorded script can return 200 on every request and still not be logged in. The recorder also left `vus: 10, duration: '5m'` in the options, so the first debug run flooded the screen. Comment the options out so it runs once. Then, to check the login, the teacher logs `response.body` after the POST, copies it into a `.html` file and opens it in a browser. If the page header shows "Log out", the login worked. Then he types a wrong password on purpose and runs again: the status is still 200, but the page shows a login error. So check the page content, not only the status.

#### Fiddler and localhost

Fiddler didn't capture the requests to `localhost`, only those to public sites. The video doesn't solve this. A common workaround is to call the machine by name or IP instead of `localhost`; I haven't tried it.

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
- [x] Lesson 6: `02-options-stages.js`, `02a-options.js`
- [x] Lesson 7: log in to k6 Cloud, run one test in the cloud
- [x] Lesson 8: `03-recorded.js` from k6 Studio
- [x] Lesson 9: `04-checks.js`, `04c-check-result.js`
- [x] Lesson 10: `05-thresholds.js`
- [x] Lesson 11: `06-groups.js`, `06b-group-batch.js`
- [x] Lesson 12: `07-data-json.js`, `07b-data-json-loop.js`
- [x] Lesson 13: `08-data-csv.js`
- [x] Lesson 14: `09-unique-data.js`
- [x] Lesson 15: `10-env.js`
- [x] Lesson 16: `lib/auth.js` + `11-modules.js`, `lib/utils.js` + `11b-modules-three-kinds.js`
- [x] Lesson 17: `12-lifecycle.js`
- [x] Lesson 18: `13-executors.js` (`externally-controlled` not available in k6 v2)
- [x] Lesson 19: `14-multi-scenarios.js`
- [x] Lesson 20: debug with `--http-debug`
- [x] Lesson 21: `15-correlation.js`, `15b-extract-html.js`
- [x] Lesson 22 (practice): `16-final.js`
- [x] Final exam 02: `exam-02.js`, all thresholds passed
- [x] Final exam 01: `exam-01.js` on local nopCommerce, all thresholds passed
