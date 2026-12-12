# Kế hoạch đồng bộ upstream lên v0.1.204

- **Ngày lập:** 12/12/2026
- **Trạng thái:** Hoàn tất
- **Upstream:** `https://github.com/milind-soni/OpenMausBot.git` (`upstream/main` = `0fc1e69166`, v0.1.204)
- **Fork:** `https://github.com/covuaduongsinh/OpenMausBot.git` (`origin/main` = `b50308ae37`, v0.1.198)

## 1. Hiện trạng

- Mốc chung (merge-base): `8da3d5f4e1` (v0.1.198, lần đồng bộ ngày 07/12/2026).
- Upstream có thêm **439 commit** (release `v0.1.199` → `v0.1.204`):
  - Cải tiến Google card sign-in relay, MCP sign-ins lưu bảo mật qua OS credential store, Skills Finder, Routine scripts, Places & Move to, Show and tell, và các tối ưu hiệu năng SSE / SQLite / harness.
- Fork có các tùy biến riêng:
  - Mở khoá Enterprise & Team files cho self-hosted (`enterprise/server/license.ts`, `server/enterprise.ts`, `server/config.ts`, `server/index.ts`, `src/state/config-status.ts`).
  - Liệt kê đầy đủ hội thoại team trên self-hosted (`src/state/team-chats.ts`).
  - Các test kiểm chứng (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
  - Các file chưa track giữ nguyên: `.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`.
- Kiểm tra trước bằng `git merge-tree --write-tree HEAD upstream/main`: trả về mã thoát `0` (không có xung đột merge).

## 2. Cách đồng bộ

Merge commit (`git merge --no-ff upstream/main`), giữ nguyên lịch sử public của `origin/main` để VPS và GitHub đồng bộ mượt không cần force-push.

## 3. Các bước thực hiện

1. Giữ nguyên các file chưa track (`.omc/`, `scripts/dokploy-api.mjs`, `scripts/update-dokploy-mausbot.mjs`).
2. Thực thi `git merge --no-ff upstream/main`.
3. Cập nhật dependencies: `CI=true pnpm install --frozen-lockfile --reporter=append-only`.
4. Kiểm tra sau merge:
   - Đối chiếu `git diff upstream/main HEAD --stat` để xác nhận toàn bộ tùy biến của fork vẫn còn nguyên vẹn.
   - Chạy typecheck (`tsc -p tsconfig.server.json` và `tsc -b`).
   - Chạy Vitest 4 file test của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
5. Cập nhật kết quả vào kế hoạch này, commit, và push lên GitHub (`git push origin main` và `git push origin --tags`).

## 4. Kết quả

- Merge commit `e94afb4118` ("Merge upstream v0.1.204 into fork"); `package.json` lên `0.1.204`, không có xung đột merge.
- Đối chiếu `git diff upstream/main HEAD --stat`: giữ nguyên toàn bộ 25 file tùy biến của fork (1190 insertions, 9 deletions) — mở khoá Enterprise, Team files và liệt kê hội thoại team cho self-hosted.
- `pnpm install --frozen-lockfile`: thành công (`+18 -1` gói, 2m 2.7s).
- Typecheck `tsc -p tsconfig.server.json --noEmit` và `tsc -b --noEmit`: không có lỗi.
- Vitest 4 file test của fork (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`): **282 passed | 2 skipped (284)**.
- Đã commit kế hoạch và push `main` cùng các tag mới (`v0.1.199` → `v0.1.204`) lên `origin`.
