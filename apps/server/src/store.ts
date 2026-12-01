import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Friend, GuestCredentials, Profile } from '@laporte/contracts';

export class Store {
  private db: DatabaseSync;
  constructor(filename: string) {
    this.db = new DatabaseSync(filename);
    this.db.exec(`
      PRAGMA journal_mode=WAL;
      PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT UNIQUE NOT NULL,
        token_hash TEXT UNIQUE NOT NULL
      );
      CREATE TABLE IF NOT EXISTS friends (
        sender TEXT NOT NULL REFERENCES profiles(id),
        receiver TEXT NOT NULL REFERENCES profiles(id),
        status TEXT NOT NULL DEFAULT 'pending',
        PRIMARY KEY(sender, receiver)
      );
      CREATE TABLE IF NOT EXISTS blocks (
        owner TEXT NOT NULL REFERENCES profiles(id),
        target TEXT NOT NULL REFERENCES profiles(id),
        PRIMARY KEY(owner, target)
      );
    `);
  }
  private hash(token: string) { return createHash('sha256').update(token).digest('hex'); }
  createGuest(name: string): GuestCredentials {
    const profile = { id: randomUUID(), name, friendCode: `LP-${randomBytes(5).toString('hex').toUpperCase()}` };
    const token = randomBytes(32).toString('hex');
    this.db.prepare('INSERT INTO profiles VALUES (?, ?, ?, ?)').run(profile.id, name, profile.friendCode, this.hash(token));
    return { profile, token };
  }
  authenticate(token: string): Profile | undefined {
    return this.db.prepare('SELECT id, name, code AS friendCode FROM profiles WHERE token_hash = ?')
      .get(this.hash(token)) as Profile | undefined;
  }
  profileByCode(code: string): Profile | undefined {
    return this.db.prepare('SELECT id, name, code AS friendCode FROM profiles WHERE code = ?').get(code) as Profile | undefined;
  }
  blocked(a: string, b: string): boolean {
    return !!this.db.prepare('SELECT 1 FROM blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)').get(a, b, b, a);
  }
  friends(id: string): Friend[] {
    return this.db.prepare(`
      SELECT p.id, p.name, p.code AS friendCode, f.status, (f.receiver = ?) AS incoming
      FROM friends f JOIN profiles p ON p.id = CASE WHEN f.sender = ? THEN f.receiver ELSE f.sender END
      WHERE f.sender = ? OR f.receiver = ?
    `).all(id, id, id, id).map(row => ({ ...row, incoming: Boolean(row.incoming) })) as Friend[];
  }
  request(id: string, code: string): string {
    const target = this.profileByCode(code);
    if (!target || target.id === id || this.blocked(id, target.id)) throw new Error('FRIEND_UNAVAILABLE');
    if (this.friends(id).some(f => f.id === target.id)) throw new Error('ALREADY_FRIEND');
    if (this.friends(id).length >= 100 || this.friends(target.id).length >= 100) throw new Error('FRIEND_LIMIT');
    this.db.prepare('INSERT INTO friends (sender, receiver) VALUES (?, ?)').run(id, target.id);
    return target.id;
  }
  accept(id: string, sender: string) {
    const result = this.db.prepare("UPDATE friends SET status='accepted' WHERE sender=? AND receiver=? AND status='pending'").run(sender, id);
    if (!result.changes) throw new Error('INVALID_ACTION');
  }
  remove(id: string, other: string) {
    this.db.prepare('DELETE FROM friends WHERE (sender=? AND receiver=?) OR (sender=? AND receiver=?)').run(id, other, other, id);
  }
  block(id: string, other: string) {
    this.remove(id, other);
    if (!this.db.prepare('SELECT 1 FROM profiles WHERE id=?').get(other) || id === other) throw new Error('INVALID_ACTION');
    this.db.prepare('INSERT OR IGNORE INTO blocks VALUES (?, ?)').run(id, other);
  }
  close() { this.db.close(); }
}
