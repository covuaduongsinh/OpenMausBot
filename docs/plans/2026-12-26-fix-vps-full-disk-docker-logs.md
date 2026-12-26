# Kế hoạch xử lý VPS đầy ổ đĩa do log Docker (Noteriv worker)

- **Ngày lập:** 26/12/2026
- **Trạng thái:** Hoàn tất
- **VPS Host:** `217.15.160.118`

## 1. Nguyên nhân

- Container `compose-parse-mobile-card-ue7dq8-noteriv-worker-1` (dịch vụ Noteriv) ghi lặp lỗi Redis
  `ReplyError: OOM command not allowed when used memory > 'maxmemory'` do Redis của Noteriv đặt
  `maxmemory 100mb`, `maxmemory-policy noeviction` (71.572 key, không có TTL).
- Docker dùng log driver `json-file` không giới hạn, nên file log của worker phình lên **~119 GB**,
  làm ổ đĩa 290 GB đầy 100%. SQLite của OpenMausBot không ghi được và báo
  `cannot rollback - no transaction is active`.

## 2. Đã xử lý

1. Truncate file log 119 GB của Noteriv worker → giải phóng 119 GB.
2. Restart service `omb` của OpenMausBot để xoá trạng thái kẹt → container `healthy`.
3. Nâng giới hạn Redis Noteriv trong `/etc/dokploy/compose/compose-parse-mobile-card-ue7dq8/code/web/infra/docker-compose.prod.yml`
   (có backup `.bak-20261226`): `maxmemory 100mb → 512mb`, `mem_limit 160m → 768m`; recreate chỉ service Redis.
4. Thêm script `/usr/local/bin/docker-log-guard.sh` + cron `/etc/cron.d/docker-log-guard` chạy mỗi 5 phút:
   truncate mọi file log container > 100 MB (ghi audit vào `/var/log/docker-log-guard.log`).
5. Tạo `/etc/docker/daemon.json` đặt mặc định `json-file`, `max-size 50m`, `max-file 3`;
   `systemctl reload docker` (áp dụng cho container tạo mới sau lần restart Docker kế tiếp).
6. Kiểm tra: ổ đĩa còn **120 GB (59%)**, Redis Noteriv `maxmemory 512mb` và `PONG`,
   log worker không tăng trở lại, `https://mausbot.dsc.edu.vn/api/health` OK (`0.1.215`).

## 3. Lưu ý vận hành

- `daemon.json` chỉ có hiệu lực với container mới sau khi `dockerd` khởi động lại; cron guard là lớp bảo vệ
  cho toàn bộ container hiện có (kể cả mới) nên không cần restart Docker ngay.
- Khi nào cần xử lý gốc rễ của Noteriv (tích tụ job trong Redis/BullMQ) thì nên xem riêng app đó.
