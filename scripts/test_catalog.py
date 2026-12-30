import base64
import json
import unittest
from pathlib import Path
from unittest.mock import patch

from check_catalog import CATALOG, CONTRIB, LIMIT, check_sources, parse


ENTRY = dict(id='demo', source='owner/term-llm-demo', title='Demo', description='Try it.')


def catalog(*entries, **changes):
    return json.dumps(dict({'version': 1, 'extensions': entries}, **changes)).encode()


class CatalogTests(unittest.TestCase):
    def test_strict_json(self):
        valid = catalog(ENTRY)
        parse(valid.ljust(LIMIT))
        for data in [valid.ljust(LIMIT + 1), valid + b'{}', valid.replace(b'Demo', b'\xff'),
                     valid.replace(b'"Demo"', b'"Demo", "title":"Demo"'),
                     catalog(ENTRY, version=True), catalog(ENTRY, version=1.0),
                     catalog(ENTRY, extra=True), catalog(), catalog(ENTRY, ENTRY)]:
            with self.assertRaises(ValueError):
                parse(data)

    def test_count(self):
        entries = [dict(ENTRY, id=str(i), source=f'owner/{i}') for i in range(501)]
        parse(catalog(*entries[:500]))
        with self.assertRaises(ValueError):
            parse(catalog(*entries))

    def test_fields(self):
        parse(catalog(dict(ENTRY, title='é' * 50, description='界' * 100, database=True)))
        for change in [dict(title='é' * 51), dict(description='界' * 101), dict(title=''),
                       dict(title=' leading'), dict(description='trailing '), dict(title=None),
                       dict(title='a\nb'), dict(description='a\x7fb'), dict(title='a\u2028b'),
                       dict(title='a\u200bb'), dict(description='a\u00a0b'),
                       dict(id='wrong'), dict(database=False), dict(database=1), dict(url='')]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                parse(catalog(dict(ENTRY, **change)))

    def test_source_and_default_id(self):
        source = 'A-b/tools/sub/Term-LLM-Extension-My.Tool_X-Extension'
        parse(catalog(dict(ENTRY, source=source, id='my-tool-x')))
        for source in ['demo', 'https://github.com/a/demo', 'a/demo@main', 'a/repo.git/demo',
                       'a//demo', 'a/.repo/demo', 'a/b/../demo', 'a/b/.hidden/demo',
                       'a/b/é/demo', 'a/b/!/demo', 'a/b/' + 'x' * 250 + '/demo']:
            with self.subTest(source=source), self.assertRaises(ValueError):
                parse(catalog(dict(ENTRY, source=source)))

    def test_standalone_sources_and_legacy_copies(self):
        sources = {e['id']: e['source'] for e in parse(CATALOG.read_bytes())}
        for name in ['md-viewer', 'sidebar-inbox', 'subscription-usage']:
            self.assertEqual(sources[name], f'keegangeorge/term-llm-{name}')
            self.assertTrue(Path('extensions', name, 'extension.yaml').is_file())

    def test_bundled(self):
        for name in ['missing', 'term-simple-models']:
            with self.assertRaises((FileNotFoundError, ValueError)):
                check_sources([dict(ENTRY, source=f'{CONTRIB}/extensions/{name}')])

    @patch('check_catalog.github')
    def test_external_checks_only_for_new_sources_or_sql_changes(self, github):
        check_sources([ENTRY])
        check_sources([dict(ENTRY, title='Edited')], [ENTRY])
        github.assert_not_called()
        repo = dict(visibility='public', full_name=ENTRY['source'])
        github.side_effect = [repo, dict(type='dir')]
        with self.assertRaisesRegex(ValueError, 'extension.yaml'):
            check_sources([ENTRY], [])
        github.side_effect = [repo, dict(type='file', content=base64.b64encode(b'title: Demo'))]
        with self.assertRaisesRegex(ValueError, 'database'):
            check_sources([dict(ENTRY, database=True)], [ENTRY])
