"""Compact a trusted local Dockerfile export for a Linux VFS worker."""
import sys
import tarfile
import tempfile

prefix = "home/node/node_modules/"
with tarfile.open(sys.argv[1]) as source, tempfile.TemporaryFile() as deps:
    with tarfile.open(fileobj=deps, mode="w:gz", compresslevel=2) as archive:
        for item in source:
            if item.name.startswith(prefix):
                archive.addfile(item, source.extractfile(item) if item.isfile() else None)
    if not source.getmember(prefix + ".bin/remotion").issym():
        raise ValueError("Missing Remotion command")
    info = tarfile.TarInfo("opt/studio-modules.tar.gz")
    info.size = deps.tell()
    deps.seek(0)
    with tarfile.open(fileobj=sys.stdout.buffer, mode="w|") as image:
        for item in source.getmembers():
            if not item.name.startswith(prefix):
                image.addfile(item, source.extractfile(item) if item.isfile() else None)
        image.addfile(info, deps)
        data = tarfile.TarInfo("home/node/data")
        data.type = tarfile.DIRTYPE
        data.uid = data.gid = 1000
        data.mode = 0o750
        image.addfile(data)
