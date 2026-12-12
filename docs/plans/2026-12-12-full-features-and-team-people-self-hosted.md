# Kế hoạch rà soát mở full tính năng & kích hoạt Team People / Bot Access cho self-hosted

- **Ngày lập:** 12/12/2026
- **Trạng thái:** Hoàn tất (Code, Test & Deploy VPS)
- **Mục tiêu:**
  1. Khắc phục lỗi `Couldn't load people` ở sidebar và mục **Quyền truy cập bot** (`AccessOverview`) bị trống trong **Settings → Mọi người** trên bản self-hosted `mausbot.dsc.edu.vn`.
  2. Rà soát và bật đầy đủ các feature flags mới nhất của `v0.1.204` trong `server/config.ts` khi chạy chế độ full features / `OMB_TEAM_NAME`.

---

## 1. Kết quả rà soát

### A. Feature flags trong `server/config.ts` (`featureConfigSchema`)
Các cờ đã bật sẵn trong block `OMB_FULL_FEATURES === "1" || OMB_TEAM_NAME !== undefined`:
- `skillAuthoring`, `skillReview`, `skillReviewSteps: 10`, `skillsLibrary`, `shareLearnedSkills: "auto"`, `showToolCalls`, `browser`, `sharedComputers`, `claudeUserMcp`, `claudeUserSkills`, `autoRecall`, `roomMemoryCapture`, `parallelRoomJobs`, `acpPlanLines`, `agentsToolBridge`, `savedSteps`.

Các cờ mới của upstream (`v0.1.181` → `v0.1.204`) chưa có trong block mặc định full features:
- `continueAfterLimit: true`
- `threadTabs: true`
- `suggestedReplies: true`
- `skillBurger: true`
- `cloudComputerAutoReplace: true`
- `phonePush: true`
- `usbPhoneTakeover: true`
- `pointAndAsk: true`
- `smartSetupChoices: true`

### B. Team People, Bot Access & Team Templates trên self-hosted
- Hiện tại `TEAM_FILES_TEAM = CLOUD_TEAM ?? SELF_HOSTED_TEAM` chỉ mới nối vào `createTeamFilesHost` và `createTeamFilesRoutes`.
- `createTeamOwners`, `createTeamOwnerRoutes` (`/api/team/people`), `createBotAccessRoutes` (`/api/bots/:id/access`), `createAccessRequests`, `departmentSource`, và `share` (`team` templates) vẫn truyền `CLOUD_TEAM` (bằng `null` trên self-hosted).
- Hậu quả:
  - `GET /api/team/people` trả về `400` (`serverError.owner.teamOnly`).
  - Sidebar báo `Couldn't load people`.
  - Mục **Quyền truy cập bot** (`AccessOverview`) trong **Settings → Mọi người** không hiển thị bảng tra cứu nhân viên ↔ bot.
  - Chia sẻ quyền bot (`ShareBotDialog`), phân quyền phòng ban (`DepartmentPeopleDialog`), và Team Templates bị vô hiệu hoá trên self-hosted.

---

## 2. Các bước thực hiện

1. **Cập nhật `server/config.ts`:** Bổ sung đầy đủ các feature flags mới vào block `OMB_FULL_FEATURES === "1" || OMB_TEAM_NAME !== undefined` (vẫn giữ `...cfg.features` để người dùng có thể tắt riêng từng cờ nếu muốn).
2. **Cập nhật `server/host/team-owners.ts` & `server/routes/team-owners.ts`:**
   - Cho phép `createTeamOwners` nhận thêm tùy chọn `selfHosted?: boolean` để đồng bộ danh sách thành viên từ `sessions` (kể cả session self-hosted không có `membershipAuthority === "team"`) và từ `cfg.signIn` (`admins` / `members`, bỏ qua `@domain`).
   - Cho phép `sessionEmail(auth)` trong `createTeamOwnerRoutes` nhận `auth.session.email` khi `deps.selfHosted` là `true`.
3. **Nối trong `server/index.ts`:**
   - Truyền `TEAM_FILES_TEAM` (`CLOUD_TEAM ?? SELF_HOSTED_TEAM`) cho `createTeamOwners`, `createTeamOwnerRoutes`, `createBotAccessRoutes`, `createAccessRequests`, `departmentSource`, `createBotCreateRoutes`, và `share` (`team` templates).
   - Khi `cfg.signIn` thay đổi qua cấu hình, đồng bộ lại danh sách `teamOwners.people` và phát broadcast cập nhật nếu cần.
4. **Kiểm thử:**
   - Thêm unit test cho `server/config.test.ts`, `server/host/self-hosted-team-files.test.ts` (hoặc test mới cho self-hosted team people / bot access).
   - Chạy `tsc -p tsconfig.server.json --noEmit`, `tsc -b --noEmit` và Vitest.
5. **Đồng bộ GitHub & Deploy lên VPS Dokploy:**
   - Commit & push lên `origin/main`.
   - Pull & build trên `/opt/omb-build`, build `openmausbot:duongsinh`, recreate container `omb` và xác minh `/api/team/people` + giao diện `https://mausbot.dsc.edu.vn`.

---

## 3. Kết quả

- `server/config.ts`: đã bổ sung 9 feature flags còn thiếu (`continueAfterLimit`, `threadTabs`, `suggestedReplies`, `skillBurger`, `cloudComputerAutoReplace`, `phonePush`, `usbPhoneTakeover`, `pointAndAsk`, `smartSetupChoices`) vào chế độ `OMB_FULL_FEATURES === "1" || OMB_TEAM_NAME !== undefined`.
- `server/host/team-owners.ts`, `server/routes/team-owners.ts`, `server/index.ts`: đã nối `TEAM_FILES_TEAM` (`CLOUD_TEAM ?? SELF_HOSTED_TEAM`) cho `createTeamOwners`, `createTeamOwnerRoutes` (`/api/team/people`), `createBotAccessRoutes`, `createAccessRequests`, `departmentSource`, `createBotCreateRoutes` và `share` (Team Templates), đồng bộ thành viên từ `cfg.signIn` và `sessions`.
- Typecheck `tsc -p tsconfig.server.json --noEmit` và `tsc -b --noEmit`: 0 lỗi.
- Vitest 5 file test (`server/config.test.ts`, `server/enterprise.test.ts`, `server/host/self-hosted-team-files.test.ts`, `server/routes/team-owners.test.ts`, `src/state/team-chats.test.ts`): **288 passed | 2 skipped (290)**.
- **Deploy VPS (`217.15.160.118`):** Đã build lại `dist-server/`, `dist/` và image `openmausbot:duongsinh`, recreate container `compose-compress-online-card-zt8to4-omb-1`.
- **Xác minh thực tế trên VPS:**
  - `GET /api/team/people` trả về `HTTP 200` với `{"people":[{"email":"ductuonghn@gmail.com","name":"Ductuonghn","role":"member"}]}` (hết lỗi `Couldn't load people`, mở bảng **Quyền truy cập bot**).
  - `https://mausbot.dsc.edu.vn/api/health` trả về `{"app":"openmausbot"}`.
