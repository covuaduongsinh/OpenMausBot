import { PassThrough } from "node:stream";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createTeamFilesHost } from "./team-files-host.ts";
import { createTeamFilesRoutes } from "../routes/team-files.ts";
import { createTeamOwners } from "./team-owners.ts";
import { createTeamOwnerRoutes } from "../routes/team-owners.ts";
import { VisibleSet, memberBot } from "../bot-visibility.ts";
import type { RouteContext } from "../routes/table.ts";

const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

describe("Self-hosted team files route handling", () => {
  it("allows loopback and session actors on self-hosted team setups", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "omb-sh-team-files-"));
    dirs.push(dataDir);
    const host = createTeamFilesHost({
      team: { name: "Dương Sinh Chess" },
      dataDir,
      bots: () => [],
      boxOn: () => false,
      askerOf: () => null,
    });
    expect(host.files).not.toBeNull();

    const handler = createTeamFilesRoutes({
      files: host.files,
      actor: (auth) => {
        if (auth.kind === "session") {
          return { person: auth.session.email ?? auth.session.id, admin: auth.scopes.includes("admin") };
        }
        if (auth.kind === "loopback") return { person: "owner", admin: true };
        return null;
      },
      personName: (person) => (person === "owner" ? "Admin" : person),
      botName: () => undefined,
    });

    let jsonCode = 0;
    let jsonBody: unknown = null;
    const jsonHelper = (_res: unknown, code: number, body: unknown) => {
      jsonCode = code;
      jsonBody = body;
    };

    // GET /api/team-files as loopback
    const req = new PassThrough();
    const res = new PassThrough();
    const ctx: RouteContext = {
      req: req as never,
      res: res as never,
      url: new URL("http://localhost/api/team-files"),
      path: "/api/team-files",
      method: "GET",
      auth: { kind: "loopback" } as never,
      json: jsonHelper as never,
      readBody: async () => null,
    };

    await handler(ctx);
    expect(jsonCode).toBe(200);
    expect(jsonBody).toMatchObject({ path: "", entries: [], used: 0, admin: true });

    // PUT upload as session member
    const uploadStream = new PassThrough();
    uploadStream.end(Buffer.from("Hello Chess"));
    const uploadReq = Object.assign(uploadStream, { headers: { "content-length": "11" } });
    const uploadCtx: RouteContext = {
      req: uploadReq as never,
      res: res as never,
      url: new URL("http://localhost/api/team-files/file?path=&name=welcome.txt"),
      path: "/api/team-files/file",
      method: "PUT",
      auth: { kind: "session", session: { id: "s-1", email: "teacher@dsc.edu.vn" }, scopes: ["client"] } as never,
      json: jsonHelper as never,
      readBody: async () => null,
    };

    await handler(uploadCtx);
    expect(jsonCode).toBe(201);
    expect(existsSync(join(dataDir, "team-files", "welcome.txt"))).toBe(true);
  });

  it("lists self-hosted team people from allowlist and sessions on /api/team/people", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "omb-sh-team-people-"));
    dirs.push(dataDir);
    const issued: Array<(session: never) => void> = [];
    const owners = createTeamOwners({
      team: { id: "team-main", name: "Dương Sinh Chess" },
      selfHosted: true,
      dataDir,
      allowList: () => ({ admins: ["admin@dsc.edu.vn", "@dsc.edu.vn"], members: ["teacher@dsc.edu.vn"] }),
      sessions: {
        list: () => [{ id: "s-1", email: "teacher@dsc.edu.vn", scopes: ["client"] } as never],
        revoke: () => false,
        onSessionIssued: (cb) => { issued.push(cb as never); return () => {}; },
      },
      store: () => ({ bots: [], bot: () => null, patchBot: () => null }),
      audienceOf: () => "team",
      starters: { get: () => undefined, set: () => {} },
    });
    expect(owners.people).not.toBeNull();

    const handler = createTeamOwnerRoutes({
      team: { id: "team-main", name: "Dương Sinh Chess" },
      selfHosted: true,
      people: owners.people,
      store: { bots: [], bot: () => null, patchBot: () => null },
      sees: () => true,
      publicBot: (bot) => bot,
    });

    let jsonCode = 0;
    let jsonBody: unknown = null;
    const ctx: RouteContext = {
      req: new PassThrough() as never,
      res: new PassThrough() as never,
      url: new URL("http://localhost/api/team/people"),
      path: "/api/team/people",
      method: "GET",
      auth: { kind: "session", session: { id: "s-1", email: "teacher@dsc.edu.vn" }, scopes: ["client"] } as never,
      json: ((_res: unknown, code: number, body: unknown) => { jsonCode = code; jsonBody = body; }) as never,
      readBody: async () => null,
    };

    await handler(ctx);
    expect(jsonCode).toBe(200);
    expect(jsonBody).toMatchObject({
      people: [
        { email: "admin@dsc.edu.vn", role: "admin" },
        { email: "teacher@dsc.edu.vn", role: "member", you: true },
      ],
    });
  });

  it("narrows self-hosted team bot access for members while keeping edit access for admins", () => {
    const bot = { id: "b-1", threadId: "t-1", visibility: "everyone", access: { everyone: "chat", people: { "admin@dsc.edu.vn": "edit" } }, yourAccess: "edit" as const };
    const memberSet = new VisibleSet([bot], [], { kind: "member", email: "teacher@dsc.edu.vn" });
    const narrowed = memberBot(bot, memberSet) as Record<string, unknown>;
    expect(narrowed.yourAccess).toBe("chat");
    expect(narrowed.access).toBeUndefined();
  });
});
