#!/usr/bin/env bash
# Builds the four static Bricolage Grotesque instances in assets/fonts from the
# official variable font. React Native does not apply variable font axes
# reliably on Android, so the app ships static files.
#
# The output is committed: nobody needs to run this to clone and run the app.
# Run it again only to change an instance or update the source font.
#
# Usage: scripts/fonts/build-bricolage.sh   (needs python3 and curl)
set -euo pipefail

# google/fonts commit and checksum of the source file
readonly SOURCE_COMMIT='f2b2c93db528b83e98aba39a5d17ca0decd5ca63'
readonly SOURCE_SHA256='413e7357809ddd12fd80a96a8a396de0e401638d4acd3cb3e37532f0472ac682'
readonly SOURCE_URL="https://raw.githubusercontent.com/google/fonts/${SOURCE_COMMIT}/ofl/bricolagegrotesque/BricolageGrotesque%5Bopsz,wdth,wght%5D.ttf"
readonly FONTTOOLS_WHEEL='https://files.pythonhosted.org/packages/90/27/45f8957c3132917f91aaa56b700bcfc2396be1253f685bd5c68529b6f610/fonttools-4.57.0-py3-none-any.whl'
readonly FONTTOOLS_SHA256='3122c604a675513c68bd24c6a8f9091f1c2376d18e8f5fe5a101746c81b3e98f'

# All axes pinned: each output is a static font. --no-recalc-timestamp keeps the
# source timestamp, so the same input always builds the same bytes.
# Text instances use the 14 pt optical size; the hero uses the 96 pt one
readonly TEXT_OPSZ=14
readonly DISPLAY_OPSZ=96
readonly WIDTH=100

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
out_dir="${repo_root}/assets/fonts"
work_dir="$(mktemp -d)"
trap 'rm -rf "${work_dir}"' EXIT

source_font="${work_dir}/BricolageGrotesque-Variable.ttf"
curl --fail --silent --show-error --location --output "${source_font}" "${SOURCE_URL}"
echo "${SOURCE_SHA256}  ${source_font}" | sha256sum --check --quiet

python3 -m venv "${work_dir}/venv"
wheel="${work_dir}/${FONTTOOLS_WHEEL##*/}"
curl --fail --silent --show-error --location --output "${wheel}" "${FONTTOOLS_WHEEL}"
echo "${FONTTOOLS_SHA256}  ${wheel}" | sha256sum --check --quiet
"${work_dir}/venv/bin/pip" install --quiet --no-deps --no-index "${wheel}"

build_instance() {
  local name="$1" weight="$2" opsz="$3"
  "${work_dir}/venv/bin/fonttools" varLib.instancer "${source_font}" \
    "wght=${weight}" "wdth=${WIDTH}" "opsz=${opsz}" \
    --update-name-table --no-recalc-timestamp \
    --output "${out_dir}/BricolageGrotesque-${name}.ttf"
}

build_instance Regular 400 "${TEXT_OPSZ}"
build_instance Medium 500 "${TEXT_OPSZ}"
build_instance Bold 700 "${TEXT_OPSZ}"
build_instance Display 800 "${DISPLAY_OPSZ}"

(cd "${out_dir}" && sha256sum BricolageGrotesque-*.ttf)
