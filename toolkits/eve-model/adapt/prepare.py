"""Prepare local-tokenizer-only SFT data. Never load weights or read sealed sets."""
from __future__ import annotations
import argparse
import json
import os
from pathlib import Path
from core import (REPO, RUNTIME, PROMPT_VERSION, SPEC_PATH, atomic_json, canonical, digest,
                  load_spec, sha, source_binding, tokenize_row)

TOKENIZER_FILES = ['tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json',
                   'added_tokens.json', 'merges.txt', 'vocab.json']
OFFLINE = {'HF_HUB_OFFLINE': '1', 'TRANSFORMERS_OFFLINE': '1',
           'HF_HUB_DISABLE_TELEMETRY': '1', 'TOKENIZERS_PARALLELISM': 'false'}


def base_binding(base, weights=False):
    base = Path(base).resolve()
    spec = load_spec()['adapt']
    files = {name: sha(base / name) for name in ['config.json'] + TOKENIZER_FILES}
    if files['config.json'] != spec['baseConfigSha256']:
        raise ValueError('pinned base config mismatch')
    if weights:
        files['model.safetensors'] = sha(base / 'model.safetensors')
        if files['model.safetensors'] != spec['baseWeightsSha256']:
            raise ValueError('pinned base weights mismatch')
    return {'model': spec['base'], 'revision': spec['baseRevision'], 'files': files}


def read_corpus(corpus):
    corpus = Path(corpus)
    manifest = json.loads((corpus / 'manifest.json').read_text())
    if manifest.get('schema') != 'eve.adapt-curriculum/2' or manifest.get('promptVersion') != PROMPT_VERSION:
        raise ValueError('v2 captured curriculum required')
    expected_sources = {'toolkits/eve-model/adapt/curriculum.mjs', 'toolkits/eve-model/prepare_integration.mjs',
                        'toolkits/eve-model/prepare_semantic.mjs', 'lib/zema-local-agent.ts', 'lib/mr-tools.ts', 'lib/sky-routing.ts'}
    if set(manifest['sourceHashes']) != expected_sources or manifest.get('modelCalls') != 0 or manifest.get('externalRequests') != 0 or manifest.get('privateInput') is not False:
        raise ValueError('complete authored-source and no-external-input provenance required')
    for name, expected in manifest['sourceHashes'].items():
        p = (REPO / name).resolve()
        if not p.is_relative_to(REPO) or sha(p) != expected:
            raise ValueError('curriculum source changed; regenerate')
    if manifest['sealed']['read'] or manifest['sealed']['generated'] or manifest['retention']['read'] or manifest['retention']['generated']:
        raise ValueError('no sealed/retention sources allowed in preparation')
    data, seen, families, identities = {}, set(), set(), set()
    spec = load_spec()['sftData']
    for split, count in [('train', 400), ('validation', 80), ('development', 40)]:
        name = split + '.jsonl'
        if sha(corpus / name) != manifest['files'][name]['sha256']:
            raise ValueError('corpus hash mismatch')
        rows = [json.loads(s) for s in (corpus / name).read_text().splitlines()]
        if len(rows) != count:
            raise ValueError('fixed split size required')
        group = {}
        for row in rows:
            task = row['task']
            if task['id'] in identities or task['language'] not in ['ja', 'en'] or task.get('provenance') != {
                'kind': 'project_authored_synthetic', 'externalContent': False, 'teacherCalls': 0, 'privateInput': False,
            }:
                raise ValueError('unique authored example identity/provenance required')
            identities.add(task['id'])
            if task['split'] != split or row['promptVersion'] != PROMPT_VERSION:
                raise ValueError('split/prompt mismatch')
            group.setdefault(task['family'], []).append(task['id'])
            # Verify actual content, not only the supplied fingerprint.
            key = digest(canonical(row['messages'][:-1]).encode())
            if key != row['inputSha256'] or key in seen:
                raise ValueError('duplicate or changed captured input')
            seen.add(key)
        if families.intersection(group) or any(len(ids) != 5 or len(set(ids)) != 5 for ids in group.values()):
            raise ValueError('scenario leakage or invalid variant family')
        families.update(group)
        for category in spec['categories']:
            expected = category['trainRows'] if split == 'train' else (10 if split == 'validation' else 5)
            if sum(r['task']['category'] == category['id'] for r in rows) != expected:
                raise ValueError('category coverage mismatch')
        if sum(r['task']['language'] == 'en' for r in rows) != count // 5:
            raise ValueError('80/20 language balance required')
        data[split] = rows
    return data, manifest


def prepare(corpus, base, output):
    os.environ.update(OFFLINE)
    import importlib.metadata
    if importlib.metadata.version('transformers') != RUNTIME['transformers']:
        raise ValueError('pinned transformers tokenizer version required')
    output = Path(output)
    if output.exists():
        raise ValueError('new output directory required')
    data, corpus_manifest = read_corpus(corpus)
    binding = base_binding(base)
    from transformers import AutoTokenizer
    tokenizer = AutoTokenizer.from_pretrained(str(Path(base).resolve()), local_files_only=True, trust_remote_code=False)
    rows = {split: [tokenize_row(tokenizer, row) for row in values] for split, values in data.items()}
    output.mkdir(parents=True, mode=0o700)
    files = {}
    for split, values in rows.items():
        name = split + '.jsonl'
        (output / name).write_text(''.join(canonical(v) + '\n' for v in values))
        os.chmod(output / name, 0o600)
        files[name] = {'sha256': sha(output / name), 'rows': len(values),
                       'maxTokens': max(v['length'] for v in values),
                       'maxTargetTokens': max(v['length'] - v['offset'] for v in values)}
    manifest = {'schema': 'eve.adapt-prepared/2', 'profile': 'eve-adapt-2048-v2',
                'promptVersion': PROMPT_VERSION, 'files': files, 'base': binding,
                'designSha256': sha(SPEC_PATH), 'sources': source_binding(),
                'chatTemplateSha256': digest(tokenizer.chat_template.encode()),
                'corpusManifestSha256': sha(Path(corpus) / 'manifest.json'),
                'modelWeightsLoaded': False, 'modelCalls': 0, 'sealedRead': False,
                'rights': corpus_manifest['rights'], 'limitations': corpus_manifest['limitations']}
    atomic_json(output / 'manifest.json', manifest)
    return manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['corpus', 'base', 'output']:
        parser.add_argument('--' + name, type=Path, required=True)
    args = parser.parse_args()
    result = prepare(args.corpus, args.base, args.output)
    print(canonical({'files': result['files'], 'modelWeightsLoaded': False, 'modelCalls': 0}))
