"""Separate durable v2 accounting. Old Budget/profiles and sessions are untouched."""
from __future__ import annotations
from contextlib import contextmanager
import json
from pathlib import Path
import sqlite3
import time
from core import LIMITS, PROFILE, atomic_json, canonical


class Ledger:
    def __init__(self, root, binding, *, create=False, now=time.time):
        self.root, self.now = Path(root), now
        config = {'schema': 'eve.adapt-session/2', 'profile': PROFILE, 'binding': binding, 'limits': LIMITS}
        if create:
            self.root.mkdir(parents=True, exist_ok=False, mode=0o700)
            atomic_json(self.root / 'session-v2.json', config)
        if (self.root / 'session.json').exists() or json.loads((self.root / 'session-v2.json').read_text()) != config:
            raise ValueError('new v2 session with exact immutable binding required')
        self.db = sqlite3.connect(self.root / 'adapt-v2.sqlite', timeout=5)
        self.db.execute('PRAGMA journal_mode=WAL')
        self.db.execute('PRAGMA synchronous=FULL')
        self.db.executescript('''
          CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL,
              start REAL NOT NULL, latest REAL NOT NULL);
          CREATE TABLE IF NOT EXISTS phases (name TEXT PRIMARY KEY, state TEXT NOT NULL,
              updates INTEGER NOT NULL, microbatches INTEGER NOT NULL, slots INTEGER NOT NULL);
          CREATE TABLE IF NOT EXISTS operations (id TEXT PRIMARY KEY, phase TEXT NOT NULL, kind TEXT NOT NULL,
              state TEXT NOT NULL, slots INTEGER NOT NULL);
        ''')
        saved = self.db.execute('SELECT value FROM config WHERE id=1').fetchone()
        if saved and saved[0] != canonical(config):
            self.close()
            raise ValueError('persisted budget/binding cannot change')
        if not saved:
            if not create:
                self.close()
                raise ValueError('missing persisted session; do not reset accounting')
            stamp = self.now()
            self.db.execute('INSERT INTO config VALUES(1,?,?,?)', (canonical(config), stamp, stamp))
        self.db.commit()

    def close(self):
        self.db.close()

    @contextmanager
    def transaction(self):
        self.db.execute('BEGIN IMMEDIATE')
        try:
            start, latest = self.db.execute('SELECT start,latest FROM config').fetchone()
            current = self.now()
            if current < latest or current - start >= 7200:
                raise ValueError('session wall deadline/clock rollback; stop')
            self.db.execute('UPDATE config SET latest=?', (current,))
            yield
            self.db.commit()
        except BaseException:
            self.db.rollback()
            raise

    def start_phase(self, phase, resume=False):
        if phase not in ['probe', 'candidate']:
            raise ValueError('invalid phase')
        with self.transaction():
            old = self.db.execute('SELECT state FROM phases WHERE name=?', (phase,)).fetchone()
            if resume:
                if not old or old[0] != 'stopped':
                    raise ValueError('only a reaped, stopped phase may resume explicitly')
                if self.db.execute("SELECT 1 FROM operations WHERE state!='completed'").fetchone():
                    raise ValueError('unknown operation remains charged; replay forbidden')
                self.db.execute("UPDATE phases SET state='running' WHERE name=?", (phase,))
                return
            if old or self.db.execute("SELECT 1 FROM phases WHERE state='running'").fetchone():
                raise ValueError('phase already reserved/running; no automatic retry')
            if phase == 'candidate' and self.db.execute("SELECT state FROM phases WHERE name='probe'").fetchone() != ('completed',):
                raise ValueError('successful separate resource probe required')
            updates = 8 if phase == 'probe' else 150
            used = self.db.execute('SELECT COALESCE(SUM(updates),0), COALESCE(SUM(microbatches),0), COALESCE(SUM(slots),0) FROM phases').fetchone()
            if any(a + b > LIMITS[k] for a, b, k in zip(used, [updates, updates * 8, updates * 8 * 2048], ['updates', 'microbatches', 'trainingSlots'])):
                raise ValueError('v2 training budget exhausted')
            self.db.execute('INSERT INTO phases VALUES(?,?,?,?,?)', (phase, 'running', updates, updates * 8, updates * 8 * 2048))

    def begin(self, phase, kind, index):
        if kind not in ['train', 'validation'] or type(index) is not int or index < 0:
            raise ValueError('invalid operation')
        key = f'{phase}:{kind}:{index}'
        with self.transaction():
            row = self.db.execute('SELECT state,microbatches FROM phases WHERE name=?', (phase,)).fetchone()
            if not row or row[0] != 'running':
                raise ValueError('phase not running')
            count = self.db.execute('SELECT COUNT(*) FROM operations WHERE phase=? AND kind=?', (phase, kind)).fetchone()[0]
            limit = row[1] if kind == 'train' else (80 if phase == 'probe' else 240)
            if index != count or count >= limit:
                raise ValueError('operation index duplicate/gap or budget exhausted')
            if self.db.execute("SELECT 1 FROM operations WHERE state!='completed'").fetchone():
                raise ValueError('unknown operation pending; no replay')
            self.db.execute('INSERT INTO operations VALUES(?,?,?,?,?)', (key, phase, kind, 'running', 2048))
        return key

    def finish(self, key):
        with self.transaction():
            if self.db.execute('SELECT state FROM operations WHERE id=?', (key,)).fetchone() != ('running',):
                raise ValueError('operation is not running')
            self.db.execute("UPDATE operations SET state='completed' WHERE id=?", (key,))

    def stop(self, phase, completed=False):
        # Persist the outcome even after deadline/interrupt. Never release charges.
        self.db.execute('BEGIN IMMEDIATE')
        try:
            if completed:
                expected = (64, 80) if phase == 'probe' else (1200, 240)
                observed = tuple(self.db.execute("SELECT COUNT(*) FROM operations WHERE phase=? AND kind=? AND state='completed'", (phase, k)).fetchone()[0] for k in ['train', 'validation'])
                if observed != expected or self.db.execute("SELECT 1 FROM operations WHERE phase=? AND state!='completed'", (phase,)).fetchone():
                    raise ValueError('phase completion counts mismatch')
            self.db.execute('UPDATE phases SET state=? WHERE name=?', ('completed' if completed else 'stopped', phase))
            self.db.commit()
        except BaseException:
            self.db.rollback()
            raise

    def counts(self, phase):
        result = {}
        for kind in ['train', 'validation']:
            result[kind] = self.db.execute('SELECT COUNT(*) FROM operations WHERE phase=? AND kind=?', (phase, kind)).fetchone()[0]
        result['pending'] = self.db.execute("SELECT COUNT(*) FROM operations WHERE phase=? AND state!='completed'", (phase,)).fetchone()[0]
        return result

    def snapshot(self):
        return {'schema': 'eve.adapt-accounting/2', 'limits': LIMITS,
                'phases': [dict(zip(['phase', 'state', 'chargedUpdates', 'chargedMicrobatches', 'chargedTrainingSlots'], row))
                           for row in self.db.execute('SELECT * FROM phases')],
                'validationBatchesCharged': self.db.execute("SELECT COUNT(*) FROM operations WHERE kind='validation'").fetchone()[0],
                'unknownOperations': self.db.execute("SELECT COUNT(*) FROM operations WHERE state!='completed'").fetchone()[0],
                'note': 'Full training reservation retained after failure. No credits for unobserved work.'}
