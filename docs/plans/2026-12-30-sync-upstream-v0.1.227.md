# Kế hoạch đồng bộ upstream lên v0.1.227

- **Ngày lập:** 30/12/2026
- **Trạng thái:** Hoàn tất
- **Upstream:** `https://github.com/milind-soni/OpenMausBot.git` (`upstream/main` = `4e0eaa5563`, v0.1.227)
- **Fork:** `https://github.com/covuaduongsinh/OpenMausBot.git` (`origin/main` = `f58bed8740`, v0.1.215 + tùy biến)

## 1. Hiện trạng

- Mốc chung (merge-base): `89b40d455b` (v0.1.215, lần đồng bộ ngày 24/12/2026).
- Upstream có thêm **2006 commit** (release `v0.1.216` → `v0.1.227`).
- Fork có các tùy biến riêng (so với merge-base):
  - Mở khoá Enterprise & Team files cho self-hosted (`enterprise/server/license.ts`, `server/enterprise.ts`, `server/config.ts`, `server/index.ts`, `src/state/config-status.ts`).
  - Self-hosted team people / bot access / share (`server/bot-visibility.ts`, `server/host/team-owners.ts`, `server/routes/team-owners.ts`, `server/index.ts`).
  - Liệt kê đầy đủ hội thoại team trên self-hosted (`src/state/team-chats.ts`).
  - Các test kiểm chứng (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
  - Kế hoạch trong `docs/plans/` và script `scripts/deploy-team-files.sh`.
  - File chưa track giữ nguyên: `.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`.
- Kiểm tra trước bằng `git merge-tree --write-tree --messages HEAD upstream/main`: **có 4 xung đột**:
  1. `server/host/team-owners.ts`
  2. `server/index.ts`
  3. `src/state/config-status.ts`
  4. `src/state/team-chats.ts`

## 2. Cách đồng bộ

Merge commit (`git merge --no-ff upstream/main`), giữ nguyên lịch sử public của `origin/main` để VPS và GitHub đồng bộ mượt, không force-push. Các file xung đột được resolve bằng cách lấy nền code upstream mới nhất rồi áp lại đầy đủ các tùy biến của fork cho tương thích với API mới.

## 3. Các bước thực hiện

1. Giữ nguyên các file chưa track (`.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`).
2. Thực thi `git merge --no-ff upstream/main`.
3. Resolve 4 file xung đột (`server/host/team-owners.ts`, `server/index.ts`, `src/state/config-status.ts`, `src/state/team-chats.ts`) trên nền upstream mới, giữ nguyên tùy biến của fork.
4. Rà soát các file tùy biến auto-merge (`enterprise/server/license.ts`, `server/bot-visibility.ts`, `server/config.ts`, `server/config.test.ts`, `server/enterprise.ts`, `server/routes/team-owners.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`) để bảo đảm tùy biến còn nguyên và tương thích với upstream mới.
5. Cập nhật dependencies: `pnpm install --frozen-lockfile --reporter=append-only` (với `CI=true`).
6. Kiểm tra sau merge:
   - Đối chiếu `git diff upstream/main HEAD --stat` để xác nhận tùy biến của fork còn nguyên vẹn.
   - Chạy typecheck (`tsc -p tsconfig.server.json --noEmit` và `tsc -b --noEmit`).
   - Chạy Vitest các file test của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
7. Cập nhật kết quả vào kế hoạch này, commit, và push lên GitHub (`git push origin main` và `git push origin --tags`).

## 4. Kết quả

- Merge `upstream/main` (`4e0eaa5563`, `v0.1.227`) vào `main` (`package.json` lên `0.1.227`).
- 4 file xung đột đã resolve trên nền upstream mới, giữ nguyên toàn bộ tùy biến của fork:
  - `server/host/team-owners.ts`: giữ `allowList` / `syncAllowList` và `onSessionIssued` cho self-hosted, đồng thời giữ `revoke` và `prepareTeamPairing` của upstream.
  - `server/index.ts`: giữ `SELF_HOSTED_TEAM` / `TEAM_FILES_TEAM`, `accessOf` / `yourAccess`, `createTeamFilesRoutes` actor/personName, `teamOwners` allowList trên nền upstream mới (`teamRules`, `createBotDuplicateRoutes`, `botsWorking`, `createGroupMakers`, `teamRoutines.forTemplates`, `mcpServers`).
  - `src/state/config-status.ts`: giữ `team.selfHosted` cùng `teamRules` mới của upstream.
  - `src/state/team-chats.ts`: giữ `useTeamChats(config, oneList)` với `privateChatsTeamOfConfig(config)`.
- Cập nhật `server/host/self-hosted-team-files.test.ts` (bổ sung mock `revoke: () => false` cho `TeamOwnersDeps.sessions`).
- Đối chiếu `git diff upstream/main --stat -- . ':!docs/plans'`: giữ nguyên toàn bộ tùy biến của fork (14 file, 367 insertions, 25 deletions).
- `pnpm install --frozen-lockfile`: thành công (6m 50.9s).
- Typecheck `tsc -p tsconfig.server.json --noEmit` và `tsc -b --noEmit`: không có lỗi.
- Vitest 4 file test của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`): **292 passed | 2 skipped (294)**.
- Đã commit và push `main` cùng các tag mới (`v0.1.216` → `v0.1.227`) lên `origin`.
