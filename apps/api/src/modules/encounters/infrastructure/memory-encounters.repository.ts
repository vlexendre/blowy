import type { MemoryDb } from '../../../persistence/memory-db';
import type { EncounterRecord, EncounterSkipsRepository, EncounterStatus, EncountersRepository, ProposalsRepository } from '../ports';

export class MemoryEncountersRepository implements EncountersRepository {
  constructor(private readonly db: MemoryDb) {}

  async findById(id: string): Promise<EncounterRecord | null> {
    const e = this.db.encounters.get(id);
    return e ? { ...e } : null;
  }

  async findPair(fromUser: string, toUser: string): Promise<EncounterRecord | null> {
    for (const e of this.db.encounters.values()) if (e.fromUser === fromUser && e.toUser === toUser) return { ...e };
    return null;
  }

  async create(encounter: EncounterRecord): Promise<EncounterRecord | null> {
    if (await this.findPair(encounter.fromUser, encounter.toUser)) return null;
    this.db.encounters.set(encounter.id, { ...encounter });
    return { ...encounter };
  }

  async setStatus(id: string, status: EncounterStatus, at: string): Promise<void> {
    const e = this.db.encounters.get(id);
    if (!e) throw new Error('rencontre introuvable');
    this.db.encounters.set(id, { ...e, status, statusAt: at });
  }

  async listInvolving(userId: string): Promise<EncounterRecord[]> {
    return [...this.db.encounters.values()].filter((e) => e.fromUser === userId || e.toUser === userId).map((e) => ({ ...e }));
  }

  async listHistory(userId: string, before: string | null, limit: number): Promise<EncounterRecord[]> {
    return [...this.db.encounters.values()]
      .filter((e) => e.fromUser === userId || (e.toUser === userId && e.status !== 'waved'))
      .filter((e) => before === null || e.statusAt < before)
      .sort((a, b) => b.statusAt.localeCompare(a.statusAt) || b.id.localeCompare(a.id))
      .slice(0, limit)
      .map((e) => ({ ...e }));
  }

  async listSentSince(fromUser: string, since: string): Promise<EncounterRecord[]> {
    return [...this.db.encounters.values()].filter((e) => e.fromUser === fromUser && e.createdAt >= since).map((e) => ({ ...e }));
  }

  async listReceivedSince(toUser: string, since: string): Promise<EncounterRecord[]> {
    return [...this.db.encounters.values()].filter((e) => e.toUser === toUser && e.createdAt >= since).map((e) => ({ ...e }));
  }
}

export class MemoryProposalsRepository implements ProposalsRepository {
  constructor(private readonly db: MemoryDb) {}
  async record(day: string, userId: string, proposed: number, scoreSum: number): Promise<void> {
    if (!this.db.profiles.has(userId)) return;
    const key = `${day}:${userId}`;
    const current = this.db.encounterProposals.get(key);
    if (!current || proposed > current.proposed) this.db.encounterProposals.set(key, { proposed, scoreSum });
  }
  async summary(day: string): Promise<{ proposed: number; scoreSum: number }> {
    let proposed = 0;
    let scoreSum = 0;
    for (const [key, v] of this.db.encounterProposals) {
      if (!key.startsWith(`${day}:`)) continue;
      proposed += v.proposed;
      scoreSum += v.scoreSum;
    }
    return { proposed, scoreSum };
  }
  async purgeBefore(day: string): Promise<number> {
    let n = 0;
    for (const key of [...this.db.encounterProposals.keys()]) {
      if (key.slice(0, 10) < day) {
        this.db.encounterProposals.delete(key);
        n += 1;
      }
    }
    return n;
  }
}

export class MemoryEncounterSkipsRepository implements EncounterSkipsRepository {
  constructor(private readonly db: MemoryDb) {}
  async add(userId: string, day: string, skippedUser: string): Promise<void> {
    this.db.encounterSkips.set(`${userId}:${day}:${skippedUser}`, { userId, day, skippedUser });
  }
  async listForDay(userId: string, day: string): Promise<Set<string>> {
    return new Set([...this.db.encounterSkips.values()].filter((s) => s.userId === userId && s.day === day).map((s) => s.skippedUser));
  }
  async purgeBefore(day: string): Promise<number> {
    let n = 0;
    for (const [k, v] of this.db.encounterSkips) if (v.day < day) (this.db.encounterSkips.delete(k), (n += 1));
    return n;
  }
}
