"""Offline Adapt plan / explicit owned MLX worker, with fail-closed stop receipts."""
from __future__ import annotations
import argparse
import fcntl
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
from accounting import Ledger
from core import LIMITS, PROFILE, atomic_json, canonical, load_spec, sha
from engine import prepared_binding, run_phase, validate_resume
from prepare import OFFLINE

GIB = 1024**3


def resource_sample(root):
    # Reuse the reviewed macOS measurements, not its old 4GiB admission rule.
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    try:
        from manifest import admission
        return admission(root, 'standard')
    finally:
        sys.path.pop(0)


def resource_problem(sample, *, admission=False, rss=0):
    if sample['sampleAgeSeconds'] > 2:
        return 'stale resource observation'
    if sample['vmPressureLevel'] != 1:
        return 'macOS memory pressure must be normal'
    if sample['freeInactiveSpeculativeBytes'] < (6 if admission else 2) * GIB:
        return 'available memory floor'
    if sample['diskFreeBytes'] < (20 if admission else 12) * GIB:
        return 'disk space floor'
    if rss > 6 * GIB:
        return 'owned child RSS exceeds 6GiB'
    return None


def supervise(command, root, phase, seconds, *, pass_fds=(), sampler=resource_sample):
    stopped = None
    old_handlers = {sig: signal.getsignal(sig) for sig in (signal.SIGTERM, signal.SIGINT)}
    def interrupt(signum, _frame):
        nonlocal stopped
        stopped = stopped or f'owner_signal_{signum}'
    child, peak, samples, reason = None, 0, 0, None
    started = time.monotonic()
    try:
        for sig in old_handlers:
            signal.signal(sig, interrupt)
        with (root / f'{phase}-{time.time_ns()}.log').open('x') as log:
            if not stopped:
                child = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT,
                            env={**os.environ, **OFFLINE, 'EVE_ADAPT_OWNED_FD': str(pass_fds[0]) if pass_fds else ''}, pass_fds=pass_fds)
            while child is not None and child.poll() is None and not stopped:
                if time.monotonic() - started >= seconds - 12:
                    reason = 'training/session wall limit'; break
                sample = sampler(root); samples += 1
                reason = resource_problem(sample)
                if reason:
                    break
                process = subprocess.run(['/bin/ps', '-o', 'rss=', '-p', str(child.pid)], capture_output=True, text=True, timeout=1)
                if process.returncode == 0 and process.stdout.strip():
                    peak = max(peak, int(process.stdout.strip()) * 1024)
                elif child.poll() is None:
                    reason = 'owned child RSS unavailable'; break
                if 'sampleStartedMonotonic' in sample:
                    sample['sampleAgeSeconds'] = time.monotonic() - sample['sampleStartedMonotonic']
                reason = resource_problem(sample, rss=peak)
                if reason:
                    break
                time.sleep(.5)
    except BaseException as error:
        reason = f'{type(error).__name__}: {str(error)[:200]}'
    finally:
        try:
            if child is not None and child.poll() is None:
                child.terminate()
                try:
                    child.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    child.kill(); child.wait(timeout=3)
        except BaseException as error:
            reason = 'owned child cleanup unconfirmed: ' + type(error).__name__
        finally:
            for sig, handler in old_handlers.items():
                signal.signal(sig, handler)
    return {'schema': 'eve.adapt-supervisor/2', 'exitCode': child.returncode if child else None,
            'ownedChildPid': child.pid if child else None, 'stopReason': stopped or reason,
            'elapsedSeconds': time.monotonic() - started, 'peakRssBytes': peak, 'samples': samples,
            'hardIsolation': False, 'reaped': child is not None and child.returncode is not None}


def latest_checkpoint(root, phase, binding, ledger):
    pointer = json.loads((root / (phase + '-latest.json')).read_text())
    directory = (root / pointer['directory']).resolve()
    if not directory.is_relative_to((root / phase).resolve()) or sha(directory / 'checkpoint.json') != pointer['checkpointSha256']:
        raise ValueError('checkpoint pointer/hash mismatch')
    record = json.loads((directory / 'checkpoint.json').read_text())
    validate_resume(record, ledger.counts(phase), binding, phase)
    return directory


def candidate_probe_check(root, binding, seconds):
    probe = json.loads((root / 'probe-result.json').read_text())
    supervisor = json.loads((root / 'probe-supervisor.json').read_text())
    if probe['binding'] != binding or probe['completedUpdates'] != 8 or supervisor['exitCode'] != 0 or supervisor['stopReason'] or not supervisor['reaped']:
        raise ValueError('same-binding completed resource probe required')
    if len(probe['history']) != 8 or len(probe['validation']) != 1:
        raise ValueError('complete probe timings required')
    estimate = 150 * max(row['updateAndSaveSeconds'] for row in probe['history']) + 240 * probe['validation'][0]['maxBatchSeconds'] + 120
    if not 0 < estimate < seconds:
        raise ValueError('full candidate cannot fit measured resource-only time bound')
    return {'estimatedCandidateSeconds': estimate, 'remainingSessionSeconds': seconds, 'qualityUsedForSelection': False}


def execute(args):
    os.environ.update(OFFLINE)
    binding, _ = prepared_binding(args.data, args.base, check_weights=args.execute_local)
    plan = {'schema': 'eve.adapt-plan/2', 'profile': PROFILE, 'phase': args.phase,
            'optimizerUpdates': 8 if args.phase == 'probe' else 150, 'limits': LIMITS,
            'adapterParameters': 622592, 'modelLoaded': False, 'trainingExecuted': False,
            'binding': binding}
    if not args.execute_local:
        return plan
    if sys.platform != 'darwin':
        raise ValueError('this reviewed resource profile requires macOS/MLX')
    root = args.run.resolve()
    # One owned Adapt GPU worker across v2 sessions. No killing other processes.
    lock_path = Path(tempfile.gettempdir()) / f'eve-adapt-{os.getuid()}.lock'
    fd = os.open(lock_path, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    ledger = None
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        sample = resource_sample(root if root.exists() else root.parent)
        problem = resource_problem(sample, admission=True)
        if problem:
            raise ValueError('resource admission rejected: ' + problem)
        ledger = Ledger(root, binding, create=not root.exists())
        start = ledger.db.execute('SELECT start FROM config').fetchone()[0]
        remaining = 7200 - (time.time() - start)
        if remaining < 120:
            raise ValueError('no safe session time remains')
        if args.resume:
            prior = json.loads((root / (args.phase + '-supervisor.json')).read_text())
            if not prior['reaped']:
                raise ValueError('prior owned worker not confirmed reaped')
            latest_checkpoint(root, args.phase, binding, ledger)
        elif args.phase == 'candidate':
            atomic_json(root / 'resource-decision.json', candidate_probe_check(root, binding, remaining))
        atomic_json(root / f'admission-{args.phase}-{time.time_ns()}.json', sample)
        ledger.start_phase(args.phase, resume=args.resume)
        command = [sys.executable, str(Path(__file__).resolve()), '--worker', '--execute-local',
                   '--data', str(args.data.resolve()), '--base', str(args.base.resolve()),
                   '--run', str(root), '--phase', args.phase]
        if args.resume:
            command.append('--resume')
        record = supervise(command, root, args.phase, remaining, pass_fds=(fd,))
        succeeded = record['exitCode'] == 0 and not record['stopReason'] and record['reaped']
        try:
            ledger.stop(args.phase, completed=succeeded)
        except BaseException as error:
            record['accountingError'] = str(error)
            succeeded = False
            ledger.stop(args.phase)
        record['binding'] = binding
        record['accounting'] = ledger.snapshot()
        record['trainingAttempted'] = record['ownedChildPid'] is not None
        record['phaseCompleted'] = succeeded
        record['qualityAccepted'] = False
        atomic_json(root / (args.phase + '-supervisor.json'), record)
        if not succeeded:
            raise RuntimeError('owned training stopped; inspect ' + str(root / (args.phase + '-supervisor.json')))
        return record
    finally:
        if ledger:
            ledger.close()
        os.close(fd)


def worker(args):
    if not args.execute_local or not os.environ.get('EVE_ADAPT_OWNED_FD'):
        raise ValueError('worker must be spawned by the owned resource supervisor')
    os.fstat(int(os.environ['EVE_ADAPT_OWNED_FD']))
    os.environ.update(OFFLINE)
    binding, rows = prepared_binding(args.data, args.base, check_weights=True)
    ledger = Ledger(args.run, binding)
    try:
        checkpoint = latest_checkpoint(args.run, args.phase, binding, ledger) if args.resume else None
        from backend import MlxBackend
        from core import digest
        backend = MlxBackend(args.base)
        if digest(backend.tokenizer.chat_template.encode()) != binding['chatTemplateSha256']:
            raise ValueError('runtime chat template differs from prepared data')
        result = run_phase(args.run, args.phase, binding, rows, ledger, backend, resume=checkpoint)
        # A model source modification during execution cannot be published as the bound candidate.
        after, _ = prepared_binding(args.data, args.base, check_weights=True)
        if after != binding:
            raise ValueError('source/base changed during training')
        print(canonical({'phase': args.phase, 'updates': result['completedUpdates'], 'qualityAccepted': False}))
    finally:
        ledger.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['data', 'base', 'run']:
        parser.add_argument('--' + name, type=Path, required=True)
    parser.add_argument('--phase', choices=['probe', 'candidate'], default='probe')
    parser.add_argument('--execute-local', action='store_true', help='Explicitly execute local MLX training; default only validates/prints a plan.')
    parser.add_argument('--resume', action='store_true', help='Explicit checkpoint-boundary resume; unknown/uncheckpointed work rejects.')
    parser.add_argument('--worker', action='store_true', help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.worker:
        worker(args)
    else:
        print(canonical(execute(args)))
