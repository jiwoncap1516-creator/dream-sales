#!/usr/bin/env python3
"""Package the static update and its complete source, excluding operational data."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
VERSION = 'v34_1'
UPDATE_FILES = ['index.html', 'ds2.js', 'sw.js', 'sales-tools.js', 'sales-tools.css', 'RELEASE_v34_1.md']


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--commit', help='Verified upstream commit containing these source files')
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    commit = args.commit or subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    if not re.fullmatch(r'[0-9a-f]{40}', commit):
        raise SystemExit('Expected a full Git commit SHA')
    paths = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=ROOT).decode().split('\0')
    excluded = {'dispatch.enc'}  # Encrypted daily customer/dispatch content, not application source.
    source = sorted({name for name in paths if name and name not in excluded and (ROOT / name).is_file()
                     and not any(part in {'node_modules', '.git', '__pycache__', 'test-output'} for part in Path(name).parts)
                     and not Path(name).name.startswith('.env')})
    for name in UPDATE_FILES:
        if name not in source:
            raise SystemExit(f'Missing release file: {name}')
    receipts = []
    for kind, names in [('UPDATE', UPDATE_FILES), ('SOURCE', source)]:
        destination = output / f'DREAM_SALES_{VERSION}_{kind}.zip'
        manifest = {'version': VERSION, 'commit': commit, 'files': {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in names}}
        with ZipFile(destination, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
            for name in names:
                archive.write(ROOT / name, name)
            archive.writestr('RELEASE_FILES.json', json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
        with ZipFile(destination) as archive:
            assert archive.testzip() is None
            for name, digest in manifest['files'].items():
                assert hashlib.sha256(archive.read(name)).hexdigest() == digest
        receipts.append({'name': destination.name, 'bytes': destination.stat().st_size, 'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(), 'files': len(names)})
    (output / 'SHA256SUMS.txt').write_text(''.join(f"{item['sha256']}  {item['name']}\n" for item in receipts))
    print(json.dumps({'commit': commit, 'archives': receipts}, indent=2))


if __name__ == '__main__':
    main()
