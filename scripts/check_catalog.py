"""Check the catalog without loading any extension code. Run from the repo root."""

import base64
import json
import re
import subprocess
import sys
from pathlib import Path

CATALOG = Path('extensions/catalog.json')
CONTRIB = 'term-llm/term-llm-contrib'
LIMIT = 256 * 1024


def unique_keys(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError('duplicate JSON key')
    return obj


def default_id(source):
    # Mirror term-llm internal/extensions/source.go: Source.DefaultID.
    name = source.split('/')[-1].lower()
    name = name.removeprefix('term-llm-extension-').removeprefix('term-llm-')
    return re.sub(r'[_.]', '-', name.removesuffix('-extension')).strip('-')


def check_entry(entry):
    required = {'id', 'source', 'title', 'description'}
    if not isinstance(entry, dict) or entry.keys() - {'database'} != required:
        raise ValueError('expected id, source, title, description and optional database')
    if entry.get('database', True) is not True:
        raise ValueError('database must be true or omitted')
    for field, limit in [('title', 100), ('description', 300), ('source', 256)]:
        text = entry[field]
        if (not isinstance(text, str) or not text or text != text.strip()
                or not text.isprintable() or len(text.encode()) > limit):
            raise ValueError(f'invalid {field} (single line, at most {limit} bytes)')

    source = entry['source']
    parts = source.split('/')
    if (len(parts) < 2 or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9-]{0,38}', parts[0])
            or len(parts[1]) > 100 or any(
                not re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*', p)
                or p.lower().endswith('.git') for p in parts[1:])):
        raise ValueError('expected canonical owner/repo[/subdir]')
    expected = default_id(source)
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}', expected) or entry['id'] != expected:
        raise ValueError(f'id must be valid and match default {expected!r}')


def parse(data):
    if len(data) > LIMIT:
        raise ValueError('catalog exceeds 256 KiB')
    catalog = json.loads(data.decode('utf-8'), object_pairs_hook=unique_keys)
    if (not isinstance(catalog, dict) or catalog.keys() != {'version', 'extensions'}
            or type(catalog['version']) is not int or catalog['version'] != 1):
        raise ValueError('expected version 1 and extensions')
    entries = catalog['extensions']
    if not isinstance(entries, list) or not 1 <= len(entries) <= 500:
        raise ValueError('expected 1 to 500 extensions')
    seen = set()
    for index, entry in enumerate(entries):
        try:
            check_entry(entry)
            if entry['id'] in seen:
                raise ValueError('duplicate id')
            seen.add(entry['id'])
        except ValueError as error:
            raise ValueError(f'extensions[{index}]: {error}') from error
    return entries


def github(endpoint):
    return json.loads(subprocess.check_output(['gh', 'api', 'repos/' + endpoint]))


def check_sources(entries, previous=None):
    # Only check external sources added or changed by the PR. A local run is offline.
    known = {(e['source'], e.get('database')) for e in previous or []}
    for entry in entries:
        source = entry['source']
        owner, repo, *path = source.split('/')
        repository = f'{owner}/{repo}'
        if repository.lower() == CONTRIB:
            if repository != CONTRIB:
                raise ValueError(f'{source}: expected {CONTRIB} as repository')
            directory = Path(*path)
            manifest = (directory / 'extension.yaml').read_bytes()
            if (directory / 'database/queries.sql').is_file() != ('database' in entry):
                raise ValueError(f'{source}: database flag does not match SQL files')
        else:
            if previous is None or (source, entry.get('database')) in known:
                continue
            metadata = github(repository)
            if metadata['visibility'] != 'public' or metadata['full_name'] != repository:
                raise ValueError(f'{source}: expected canonical public repository')
            file = github('/'.join([repository, 'contents', *path, 'extension.yaml']))
            if not isinstance(file, dict) or file['type'] != 'file':
                raise ValueError(f'{source}: missing extension.yaml')
            manifest = base64.b64decode(file['content'])

        if not manifest.strip():
            raise ValueError(f'{source}: empty extension.yaml')
        # Check the conventional top-level declaration, not the full YAML schema.
        sql = re.search(rb'(?m)^database:[ \t]*true[ \t]*(?:#.*)?\r?$', manifest)
        if bool(sql) != ('database' in entry):
            raise ValueError(f'{source}: database flag does not match extension.yaml')


if __name__ == '__main__':
    try:
        entries = parse(CATALOG.read_bytes())
        previous = json.load(sys.stdin)['extensions'] if sys.argv[1:] == ['--base-stdin'] else None
        check_sources(entries, previous)
        print(f'Checked {len(entries)} catalog entries')
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'{CATALOG}: {error}')
