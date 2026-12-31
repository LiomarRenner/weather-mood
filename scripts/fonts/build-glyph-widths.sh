#!/usr/bin/env bash
# Writes core/ui/ui-text/glyph-widths.ts: the width of each character numeric
# text uses, read from the committed fonts in assets/fonts. The app sizes the
# forecast columns from it without measuring text at runtime.
#
# The output is committed. Run this again after build-bricolage.sh changes the fonts.
#
# Usage: scripts/fonts/build-glyph-widths.sh
# Needs: see lib.sh.
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/fonts/lib.sh
. "${script_dir}/lib.sh"

require_tools

repo_root="$(cd "${script_dir}/../.." && pwd)"
output="${repo_root}/core/ui/ui-text/glyph-widths.ts"
work_dir="$(mktemp -d)"
trap 'rm -rf "${work_dir}"' EXIT

verify_fonts "${repo_root}/assets/fonts"
install_fonttools "${work_dir}"
"${work_dir}/venv/bin/python" -I "${script_dir}/glyph_widths.py" "${repo_root}/assets/fonts" "${output}"
echo "${0##*/}: wrote ${output#"${repo_root}/"}"
