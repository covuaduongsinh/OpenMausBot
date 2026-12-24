# Kế hoạch đồng bộ upstream lên v0.1.215

- **Ngày lập:** 24/12/2026
- **Trạng thái:** Hoàn tất
- **Upstream:** `https://github.com/milind-soni/OpenMausBot.git` (`upstream/main` = `89b40d455b`, v0.1.215)
- **Fork:** `https://github.com/covuaduongsinh/OpenMausBot.git` (`origin/main` = `bc1acd65f1`, v0.1.204 + tùy biến)

## 1. Hiện trạng

- Mốc chung (merge-base): `0fc1e69166` (v0.1.204, lần đồng bộ ngày 12/12/2026).
- Upstream có thêm **623 commit** (release `v0.1.204` → `v0.1.215`, 3551 file thay đổi):
  - Thay đổi lớn: Rooms Topics drawer, iCloud Calendar, Arabic language pack, chunked resumable backups, nhiều bản vá hiệu năng và ổn định.
- Fork có các tùy biến riêng (31 file so với merge-base):
  - Mở khoá Enterprise & Team files cho self-hosted (`enterprise/server/license.ts`, `server/enterprise.ts`, `server/config.ts`, `server/index.ts`, `src/state/config-status.ts`).
  - Self-hosted team people / bot access / share (`server/bot-visibility.ts`, `server/host/team-owners.ts`, `server/routes/team-owners.ts`, `server/index.ts`).
  - Liệt kê đầy đủ hội thoại team trên self-hosted (`src/state/team-chats.ts`).
  - Các test kiểm chứng (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
  - Kế hoạch trong `docs/plans/` và script `scripts/deploy-team-files.sh`.
  - File chưa track giữ nguyên: `.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`.
- Kiểm tra trước bằng `git merge-tree --write-tree --messages HEAD upstream/main`: **có 1 xung đột** ở `server/index.ts` (các file còn lại auto-merge).

## 2. Cách đồng bộ

Merge commit (`git merge --no-ff upstream/main`), giữ nguyên lịch sử public của `origin/main` để VPS và GitHub đồng bộ mượt, không force-push. Xung đột ở `server/index.ts` được resolve bằng cách lấy bản upstream mới nhất rồi áp lại các tùy biến của fork lên đúng vị trí mới.

## 3. Các bước thực hiện

1. Giữ nguyên các file chưa track (`.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`).
2. Thực thi `git merge --no-ff upstream/main`.
3. Resolve xung đột `server/index.ts`: áp lại toàn bộ tùy biến fork (SELF_HOSTED_TEAM, TEAM_FILES_TEAM, accessOf/yourAccess, team files route actor, teamOwners allowList, team-chats...) trên nền code upstream mới.
4. Rà soát các file fork tùy biến khác bị upstream sửa (license.ts, config.ts, enterprise.ts, host/team-owners.ts, routes/team-owners.ts, bot-visibility.ts, config-status.ts) để bảo đảm tùy biến còn nguyên và hợp với API mới.
5. Cập nhật dependencies: `CI=true pnpm install --frozen-lockfile --reporter=append-only`.
6. Kiểm tra sau merge:
   - Đối chiếu `git diff upstream/main HEAD --stat` để xác nhận tùy biến của fork còn nguyên vẹn.
   - Chạy typecheck (`tsc -p tsconfig.server.json --noEmit` và `tsc -b --noEmit`).
   - Chạy Vitest các file test của fork.
7. Cập nhật kết quả vào kế hoạch này, commit, và push lên GitHub (`git push origin main` và `git push origin --tags`).

## 4. Kết quả

- Merge commit `d50a111e48` ("Merge upstream v0.1.215 into fork"); `package.json` lên `0.1.215`.
- Xung đột duy nhất ở `server/index.ts` đã resolve: giữ `SELF_HOSTED_TEAM` / `TEAM_FILES_TEAM`, `accessOf` / `yourAccess`, team files route actor, `teamOwners.syncAllowList`, và áp lên nền upstream mới (webhookBase, trigger recipe routes, automationFolders, `createBotAccessBulkRoutes`, self-hosted profile của upstream).
- Cập nhật `server/config.test.ts` (thêm mẫu `team` vào `samples` cho test mới của upstream) và `server/config.ts` (`saveConfig` lưu `team`) để tùy biến `team` trong config tương thích với cơ chế kiểm tra mới của upstream.
- Đối chiếu `git diff upstream/main HEAD --stat`: giữ nguyên toàn bộ tùy biến của fork (14 file, 363 insertions, 24 deletions) — mở khoá Enterprise, Team files, self-hosted team people/bot access và liệt kê hội thoại team.
- `pnpm install --frozen-lockfile`: thành công (24.5s).
- Typecheck `tsc -p tsconfig.server.json --noEmit` và `tsc -b --noEmit`: không có lỗi.
- Vitest 4 file test của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`): **288 passed | 2 skipped (290)**.
- Đã commit và push `main` cùng các tag mới (`v0.1.205` → `v0.1.215`) lên `origin`.
