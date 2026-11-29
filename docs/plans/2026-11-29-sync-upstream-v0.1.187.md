# Kế hoạch đồng bộ upstream lên v0.1.187

- **Ngày lập:** 29/11/2026
- **Trạng thái:** Hoàn tất
- **Upstream:** `https://github.com/milind-soni/OpenMausBot.git` (`upstream/main` = `8eb147a79`, v0.1.187)
- **Fork:** `https://github.com/covuaduongsinh/OpenMausBot.git` (`origin/main` = `e00235319`, v0.1.180)

## 1. Hiện trạng

- Mốc chung (merge-base): `4e9ecb275` (v0.1.180, lần đồng bộ ngày 24/11/2026).
- Upstream có thêm **1146 commit** (v0.1.180 → v0.1.187 bao gồm các bản release v0.1.181, v0.1.182, v0.1.184, v0.1.186, v0.1.187):
  - Bổ sung nền tảng Team Board (dispatch, work status, quiet nudges, close threads).
  - Ra mắt App Bridge Connectors, Starter Apps và hỗ trợ Local Apps.
  - Tính năng Suggested Replies (gợi ý phản hồi) và Room Feed cho tất cả thành viên trong nhóm.
  - Cơ chế tự động dọn dẹp và quản lý license key (hỗ trợ đọc license từ file, OMB_LICENSE_KEY, và lưu trữ bản good key gần nhất).
  - Tối ưu hóa sandbox cho self-host, loại trừ môi trường python ảo khỏi các bản backup.
  - Sửa lỗi các công cụ MCP và cân bằng ngân sách tool budget cho Antigravity CLI.
- Fork có các commit tùy biến riêng:
  - Mở khóa Team files và các tính năng Enterprise cho phiên bản self-hosted (`OMB_TEAM_NAME`, `OMB_FULL_FEATURES`).
  - Hỗ trợ liệt kê toàn bộ hội thoại của team trên bản self-hosted.
  - Kế hoạch và script triển khai Dokploy / VPS.
- Xung đột duy nhất phát sinh tại: `server/enterprise.ts` (tích hợp `defaultTeamKey` cho biến `envKey` mới của upstream).

## 2. Lựa chọn phương án đồng bộ

- **Merge commit** (`git merge --no-ff upstream/main`): Giữ nguyên mô hình merge commit để bảo toàn tính toàn vẹn của lịch sử git, duy trì commit hash ổn định cho VPS Dokploy tự động build.

## 3. Các bước thực hiện

1. Giữ nguyên các file untracked chưa commit (`.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`) để bảo vệ thông tin máy chủ.
2. Thực thi merge `upstream/main` vào nhánh `main` của fork.
3. Giải quyết xung đột trong `server/enterprise.ts`:
   - Gắn `defaultTeamKey` của fork vào `envKey` để tự động cấp phép Enterprise vĩnh viễn khi `OMB_TEAM_NAME` được thiết lập.
4. Cập nhật node_modules bằng `pnpm install --frozen-lockfile`.
5. Kiểm tra & xác minh:
   - Đối chiếu `git diff upstream/main HEAD`: đảm bảo tất cả tính năng tùy biến của fork (Team Files, Enterprise unlock, Team chats) được bảo toàn nguyên vẹn.
   - Chạy bộ test Vitest cho các tính năng tùy biến của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
6. Cập nhật kết quả vào `docs/plans/2026-11-29-sync-upstream-v0.1.187.md`.
7. Đẩy commit merge và các tags mới lên GitHub fork: `git push origin main` và `git push origin --tags`.
8. Kiểm tra trạng thái Git đảm bảo repo local và remote `origin` đã đồng bộ hoàn toàn.

## 4. Ngoài phạm vi

- Deploy lên VPS `mausbot.dsc.edu.vn` (thực hiện theo quy trình riêng khi người dùng yêu cầu).

## 5. Kết quả thực hiện

- Merge commit `a857da026` "Merge upstream v0.1.187 into fork": giải quyết xung đột sạch sẽ tại `server/enterprise.ts`, `package.json` lên phiên bản `0.1.187`.
- Đối chiếu `git diff upstream/main HEAD`: toàn bộ tính năng tùy biến cho self-hosted (Team files qua `OMB_TEAM_NAME`, Enterprise unlock, liệt kê hội thoại team) được bảo lưu đầy đủ và chính xác.
- `pnpm install --frozen-lockfile`: cập nhật thành công dependencies mới.
- Bộ test Vitest 4 file tính năng của fork: **258 passed, 2 skipped** (bỏ qua theo thiết kế trên Windows).
- Đã commit kế hoạch và đồng bộ toàn bộ commits cùng các release tags mới (`v0.1.181`, `v0.1.182`, `v0.1.184`, `v0.1.186`, `v0.1.187`) lên `origin` (GitHub).
