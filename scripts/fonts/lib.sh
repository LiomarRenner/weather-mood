# shellcheck shell=bash
# Shared helpers for the scripts in scripts/fonts. Source it; do not run it.
# Needs: curl, python3 with the venv module, and sha256sum or shasum (macOS).

# The fonttools release every font script uses, pinned by checksum
readonly FONTTOOLS_WHEEL='https://files.pythonhosted.org/packages/90/27/45f8957c3132917f91aaa56b700bcfc2396be1253f685bd5c68529b6f610/fonttools-4.57.0-py3-none-any.whl'
readonly FONTTOOLS_SHA256='3122c604a675513c68bd24c6a8f9091f1c2376d18e8f5fe5a101746c81b3e98f'

# Hashes of the committed fonts: build-bricolage.sh must produce exactly these, and
# build-glyph-widths.sh measures only these
readonly FONT_SHA256='6b29f6af01a4a5fbdddb7dd85fdc1323357f22cf770d600e1149b20f31a08b67  BricolageGrotesque-Regular.ttf
f11ff5dd8382b280f442949b5c37ef9e13447c6a66da814fd52a0b68c403ca18  BricolageGrotesque-Medium.ttf
6aebc23e4a097b41310341a883e42974ac74edbb94e3b46e83d992becf6bc02a  BricolageGrotesque-Bold.ttf
bad16625a118731d72d4d3cc700ab5e46c2d825edd52c16c04187a17f50f4c1e  BricolageGrotesque-Display.ttf'

fail() {
  echo "${0##*/}: $*" >&2
  exit 1
}

sha256() {
  if command -v sha256sum >/dev/null; then sha256sum "$@"; else shasum -a 256 "$@"; fi
}

# verify FILE HASH: stop with a clear message when the download is not the pinned one
verify() {
  [ "$(sha256 "$1" | cut -d ' ' -f 1)" = "$2" ] || fail "checksum mismatch for ${1##*/}"
}

# verify_fonts DIR: stop unless DIR holds exactly the pinned fonts
verify_fonts() {
  local actual
  actual="$(cd "$1" && sha256 BricolageGrotesque-*.ttf)"
  [ "$(sort <<<"${actual}")" = "$(sort <<<"${FONT_SHA256}")" ] || fail "fonts in ${1##*/} differ from FONT_SHA256"
}

require_tools() {
  command -v curl >/dev/null || fail 'curl is required'
  python3 -c 'import venv, ensurepip' 2>/dev/null || fail 'python3 with the venv module is required (python3-venv on Debian and Ubuntu)'
}

# install_fonttools DIR: a virtual environment in DIR/venv with the pinned fonttools
install_fonttools() {
  python3 -m venv "$1/venv"
  local wheel="$1/${FONTTOOLS_WHEEL##*/}"
  curl --fail --silent --show-error --location --output "${wheel}" "${FONTTOOLS_WHEEL}"
  verify "${wheel}" "${FONTTOOLS_SHA256}"
  "$1/venv/bin/pip" install --quiet --no-deps --no-index "${wheel}"
}
