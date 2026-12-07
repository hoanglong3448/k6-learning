# Local nopCommerce for Final exam 01

Final exam 01 must run against a nopCommerce store installed on your own machine. These steps set one up with Docker.

## 1. Install WSL and Docker Desktop (one time, needs admin + restart)

Open **PowerShell as Administrator**:

```powershell
wsl --install
```

Restart Windows, then (normal PowerShell):

```powershell
winget install --id Docker.DockerDesktop -e
```

Start Docker Desktop from the Start menu and wait until it says *Engine running*. Check:

```powershell
docker version
```

## 2. Start nopCommerce

From the repo root:

```powershell
docker compose -f nopcommerce/docker-compose.yml up -d
```

Open http://localhost:5000. The first visit shows the install wizard:

| Field | Value |
|---|---|
| Admin email / password | anything you like (local only) |
| Create sample data | checked (the exam needs products) |
| Database | Microsoft SQL Server |
| Server name | `nop_db` |
| Database name | `nopcommerce` |
| SQL authentication | username `sa`, password `Nop_local_Passw0rd` |
| Create database if it doesn't exist | checked |

Click **Install** and wait about a minute. The app restarts itself after the install
(the compose file has `restart: unless-stopped`); refresh until the store home page appears.
If it keeps showing the install page, run `docker restart nopcommerce-nop_web-1`.

I first tried PostgreSQL, but the install failed with `type "citext" does not exist`
even after I created the extension, so the compose file uses SQL Server.

## 3. Run the exam

Warm the store up first (open a few pages in the browser). Right after a restart the .NET app
is cold, and the first logins take ~6 s, which fails the login p(95) threshold.

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="results/exam-01-report.html"
k6 run -e BASE_URL=http://localhost:5000 scripts/exam-01.js 2>&1 | Tee-Object results/exam-01.log
```

Expected: all thresholds ✓, exit code 0, `iterations{scenario:shopping_users}` = 50.

## 4. Stop

```powershell
docker compose -f nopcommerce/docker-compose.yml down       # keep data
docker compose -f nopcommerce/docker-compose.yml down -v    # delete data too
```

## 5. Clean up the machine (optional)

Docker and WSL are only needed for exam 01. After the exam passed I removed them with:

```powershell
docker compose -f nopcommerce/docker-compose.yml down -v
docker system prune -af --volumes                          # remove the images
winget uninstall --id Docker.DockerDesktop -e
wsl --uninstall                                            # remove the WSL package
```

To switch the WSL Windows features off as well, run in **PowerShell as Administrator**, then restart:

```powershell
Disable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart
Disable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
```

To run exam 01 again later, start over from step 1.
