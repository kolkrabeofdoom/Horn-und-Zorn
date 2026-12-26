#!/bin/sh
# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Baut die Figuren neu (alle oder die genannten) und legt sie ins Spiel: tools/figuren-bauen.sh fabulosa ruediger
cd "$(dirname "$0")/.." && mkdir -p out
ids=${*:-kropotkina fabulosa foucorn mooswilda huf9000 ruediger}
for id in $ids; do
  python3 tools/figuren.py "$id" out && node tools/lod.mjs "out/$id.glb" && node tools/packen.mjs site/models "out/$id.glb" || exit 1
done
