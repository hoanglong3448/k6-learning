# Cài đặt repo K6-Learning trên máy mới

Repo này dùng để tự học k6 (performance test). Bài học từng bước nằm trong [GUIDE.md](GUIDE.md), ngay trong repo.

## Repo có gì

| Thứ | Ở đâu |
| --- | --- |
| Hướng dẫn từng bài (tiếng Việt) | `GUIDE.md` |
| Script k6 theo từng bài | `scripts/` |
| Dữ liệu test (json, csv) | `data/` |
| Module dùng chung | `lib/` |
| Kết quả chạy, report HTML (không commit) | `results/` |
| Kiểm tra công cụ | `setup/check-tools.ps1` |
| Script cài đặt tự động | `bootstrap.ps1` |

## Cách 1: có repo trên GitHub (khuyên dùng)

Trên máy hiện tại, đẩy repo lên GitHub cá nhân (để **private**):

```powershell
git remote add origin https://github.com/<tai-khoan>/k6-learning.git
git push -u origin master
```

Trên máy mới, mở PowerShell:

```powershell
winget install --id Git.Git --exact
# mở lại PowerShell để git có trong PATH
git clone https://github.com/<tai-khoan>/k6-learning.git C:\K6-Learning
cd C:\K6-Learning
Set-ExecutionPolicy -Scope Process Bypass
.\bootstrap.ps1 -SkipRepo      # chỉ cài công cụ, repo đã có rồi
```

## Cách 2: không có GitHub

`bootstrap.ps1` chứa sẵn toàn bộ repo bên trong, kể cả `GUIDE.md`. Chỉ cần mang file này sang máy mới (USB, email, Google Drive...).

```powershell
cd $HOME\Downloads
Get-FileHash .\bootstrap.ps1        # so với mã hash ghi trong lần tạo gần nhất
Set-ExecutionPolicy -Scope Process Bypass
.\bootstrap.ps1
```

Script sẽ:

1. Cài bằng winget những công cụ chưa có: Git, VS Code, k6, k6 Studio.
2. Tạo lại repo ở `C:\K6-Learning` và tạo commit đầu tiên.
3. Chạy `setup\check-tools.ps1` để báo những gì còn thiếu.

Tùy chọn: `-Path D:\hoc\k6` để đổi thư mục, `-SkipInstall` để không cài công cụ, `-SkipRepo` để không tạo repo.

## Việc phải làm tay sau khi chạy script

1. **Đóng và mở lại** PowerShell / VS Code, rồi chạy `k6 version` để kiểm tra (Bài 3 trong GUIDE.md).
2. **Extension k6 cho VS Code** (không bắt buộc): tìm "k6" trong tab Extensions.
3. **Grafana Cloud k6** (nếu học tới bài Cloud): đăng ký tài khoản, rồi `k6 cloud login`.
4. **Git:** nếu script báo chưa cấu hình, chạy `git config --global user.name "Ten"` và `git config --global user.email "email"`, rồi commit.

## Khi repo thay đổi

`bootstrap.ps1` là ảnh chụp của repo lúc tạo. Sau khi sửa và commit repo, tạo lại nó bằng:

```powershell
powershell -ExecutionPolicy Bypass -File setup\make-bootstrap.ps1
```
