#!/usr/bin/env bash
# Builds the four static Bricolage Grotesque instances in assets/fonts from the
# official variable font. React Native does not apply variable font axes
# reliably on Android, so the app ships static files.
#
# The output is committed: nobody needs to run this to clone and run the app.
# Run it again only to change an instance or update the source font; then
# update EXPECTED_SHA256 with the hashes it prints.
#
# Usage: scripts/fonts/build-bricolage.sh
# Needs: see lib.sh.
set -euo pipefail

# shellcheck source=scripts/fonts/lib.sh
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

# google/fonts commit and checksum of the source file
readonly SOURCE_COMMIT='f2b2c93db528b83e98aba39a5d17ca0decd5ca63'
readonly SOURCE_SHA256='413e7357809ddd12fd80a96a8a396de0e401638d4acd3cb3e37532f0472ac682'
readonly SOURCE_URL="https://raw.githubusercontent.com/google/fonts/${SOURCE_COMMIT}/ofl/bricolagegrotesque/BricolageGrotesque%5Bopsz,wdth,wght%5D.ttf"

# All axes pinned: each output is a static font. --no-recalc-timestamp keeps the
# source timestamp, so the same input always builds the same bytes.
# Text instances use the 14 pt optical size; the hero uses the 96 pt one
readonly TEXT_OPSZ=14
readonly DISPLAY_OPSZ=96
readonly WIDTH=100

# Hashes of the committed output; the build fails if it produces anything else
readonly EXPECTED_SHA256='6b29f6af01a4a5fbdddb7dd85fdc1323357f22cf770d600e1149b20f31a08b67  BricolageGrotesque-Regular.ttf
f11ff5dd8382b280f442949b5c37ef9e13447c6a66da814fd52a0b68c403ca18  BricolageGrotesque-Medium.ttf
6aebc23e4a097b41310341a883e42974ac74edbb94e3b46e83d992becf6bc02a  BricolageGrotesque-Bold.ttf
bad16625a118731d72d4d3cc700ab5e46c2d825edd52c16c04187a17f50f4c1e  BricolageGrotesque-Display.ttf'

require_tools

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
out_dir="${repo_root}/assets/fonts"
work_dir="$(mktemp -d)"
build_dir="${work_dir}/out"
trap 'rm -rf "${work_dir}"' EXIT
mkdir "${build_dir}"

source_font="${work_dir}/BricolageGrotesque-Variable.ttf"
curl --fail --silent --show-error --location --output "${source_font}" "${SOURCE_URL}"
verify "${source_font}" "${SOURCE_SHA256}"

install_fonttools "${work_dir}"

build_instance() {
  local name="$1" weight="$2" opsz="$3"
  "${work_dir}/venv/bin/fonttools" varLib.instancer "${source_font}" \
    "wght=${weight}" "wdth=${WIDTH}" "opsz=${opsz}" \
    --update-name-table --no-recalc-timestamp --quiet \
    --output "${build_dir}/BricolageGrotesque-${name}.ttf"
}

build_instance Regular 400 "${TEXT_OPSZ}"
build_instance Medium 500 "${TEXT_OPSZ}"
build_instance Bold 700 "${TEXT_OPSZ}"
build_instance Display 800 "${DISPLAY_OPSZ}"

# Built in a temporary folder: assets/fonts changes only when all four match
actual="$(cd "${build_dir}" && sha256 BricolageGrotesque-*.ttf)"
if [ "$(sort <<<"${actual}")" != "$(sort <<<"${EXPECTED_SHA256}")" ]; then
  echo "${actual}" >&2
  fail 'output differs from EXPECTED_SHA256; nothing was written to assets/fonts'
fi
mv "${build_dir}"/BricolageGrotesque-*.ttf "${out_dir}/"
echo "${0##*/}: four instances written to assets/fonts"
