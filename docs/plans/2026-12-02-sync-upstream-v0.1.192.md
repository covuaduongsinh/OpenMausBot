# Kế hoạch đồng bộ upstream lên v0.1.192

- **Ngày lập:** 02/12/2026
- **Trạng thái:** Đang triển khai
- **Upstream:** `https://github.com/milind-soni/OpenMausBot.git` (`upstream/main` = `c08ab31bb`, v0.1.192)
- **Fork:** `https://github.com/covuaduongsinh/OpenMausBot.git` (`origin/main` = `81ae9a67e`, v0.1.187)

## 1. Hiện trạng

- Mốc chung (merge-base): `8eb147a79` (v0.1.187, lần đồng bộ ngày 29/11).
- Upstream có thêm **639 commit** (release v0.1.188 → v0.1.192).
- Fork có **13 commit riêng** (mở khoá Team files và Enterprise cho self-hosted, kế hoạch, script deploy).
- File chạm ở cả hai phía: `server/config.ts`, `server/config.test.ts`, `server/index.ts`,
  `src/state/config-status.ts`.
- `git merge-tree`: tự gộp được 3 file, **xung đột ở `server/index.ts`**.
- Lần fetch đầu lỗi `invalid index-pack output`; thử lại thì thành công.

## 2. Cách đồng bộ

Merge commit (`git merge --no-ff upstream/main`), như các lần trước: không đổi hash commit
đã public mà VPS đang kéo về, không cần force-push.

## 3. Các bước

1. Giữ nguyên file chưa track (`.omc/`, `scripts/dokploy-api.mjs`,
   `scripts/update-dokploy-mausbot.mjs`).
2. `git merge --no-ff upstream/main`.
3. Giải xung đột `server/index.ts`: lấy bản upstream làm nền, áp lại đúng phần của fork
   (`SELF_HOSTED_TEAM`, `TEAM_FILES_TEAM`, route team-files cho `loopback`/`session`,
   `selfHosted: true` trong `/api/config`, `team` trong pairing preview).
4. `CI=true pnpm install --frozen-lockfile --reporter=append-only` (lần trước mất ~19 phút).
5. Kiểm tra: đối chiếu `git diff upstream/main HEAD`; `tsc -p tsconfig.server.json` và
   `tsc -b`; vitest 4 file của fork (`server/config.test.ts`, `server/enterprise.test.ts`,
   `server/host/self-hosted-team-files.test.ts`, `src/state/team-chats.test.ts`).
6. Cập nhật kết quả vào file này, commit, `git push origin main` và `git push origin --tags`.
7. Xác nhận `main` và `origin/main` cùng hash, `upstream/main` là tổ tiên của `main`.

## 4. Ngoài phạm vi

Deploy lên VPS `mausbot.dsc.edu.vn`: làm riêng theo `docs/plans/2026-11-29-deploy-v0.1.187-vps-dokploy.md`
khi chủ dự án yêu cầu.

## 5. Kết quả

_(cập nhật sau khi triển khai)_
