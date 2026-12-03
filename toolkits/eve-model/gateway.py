"""Private, bounded MLX inference gateway. No download, training, tools or billing grant.

The HTTP listener is loopback only. A cloud deployment additionally needs an
approved host lease and authenticated transport; this CLI does not provision one.
"""
from __future__ import annotations
import argparse
import contextlib
import hashlib
import hmac
import importlib.metadata
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from manifest import OFFLINE, admission, atomic_json, base_identity, sha


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def digest(value):
    return hashlib.sha256(canonical(value).encode()).hexdigest()


def identity(base, candidate_root):
    candidate = json.loads((candidate_root / 'candidate-manifest.json').read_text())
    if candidate['schema'] != 'eve.candidate/1' or candidate['base'] != base_identity(base):
        raise ValueError('base identity mismatch')
    if not re.fullmatch(r'candidate-v[12]', candidate['adapterDirectory']):
        raise ValueError('invalid adapter directory')
    adapter = candidate_root / candidate['adapterDirectory']
    if sha(adapter / 'adapters.safetensors') != candidate['adapterSha256'] or sha(adapter / 'adapter_config.json') != candidate['adapterConfigSha256']:
        raise ValueError('adapter identity mismatch')
    binding = {'base': candidate['base'], 'adapterSha256': candidate['adapterSha256'],
               'adapterConfigSha256': candidate['adapterConfigSha256'],
               'candidateManifestSha256': sha(candidate_root / 'candidate-manifest.json'),
               'runtime': candidate['runtime']}
    return binding, adapter


def validate_payload(body, profile):
    if not isinstance(body, dict) or set(body) != {'model', 'messages', 'max_tokens', 'stream'}:
        raise ValueError('invalid request fields')
    if body['model'] != profile['model'] or body['stream'] is not False:
        raise ValueError('model or streaming mismatch')
    if type(body['max_tokens']) is not int or not 1 <= body['max_tokens'] <= profile['maxOutputTokens']:
        raise ValueError('output allowance')
    messages = body['messages']
    if not isinstance(messages, list) or len(messages) != 2:
        raise ValueError('two messages required')
    for m, role in zip(messages, ('system', 'user')):
        if not isinstance(m, dict) or set(m) != {'role', 'content'} or m['role'] != role or not isinstance(m['content'], str) or not m['content'].strip():
            raise ValueError('text role mismatch')
    if sum(len(m['content'].encode()) for m in messages) > profile['maxInputBytes']:
        raise ValueError('input allowance')


class Ledger:
    """Crash-safe reservations. Unknown/failed sends never release a run allowance."""
    def __init__(self, root, config):
        self.path = root / 'receipts.sqlite'
        with self.connect() as db:
            db.execute('BEGIN IMMEDIATE')
            db.execute('CREATE TABLE IF NOT EXISTS config (binding TEXT NOT NULL)')
            db.execute('CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, digest TEXT NOT NULL, state TEXT NOT NULL, response TEXT)')
            saved = db.execute('SELECT binding FROM config').fetchone()
            # Includes expiry/limits and secret digest. Restarting cannot renew the lease.
            binding = digest(config)
            if saved and saved[0] != binding:
                raise ValueError('existing ledger configuration changed')
            if not saved:
                db.execute('INSERT INTO config VALUES (?)', (binding,))

    @contextlib.contextmanager
    def connect(self):
        db = sqlite3.connect(self.path, timeout=2)
        try:
            with db: yield db
        finally: db.close()

    def reserve(self, run_id, body, profile):
        request_digest = digest(body)
        with self.connect() as db:
            db.execute('BEGIN IMMEDIATE')
            old = db.execute('SELECT digest,state,response FROM runs WHERE id=?', (run_id,)).fetchone()
            if old:
                if old[0] != request_digest:
                    raise ValueError('idempotency conflict')
                return json.loads(old[2]) if old[2] else {'error': 'unconfirmed', 'id': run_id}
            if time.time() * 1000 >= profile['expiresAt'] or db.execute('SELECT COUNT(*) FROM runs').fetchone()[0] >= profile['maxRuns']:
                raise ValueError('lease exhausted')
            db.execute('INSERT INTO runs VALUES (?,?,?,NULL)', (run_id, request_digest, 'sending'))
        return None

    def finish(self, run_id, response):
        with self.connect() as db:
            db.execute('UPDATE runs SET state=?,response=? WHERE id=? AND state=?',
                       ('observed', canonical(response), run_id, 'sending'))

    def receipt(self, run_id):
        with self.connect() as db:
            row = db.execute('SELECT response FROM runs WHERE id=?', (run_id,)).fetchone()
        return json.loads(row[0]) if row and row[0] else {'id': run_id, 'error': 'unconfirmed' if row else 'not_found'}


def worker(root, body):
    """One owned process, one generation, strict standard resource policy."""
    os.environ.update(OFFLINE)
    config = json.loads((root / 'gateway.json').read_text())
    p = config['profile']; validate_payload(body, p)
    if time.time() * 1000 >= p['expiresAt']:
        raise ValueError('expired')
    binding, adapter = identity(Path(config['base']), Path(config['candidateRoot']))
    if digest(binding) != p['artifactSha256']:
        raise ValueError('artifact changed')
    for package, version in binding['runtime'].items():
        if importlib.metadata.version(package) != version:
            raise ValueError('runtime version mismatch')
    check = admission(root, 'standard'); atomic_json(root / 'inference-admission.json', check)
    if not check['admitted']:
        raise ValueError('standard resource admission failed')
    from profiles import profile
    from watchdog import start_watchdog
    policy = profile('standard'); halt = start_watchdog(root, 'standard')
    started = time.monotonic()
    with contextlib.redirect_stdout(sys.stderr):
        import mlx.core as mx
        from mlx_lm import load, stream_generate
        from mlx_lm.sample_utils import make_sampler
        mx.set_memory_limit(policy['mlxGuidelineBytes']); mx.set_cache_limit(policy['cacheLimitBytes'])
        model, tokenizer = load(config['base'], adapter_path=str(adapter),
                                tokenizer_config={'trust_remote_code': False}, trust_remote_code=False)
        tokens = tokenizer.apply_chat_template(body['messages'], add_generation_prompt=True, return_dict=False)
        if len(tokens) + body['max_tokens'] > 4096:
            raise ValueError('context limit; no truncation')
        pieces = []; last = None
        for part in stream_generate(model, tokenizer, tokens, max_tokens=body['max_tokens'], sampler=make_sampler(temp=0)):
            if time.monotonic() - started > 100 or time.time() * 1000 >= p['expiresAt'] or mx.get_peak_memory() > policy['metalPeakLimitBytes']:
                raise ValueError('generation resource or time limit')
            pieces.append(part.text); last = part
        if last is None or last.finish_reason not in ('stop', 'length'):
            raise ValueError('generation accounting missing')
        response = {'model': p['model'], 'eve_artifact_sha256': p['artifactSha256'],
                    'choices': [{'finish_reason': last.finish_reason, 'message': {'role': 'assistant', 'content': ''.join(pieces)}}],
                    'usage': {'prompt_tokens': last.prompt_tokens, 'completion_tokens': last.generation_tokens,
                              'total_tokens': last.prompt_tokens + last.generation_tokens},
                    'eve_metrics': {'workerElapsedMs': round((time.monotonic() - started) * 1000),
                                    'metalPeakBytes': mx.get_peak_memory()}, 'qualityAccepted': False}
    halt.set()
    return response


def serve(root):
    config = json.loads((root / 'gateway.json').read_text()); p = config['profile']
    binding, _ = identity(Path(config['base']), Path(config['candidateRoot']))
    if digest(binding) != p['artifactSha256']:
        raise ValueError('artifact changed')
    token_path = root / 'bearer.secret'
    if token_path.stat().st_mode & 0o077:
        raise ValueError('secret must be owner-only')
    token = token_path.read_text().strip()
    if not re.fullmatch(r'[a-f0-9]{64}', token) or hashlib.sha256(token.encode()).hexdigest() != config['tokenSha256']:
        raise ValueError('credential mismatch')
    ledger = Ledger(root, config); generation_lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # Never log content, credentials or URLs.

        def setup(self):
            super().setup(); self.connection.settimeout(5)

        def reply(self, code, value):
            data = canonical(value).encode()
            self.send_response(code); self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store'); self.send_header('Content-Length', str(len(data)))
            self.end_headers(); self.wfile.write(data)

        def authorized(self):
            if self.headers.get('Origin') or not hmac.compare_digest(self.headers.get('Authorization', ''), 'Bearer ' + token) or self.headers.get('X-Eve-Profile') != p['id']:
                self.reply(403, {'error': 'unauthorized'}); return False
            return True

        def do_GET(self):
            if not self.authorized(): return
            if self.path == '/v1/models':
                self.reply(200, {'data': [{'id': p['model'], 'eve_artifact_sha256': p['artifactSha256'], 'backend': 'mlx', 'qualityAccepted': False}]})
            elif re.fullmatch(r'/v1/receipts/[a-f0-9-]{36}', self.path):
                self.reply(200, ledger.receipt(self.path.rsplit('/', 1)[-1]))
            else: self.reply(404, {'error': 'not_found'})

        def do_POST(self):
            if not self.authorized(): return
            if self.path != '/v1/chat/completions':
                self.reply(404, {'error': 'not_found'}); return
            try:
                length = int(self.headers.get('Content-Length', '0'))
                run_id = self.headers.get('Idempotency-Key', '')
                if self.headers.get('Transfer-Encoding') or not 0 < length <= 28000 or not re.fullmatch(r'[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}', run_id):
                    raise ValueError('invalid bounded transport')
                raw = self.rfile.read(length)
                if len(raw) != length: raise ValueError('short request')
                body = json.loads(raw); validate_payload(body, p)
            except (ValueError, TimeoutError):
                self.reply(400, {'error': 'invalid_request'}); return
            if not generation_lock.acquire(blocking=False):
                self.reply(409, {'error': 'busy'}); return
            try:
                try: cached = ledger.reserve(run_id, body, p)
                except ValueError:
                    self.reply(409, {'error': 'lease_or_id_conflict'}); return
                if cached is not None:
                    self.reply(200 if 'usage' in cached else 409, cached); return
                # subprocess.run kills and waits for only this child on timeout.
                # No automatic retry, including worker failure and client disconnect.
                try:
                    timeout = min(110, (p['expiresAt'] - time.time() * 1000) / 1000)
                    if timeout <= 0: raise ValueError('expired')
                    with (root / 'worker.stderr.log').open('ab') as log:
                        child = subprocess.run([sys.executable, str(Path(__file__).resolve()), 'worker', '--root', str(root)],
                                               input=canonical(body), text=True, stdout=subprocess.PIPE, stderr=log,
                                               timeout=timeout, check=True, env={**os.environ, **OFFLINE})
                    response = json.loads(child.stdout); response['id'] = run_id
                    ledger.finish(run_id, response)
                except (subprocess.SubprocessError, ValueError, OSError):
                    self.reply(503, {'id': run_id, 'error': 'unconfirmed'}); return
                self.reply(200, response)
            finally: generation_lock.release()

    server = ThreadingHTTPServer(('127.0.0.1', config['port']), Handler)
    print(canonical({'ready': True, 'baseUrl': p['baseUrl'], 'artifactSha256': p['artifactSha256']}), flush=True)
    try: server.serve_forever()
    finally: server.server_close()


def prepare(args):
    if not 1 <= args.runs <= 8 or not 1 <= args.output_tokens <= 256 or not 1 <= args.seconds <= 3600 or not 1024 <= args.port <= 65535:
        raise ValueError('invalid bounded lease')
    binding, _ = identity(args.base.resolve(), args.candidate_root.resolve())
    root = args.root.resolve(); root.mkdir(mode=0o700, parents=True, exist_ok=False)
    token = secrets.token_hex(32); artifact = digest(binding)
    p = {'id': 'eve-real-' + secrets.token_hex(8), 'owner': args.owner, 'baseUrl': f'http://127.0.0.1:{args.port}/v1',
         'model': 'eve-semantic-' + artifact[:16], 'artifactSha256': artifact,
         'expiresAt': int(time.time() * 1000) + args.seconds * 1000, 'maxRuns': args.runs, 'maxInputBytes': 12000, 'maxOutputTokens': args.output_tokens}
    config = {'profile': p, 'base': str(args.base.resolve()), 'candidateRoot': str(args.candidate_root.resolve()),
              'port': args.port, 'tokenSha256': hashlib.sha256(token.encode()).hexdigest()}
    atomic_json(root / 'gateway.json', config); atomic_json(root / 'binding.json', binding)
    with (root / 'bearer.secret').open('x') as f:
        os.chmod(f.name, 0o600); f.write(token)
    atomic_json(root / 'noah-env.json', {'EVE_RUNTIME_MODE': 'local-model', 'EVE_LOCAL_MODEL_PROFILE': canonical(p), 'EVE_MODEL_BEARER_TOKEN': token})
    os.chmod(root / 'noah-env.json', 0o600)
    print(canonical({'prepared': True, 'root': str(root), 'artifactSha256': artifact, 'qualityAccepted': False}))


if __name__ == '__main__':
    os.umask(0o077)
    parser = argparse.ArgumentParser(); sub = parser.add_subparsers(dest='command', required=True)
    p = sub.add_parser('prepare'); p.add_argument('--root', type=Path, required=True)
    p.add_argument('--base', type=Path, required=True); p.add_argument('--candidate-root', type=Path, required=True)
    p.add_argument('--owner', required=True); p.add_argument('--port', type=int, default=8808)
    p.add_argument('--runs', type=int, default=3); p.add_argument('--output-tokens', type=int, default=128); p.add_argument('--seconds', type=int, default=1800)
    for command in ('serve', 'worker'):
        sub.add_parser(command).add_argument('--root', type=Path, required=True)
    args = parser.parse_args()
    if args.command == 'prepare': prepare(args)
    elif args.command == 'serve': serve(args.root.resolve())
    else: print(canonical(worker(args.root.resolve(), json.load(sys.stdin))))
