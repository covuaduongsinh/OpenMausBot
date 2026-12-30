# Kế hoạch mở lại kết nối máy DESKTOP-8T67VJS trên self-hosted team

- **Ngày lập:** 30/12/2026
- **Trạng thái:** Hoàn tất
- **Mục tiêu:** Cho phép Admin duy nhất (`duongsinhchess@gmail.com`) trên server self-hosted (`mausbot.dsc.edu.vn`) tiếp tục kết nối và cho mượn máy `DESKTOP-8T67VJS` (bao gồm `computer` / `terminal` và `deviceLinks` / `lentChrome`), ngay cả khi `signIn.members` có thành viên team khác, đồng thời bảo đảm thành viên khác không bao giờ chạm được vào máy của Admin.

## 1. Nguyên nhân gốc rễ

- Trên `DESKTOP-8T67VJS`, app Desktop lưu cấu hình cho mượn máy kiểu Own Home (`own:4883556f-...`) với `terminal: true, computer: true, chrome: true`.
- Từ khi thêm `signIn.members` vào `config.json` trên VPS để dùng tính năng Team, `sharedMembership()` trở thành `true`, khiến `ownHome` trong `server/index.ts` nhận `shared: true` → `oneOwner()` trả về `false`.
- Hậu quả: `/api/auth/session` không trả `own: true`, `ownHome.here()` là `false`, app Desktop từ chối kết nối cho mượn máy với `mausbot.dsc.edu.vn`. Ngoài ra `links` trên `createSharedComputerRoutes` và `lentChrome` trên `createBrowserHost` hiện chỉ bật cho `CLOUD_HOME` / `CLOUD_PERSONAL`.

## 2. Giải pháp

1. Trong `server/index.ts`:
   - `ownHome`: với self-hosted team (`CLOUD_TEAM === null && SELF_HOSTED_TEAM !== null`), không truyền `signIn.members` vào `shared` của `ownHome` (chỉ tính `CLOUD_TEAM !== null || hostedWorkspaceConfiguration()?.portalMembership === true`). Quyền `ownHome.owner(auth)` vẫn kiểm tra chặt `auth.scopes.includes("admin")` và khớp đúng địa chỉ admin duy nhất, nên `members` không bao giờ có `own: true` hay quyền dùng máy `DESKTOP-8T67VJS`.
   - `/api/auth/session`: khi `ownHome.owner(auth)` và `ownerLends()`, trả thêm `deviceLink: true, myChromeLink: true` trong `lending` cho self-hosted.
   - `createSharedComputerRoutes`: bật `links: CLOUD_HOME || ownHome.here() ? deviceLinks : null` để nhận WebSocket `/api/shared-computers/:id/link` (Chrome CDP & internet).
   - `createBrowserHost`: bật `lendRefusal`, `device`, `lentChrome` cho `!CLOUD_HOME && !CLOUD_TEAM && !DESKTOP_MANAGED && ownHome.here()`, khóa chặt theo `sharedComputerPrincipal(turn) === OWN_SERVER_LENDER`.
2. Kiểm tra typecheck (`tsc -p tsconfig.server.json --noEmit`, `tsc -b --noEmit`) và Vitest (`server/own-home.test.ts`, `server/host/self-hosted-team-files.test.ts`, `server/config.test.ts`, `server/enterprise.test.ts`).
3. Commit, push lên `origin/main`, build & deploy lên VPS `217.15.160.118`.
4. Kiểm tra log VPS và `lent-computers.json` / `/api/shared-computers` để xác nhận `DESKTOP-8T67VJS` tự kết nối lại.

## 3. Kết quả

- Đã cập nhật [`server/index.ts`](../../server/index.ts) (commit `be7fbc2ff7`):
  - `ownHome` bỏ qua `signIn.members` cho self-hosted team (`SELF_HOSTED_TEAM !== null && CLOUD_TEAM === null`), giữ nguyên kiểm tra `ownHome.owner(auth)` chỉ cho phép Admin duy nhất.
  - `/api/auth/session` trả thêm `deviceLink: true, myChromeLink: true` trong `lending` cho Admin duy nhất.
  - `createSharedComputerRoutes` bật `links: deviceLinks` và `createBrowserHost` bật `lendRefusal`, `device`, `lentChrome` khóa chặt theo `OWN_SERVER_LENDER`.
- Typecheck `tsc -p tsconfig.server.json --noEmit`: không có lỗi.
- Vitest (`server/own-home.test.ts`, `server/host/self-hosted-team-files.test.ts`, `server/enterprise.test.ts`, `src/state/team-chats.test.ts`): **33 passed (33)**.
- Đã deploy lên VPS `217.15.160.118`: container `compose-compress-online-card-zt8to4-omb-1` ở trạng thái `Up 27 seconds (healthy)`.
- Kiểm tra `/data/.openmausbot/lent-computers.json` trên VPS: máy `DESKTOP-8T67VJS` đã tự kết nối lại (`stoppedAt: null`, `session: "d9452d85-eddd-4be2-ac71-2c906571605c"`, `terminal: true`, `screen: true`, `internet: true`, `chrome: true`).
