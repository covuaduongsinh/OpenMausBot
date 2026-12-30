// A Team Cloud's bot owners, wired for the server: the people a bot can report to, whose a bot's asks are, and what a
// notification or Chief notice reaches. Off a team every answer here is the unrouted one.
import { botOwner } from "../../shared/bot-owner.ts";
import { createAskRouting, type AskViewer } from "../ask-routing.ts";
import type { Audience } from "../audience.ts";
import { setCreatedBy } from "../bot-owners.ts";
import type { CloudTeam, TeamRole } from "../cloud-team.ts";
import { personKey } from "../person-key.ts";
import type { RequestAuth } from "../request-auth.ts";
import type { SessionRecord, SessionRegistry } from "../sessions.ts";
import type { BotRecord, Store } from "../store.ts";
import { createTeamPeople } from "../team-people.ts";

export type { AskViewer } from "../ask-routing.ts";

export interface TeamOwnersDeps {
  team: CloudTeam | null;
  selfHosted?: boolean;
  dataDir: string;
  sessions: Pick<SessionRegistry, "list" | "revoke" | "prepareTeamPairing" | "onSessionIssued">;
  allowList?: () => { admins: readonly string[]; members: readonly string[] };
  store(): Pick<Store, "bots" | "bot" | "patchBot">;
  audienceOf(threadId: string): Audience;
  starters: { get(threadId: string): string | undefined; set(threadId: string, person: string): void };
}

const keyOf = (email: string) => personKey({ id: "", email });
const isEmailEntry = (entry: string) => {
  const trimmed = entry.trim().toLowerCase();
  return trimmed.length >= 3 && !trimmed.startsWith("@") && trimmed.includes("@");
};

export function createTeamOwners(deps: TeamOwnersDeps) {
  const team = deps.team;
  const selfHosted = Boolean(deps.selfHosted);
  const people = team ? createTeamPeople(deps.dataDir) : null;
  const roleOfSession = (session: Pick<SessionRecord, "teamRole" | "scopes" | "membershipAuthority">): TeamRole | null => {
    if (session.teamRole) return session.teamRole;
    if (selfHosted) return session.scopes.includes("admin") ? "admin" : "member";
    return null;
  };
  const syncAllowList = (lists: { admins: readonly string[]; members: readonly string[] }) => {
    if (!people || !selfHosted) return;
    const admins = new Set(lists.admins.filter(isEmailEntry).map((entry) => entry.trim().toLowerCase()));
    const members = new Set(lists.members.filter(isEmailEntry).map((entry) => entry.trim().toLowerCase()));
    for (const email of admins) people.seen(email, "admin");
    for (const email of members) if (!admins.has(email)) people.seen(email, "member");
    const activeSessions = new Set(
      deps.sessions.list().map((session) => session.email?.trim().toLowerCase()).filter((email): email is string => Boolean(email)),
    );
    for (const person of people.list()) {
      if (!admins.has(person.email) && !members.has(person.email) && !activeSessions.has(person.email)) {
        people.left(person.email);
      }
    }
  };
  if (people) {
    if (selfHosted && deps.allowList) syncAllowList(deps.allowList());
    for (const session of deps.sessions.list()) {
      const role = session.email ? roleOfSession(session) : null;
      if (!session.email || !role) continue;
      if (people.gone(session.email)) deps.sessions.revoke(session.id, "team_left");
      else people.seen(session.email, role);
    }
    deps.sessions.prepareTeamPairing = member => people.seen(member.email, member.role);
    deps.sessions.onSessionIssued((session) => {
      const role = session.email && (session.membershipAuthority === "team" || selfHosted) ? roleOfSession(session) : null;
      if (session.email && role) people.seen(session.email, role);
    });
  }
  const routing = createAskRouting({ team: Boolean(team), audienceOf: deps.audienceOf, bot: (botId) => deps.store().bot(botId) ?? undefined, personKeyOf: keyOf,
    gone: (email) => people?.gone(email) ?? false });
  /** Whose a session's asks are: its person's, and an Admin's too when nobody owns the bot. */
  const viewer = (auth: RequestAuth): AskViewer => ({
    person: auth.kind === "session" && auth.session.email ? personKey(auth.session) : null,
    admin: auth.kind === "loopback" || auth.scopes.includes("admin"),
  });

  return {
    people,
    routing,
    viewer,
    /** The person a session is, on a team. */
    personOf: (auth: RequestAuth): string | undefined => (team && auth.kind === "session" ? personKey(auth.session) : undefined),
    /** Whether a stream frame reaches this person: a notification of an ask only the person it is for. */
    reaches: (ask: AskViewer, payload: Record<string, unknown>): boolean =>
      payload.kind !== "notify" || routing.notificationReaches(ask, (payload.notification ?? {}) as Record<string, unknown>),
    /** What the Chief notices are told about owners; undefined off a team. */
    noticeRouting: team ? {
      askedPerson: routing.askedPerson,
      personOf: (chief: BotRecord) => { const owner = botOwner(chief); return owner ? keyOf(owner) : null; },
      startedBy: (threadId: string) => deps.starters.get(threadId),
      open: (threadId: string, person: string) => deps.starters.set(threadId, person),
    } : undefined,
    /** Today's and Needs you's question: is this ask the session's person's? Undefined off a team. */
    asks: team ? (auth: RequestAuth, botId: string | undefined, threadId: string) => routing.asks(viewer(auth), botId, threadId) : undefined,
    /** The Admin said this member left: what reported to them goes to the Admins. */
    left(email: string): void {
      people?.left(email);
    },
    syncAllowList,
    /** Bots moved in before owners were recorded report to whoever moved them, unless they left. */
    backfill(moveIns: Record<string, { email?: string }>): void {
      for (const [botId, move] of Object.entries(moveIns)) if (move.email && !people?.gone(move.email)) setCreatedBy(deps.store(), botId, move.email);
    },
  };
}
