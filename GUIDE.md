# Hướng dẫn học k6 từng bước

Hướng dẫn tự học k6 qua 22 bài, từ cài đặt đến correlation.
Mỗi bài có: mục tiêu, các bước làm, code mẫu (tiếng Anh), lệnh chạy, và cách kiểm tra mình làm đúng.

> **Ghi chú**
> - Nhiều tài liệu cũ dùng các trang `test.k6.io` – các trang này **đã ngừng**. Ở đây dùng **QuickPizza** thay thế: `https://quickpizza.grafana.com`.
> - QuickPizza là trang công cộng, **giữ số VU nhỏ (≤ 10)** khi tập. Không chạy tải nặng lên trang người khác.

## Tài khoản demo QuickPizza (dùng cho bài có login)

| Thông tin | Giá trị |
|-----------|---------|
| Base URL  | `https://quickpizza.grafana.com` |
| Username  | `default` |
| Password  | `12345678` |
| Header token | `Authorization: Token <token>` |

---

## Bài 0 – Chuẩn bị repo (đã làm sẵn)

Repo đã được tạo tại `C:\K6-Learning`:

```
K6-Learning/
├─ GUIDE.md      ← file này
├─ README.md
├─ scripts/      ← mỗi bài 1 file script
├─ data/         ← file dữ liệu test (json, csv)
├─ lib/          ← module dùng chung
└─ results/      ← kết quả chạy (không commit)
```

**Bạn làm:**

1. Mở repo trong VS Code:
   ```powershell
   code C:\K6-Learning
   ```
2. Cài extension gợi ý code k6 cho VS Code (không bắt buộc): tìm **"k6"** trong tab Extensions.
3. Sau mỗi bài, commit lại để lưu tiến độ:
   ```powershell
   git add .
   git commit -m "Lesson 4: first k6 test"
   ```

---

## Bài 1–2 – k6 là gì

Chỉ cần hiểu, chưa cần code.

- **k6** là công cụ test hiệu năng (load test) chạy bằng dòng lệnh, viết script bằng **JavaScript**.
- Nó giả lập nhiều người dùng ảo (**VU – Virtual User**) gọi API/web cùng lúc, rồi đo thời gian phản hồi, tỉ lệ lỗi.
- **k6 KHÔNG phải:** không chạy trong trình duyệt (trừ module browser riêng), **không phải Node.js** → không dùng được `npm` package như `axios`, `fs`.

**Các loại test hay gặp:**

| Loại | Ý nghĩa |
|------|---------|
| Smoke test | Vài VU, chạy nhanh, kiểm tra script có chạy được không |
| Load test | Tải bình thường như thực tế |
| Stress test | Tăng tải vượt mức để tìm điểm gãy |
| Spike test | Tải tăng vọt đột ngột |
| Soak test | Tải vừa nhưng chạy rất lâu (hàng giờ) để tìm rò rỉ bộ nhớ |

---

## Bài 3 – Cài đặt k6

1. Mở PowerShell, chạy:
   ```powershell
   winget install k6 --source winget
   ```
   (Cách khác: tải file `.msi` ở trang https://grafana.com/docs/k6/latest/set-up/install-k6/ rồi bấm cài.)
2. **Đóng và mở lại** PowerShell / VS Code.
3. Kiểm tra:
   ```powershell
   k6 version
   ```
   ✅ Thấy dòng kiểu `k6 v1.x.x ...` là xong.

---

## Bài 4 – Chạy test k6 đầu tiên

1. Tạo file `scripts/01-first-test.js`:

```javascript
import http from 'k6/http';
import { sleep } from 'k6';

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1); // think time: wait 1 second like a real user
}
```

2. Chạy:
   ```powershell
   k6 run scripts/01-first-test.js
   ```
3. ✅ Cuối màn hình có bảng kết quả, `http_req_failed` = `0.00%`.

**Hiểu code:** hàm `export default function` là việc mỗi VU làm lặp đi lặp lại. Mặc định k6 chạy **1 VU, 1 lần**.

Mẹo: lệnh `k6 new scripts/test.js` tạo sẵn file mẫu.

---

## Bài 5 – Đọc kết quả (metrics)

Chạy lại bài 4 với 5 VU trong 20 giây:

```powershell
k6 run --vus 5 --duration 20s scripts/01-first-test.js
```

Các số quan trọng trong bảng kết quả:

| Metric | Ý nghĩa |
|--------|---------|
| `http_req_duration` | Thời gian 1 request (quan trọng nhất). Xem `avg`, `p(90)`, `p(95)` |
| `http_req_failed` | Tỉ lệ request lỗi (status ≥ 400 hoặc lỗi mạng) |
| `http_reqs` | Tổng số request và số request/giây |
| `iterations` | Số lần hàm default chạy xong |
| `vus`, `vus_max` | Số VU đang chạy / tối đa |
| `checks` | Tỉ lệ check đạt (học ở Bài 9) |

**p(95) = 300ms** nghĩa là: 95% request xong trong vòng 300ms. Thường người ta đặt tiêu chí theo p(95), không theo `avg`.

Lưu kết quả ra file để xem lại:

```powershell
k6 run --vus 5 --duration 20s --out json=results/lesson05.json scripts/01-first-test.js
```

Xem dashboard trên web (k6 bản mới có sẵn):

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="results/lesson05-report.html"
k6 run --vus 5 --duration 30s scripts/01-first-test.js
```

Mở `http://localhost:5665` trong lúc test chạy, và file HTML trong `results/` sau khi chạy xong.

---

## Bài 6 – Options và Stages

Thay vì gõ `--vus` trên dòng lệnh, đặt cấu hình ngay trong script bằng `options`.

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

✅ Trong lúc chạy, số VU tăng dần 0 → 5 rồi giảm về 0.

**Bài tập:** đổi `stages` để mô phỏng **spike test** (vd. 1 VU → 10 VU trong 5s → về 1).

---

## Bài 7 – k6 Cloud và giá

k6 Cloud nay là **Grafana Cloud k6**. Có gói miễn phí (giới hạn số VU-giờ mỗi tháng).

1. Đăng ký tài khoản Grafana Cloud.
2. Vào **Testing & synthetics → Performance → Settings** lấy **API token**.
3. Đăng nhập từ máy:
   ```powershell
   k6 cloud login --token <YOUR_TOKEN>
   ```
4. Chạy test trên cloud:
   ```powershell
   k6 cloud run scripts/02-options-stages.js
   ```
   Hoặc chạy trên máy nhưng gửi kết quả lên cloud:
   ```powershell
   k6 run --out cloud scripts/02-options-stages.js
   ```

⚠️ Không commit token vào git.

---

## Bài 8 – Ghi lại thao tác (recording)

Trước đây hay dùng extension **k6 Browser Recorder** (Chrome). Hiện nay Grafana khuyên dùng **Grafana k6 Studio** (ứng dụng desktop, miễn phí):

1. Tải k6 Studio: https://grafana.com/docs/k6-studio/
2. Bấm **Record**, thao tác trên trang `quickpizza.grafana.com` (bấm "Pizza, Please!").
3. Dừng → **Generate script** → lưu thành `scripts/03-recorded.js`.
4. Chạy thử bằng `k6 run`.

Cách khác: xuất file **HAR** từ DevTools trình duyệt (tab Network → Save all as HAR) rồi chuyển sang script trong k6 Studio.

---

## Bài 9 – check()

`check` dùng để kiểm tra response có đúng không (giống assertion). **Check sai không làm dừng test**, chỉ ghi lại tỉ lệ.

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

✅ Kết quả có dòng `✓ status is 200` và `checks......: 100.00%`.

**Bài tập:** viết 1 check cố tình sai (vd. `r.status === 201`) để xem dấu `✗`.

---

## Bài 10 – Check và Threshold, chạy local và cloud

**Threshold** = tiêu chí đạt/trượt của cả bài test. Nếu vi phạm → k6 báo lỗi và trả **exit code ≠ 0** (dùng để chặn CI/CD).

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

✅ Có dấu ✓ cạnh các threshold, exit code = 0.
**Bài tập:** đổi thành `p(95)<10` → threshold trượt, exit code = 99.
Chạy trên cloud: `k6 cloud run scripts/05-thresholds.js` và xem kết quả threshold trên web.

---

## Bài 11 – Group và Threshold theo group

`group` gom nhiều request thành 1 bước nghiệp vụ (vd. "Trang chủ", "Đăng nhập") để xem số liệu riêng từng bước.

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

✅ Kết quả có các dòng `http_req_duration{group:::01_Home}` riêng.

---

## Bài 12 – Tham số hóa dữ liệu từ JSON

Mỗi VU dùng dữ liệu khác nhau, đọc từ file.

1. Tạo `data/users.json`:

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

⚠️ Đường dẫn trong `open()` tính từ **vị trí file script**, nên dùng `../data/...`.

---

## Bài 13 – Tham số hóa dữ liệu từ CSV

1. Tạo `data/users.csv`:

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

---

## Bài 14 – Dữ liệu không trùng (unique data)

Ở bài 12–13 lấy ngẫu nhiên → có thể 2 VU dùng chung 1 dòng. Muốn **mỗi lần lặp dùng 1 dòng khác nhau**, dùng `k6/execution`.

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

✅ Log cho thấy mỗi `row-x` xuất hiện **đúng 1 lần**.
Biến cũ hay gặp trong script cũ: `__VU` (số thứ tự VU, bắt đầu từ 1) và `__ITER` (số lần lặp của VU đó, bắt đầu từ 0).

---

## Bài 15 – Biến môi trường (env variables)

Dùng để đổi môi trường (dev/staging) mà không sửa code.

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

Mật khẩu / token cũng truyền bằng `-e` thay vì viết cứng trong code.

---

## Bài 16 – Import module

Tách code dùng chung ra `lib/` để script gọn.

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

Có thể import thư viện từ internet: `https://jslib.k6.io/...` (như papaparse ở Bài 13).

---

## Bài 17 – Vòng đời test (test life cycle)

| Giai đoạn | Chạy mấy lần | Dùng để |
|-----------|--------------|---------|
| **init** (code ngoài hàm) | 1 lần mỗi VU | import, đọc file, khai báo `options` |
| **setup()** | 1 lần trước test | chuẩn bị dữ liệu, lấy token |
| **default()** | lặp liên tục mỗi VU | phần tải chính |
| **teardown(data)** | 1 lần sau test | dọn dữ liệu |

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

✅ Xem thứ tự log: `init` in nhiều lần (mỗi VU 1 lần), `setup`/`teardown` chỉ 1 lần.

---

## Bài 18 – Scenario và Executor

**Executor** = cách k6 điều khiển tải.

| Executor | Điều khiển theo | Dùng khi |
|----------|-----------------|----------|
| `shared-iterations` | Tổng số lần lặp, chia cho các VU | Chạy hết N dòng dữ liệu |
| `per-vu-iterations` | Mỗi VU chạy N lần | Mỗi user làm đúng N lần |
| `constant-vus` | Số VU cố định trong thời gian | Load test đơn giản |
| `ramping-vus` | VU tăng/giảm theo stages | Giống `stages` ở Bài 6 |
| `constant-arrival-rate` | **Số request/giây** cố định | Mục tiêu kiểu "100 req/s" |
| `ramping-arrival-rate` | Số request/giây tăng/giảm | Tăng throughput dần |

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

✅ `iterations` ≈ 5/s × 30s = ~150.

---

## Bài 19 – Nhiều scenario cùng lúc

Mô phỏng nhiều nhóm người dùng làm việc khác nhau cùng lúc.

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

---

## Bài 20 – Debug script

| Cách | Lệnh / code |
|------|-------------|
| Chạy đúng 1 lần, 1 VU | `k6 run -u 1 -i 1 scripts/x.js` |
| In ra log | `console.log(res.status, res.body)` |
| Xem toàn bộ request/response | `k6 run --http-debug="full" -i 1 scripts/x.js` |
| Chỉ xem header | `k6 run --http-debug -i 1 scripts/x.js` |
| Ghi log ra file | `k6 run --console-output=results/debug.log scripts/x.js` |

**Bài tập:** chạy `scripts/11-modules.js` với `--http-debug="full"` và tìm header `Authorization: Token ...` trong log.

---

## Bài 21 – Correlation và dữ liệu động

**Correlation** = lấy giá trị từ response trước (token, id…) để dùng cho request sau. Đây là kỹ năng quan trọng nhất khi viết script thật.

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

Các cách lấy giá trị động:

| Nguồn | Code |
|-------|------|
| JSON body | `res.json('pizza.id')` |
| Header | `res.headers['Location']` |
| Cookie | `res.cookies['sessionid'][0].value` |
| HTML / text (regex) | `res.body.match(/name="csrf" value="(.+?)"/)[1]` |
| HTML (selector) | `import { parseHTML } from 'k6/html'` → `parseHTML(res.body).find('input[name=csrf]').attr('value')` |

---

## Bài 22 – Bài tổng hợp (tự luyện)

Tự viết một script dùng lại hết kiến thức ở trên, chạy với QuickPizza.

Gợi ý kết hợp: scenario + data từ file + correlation + check + threshold + group. Nếu bạn làm hết Bài 4–21 ở trên thì đã có đủ phần lớn kiến thức.

---

## Checklist tiến độ

- [x] Bài 3 – Cài k6, `k6 version` chạy được
- [x] Bài 4 – `01-first-test.js`
- [x] Bài 5 – Đọc metrics, xuất HTML report
- [x] Bài 6 – `02-options-stages.js`
- [x] Bài 7 – Đăng nhập k6 cloud, chạy 1 test trên cloud
- [ ] Bài 8 – `03-recorded.js` từ k6 Studio
- [x] Bài 9 – `04-checks.js`
- [x] Bài 10 – `05-thresholds.js`
- [x] Bài 11 – `06-groups.js`
- [x] Bài 12 – `07-data-json.js`
- [x] Bài 13 – `08-data-csv.js`
- [x] Bài 14 – `09-unique-data.js`
- [x] Bài 15 – `10-env.js`
- [x] Bài 16 – `lib/auth.js` + `11-modules.js`
- [x] Bài 17 – `12-lifecycle.js`
- [x] Bài 18 – `13-executors.js`
- [x] Bài 19 – `14-multi-scenarios.js`
- [x] Bài 20 – Debug bằng `--http-debug`
- [x] Bài 21 – `15-correlation.js`
- [x] Bài 22 – Bài tổng hợp
