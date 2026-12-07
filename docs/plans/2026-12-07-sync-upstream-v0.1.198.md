# Kế hoạch đồng bộ upstream lên v0.1.198

- **Ngày lập:** 07/12/2026
- **Trạng thái:** Hoàn tất
- **Upstream:** `https://github.com/milind-soni/OpenMausBot.git` (`upstream/main` = `8da3d5f4e`, v0.1.198)
- **Fork:** `https://github.com/covuaduongsinh/OpenMausBot.git` (`origin/main` = `fb734449d`, v0.1.192)

## 1. Hiện trạng

- Mốc chung (merge-base): `c08ab31bb` (v0.1.192, lần đồng bộ ngày 02/12/2026).
- Upstream có thêm **846 commit** (release v0.1.193 → v0.1.198):
  - Cải tiến quản lý bot, cài đặt giao diện mascot qua kênh bot settings, bổ sung tính năng Call Bar, Browser Runner / Script, Network Connector, MCP Skills.
  - Hỗ trợ ChatGPT plan sign-in, Kimi usage, images with subscription, cải thiện voice turns & composer.
  - Bổ sung public key cho server plan licences ký bởi Cloud Admin.
- Fork có các commit tùy biến riêng (mở khoá Team files và Enterprise cho self-hosted, liệt kê hội thoại team, kế hoạch & script deploy).
- File chạm ở cả hai phía (theo `git merge-tree`):
  - Tự gộp được: `server/config.ts`, `server/config.test.ts`, `src/state/config-status.ts`.
  - Xung đột dự kiến: `enterprise/server/license.ts` (thêm public key ở cả hai phía) và `server/index.ts`.

## 2. Cách đồng bộ

Merge commit (`git merge --no-ff upstream/main`), giữ nguyên mô hình như các lần trước: không đổi hash commit đã public mà VPS đang kéo về, không cần force-push.

## 3. Các bước

1. Giữ nguyên các file chưa track (`.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`).
2. Thực thi `git merge --no-commit --no-ff upstream/main`.
3. Giải quyết xung đột:
   - `enterprise/server/license.ts`: giữ lại cả public key của fork (`61Ow8mkVM8a6tZ8VEiTtvneUdCm4VmdFr8NzwuZvh4A`) lẫn public key mới của upstream (`WTqCAKqMs_Uu7TvFNuXqVSpisPpSHUjlv0GvufIzhP8`).
   - `server/index.ts`: lấy bản upstream làm nền và áp lại đầy đủ phần tùy biến của fork (`SELF_HOSTED_TEAM`, `TEAM_FILES_TEAM`, route `createTeamFilesRoutes` hỗ trợ `loopback`/`session`, `selfHosted: true` trong `/api/config`, `team` trong pairing preview).
4. Cập nhật dependencies: `CI=true pnpm install --frozen-lockfile --reporter=append-only`.
5. Kiểm tra:
   - Đối chiếu `git diff upstream/main HEAD --stat` và các file tùy biến để đảm bảo không sót thay đổi của fork.
   - Chạy typecheck (`tsc -p tsconfig.server.json` và `tsc -b`).
   - Chạy Vitest 4 file test của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
6. Cập nhật kết quả vào `docs/plans/2026-12-07-sync-upstream-v0.1.198.md`, commit, và push lên GitHub (`git push origin main` và `git push origin --tags`).
7. Xác nhận `main` và `origin/main` cùng hash.

## 4. Ngoài phạm vi

Deploy lên VPS `mausbot.dsc.edu.vn`: làm riêng khi chủ dự án yêu cầu.

## 5. Kết quả

- Merge commit `0e7598f90` "Merge upstream v0.1.198 into fork"; `package.json` lên `0.1.198`.
- Xung đột ở `enterprise/server/license.ts` và `server/index.ts` đã được giải quyết sạch sẽ, giữ nguyên toàn bộ phần mở khoá Enterprise, Team files và liệt kê hội thoại team cho self-hosted.
- `pnpm install --frozen-lockfile`: thành công (`+82 -14` gói, 7m 14.5s).
- Typecheck `tsc -p tsconfig.server.json` và `tsc -b`: không lỗi.
- Vitest 4 file của fork: **269 passed, 2 skipped** (test upstream bỏ qua trên Windows).
- Đã commit kế hoạch và push `main` cùng các tag mới (`v0.1.193` → `v0.1.198`) lên `origin`.
