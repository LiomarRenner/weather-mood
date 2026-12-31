# shellcheck shell=bash
# Shared helpers for the scripts in scripts/fonts. Source it; do not run it.
# Needs: curl, python3 with the venv module, and sha256sum or shasum (macOS).

# The fonttools release every font script uses, pinned by checksum
readonly FONTTOOLS_WHEEL='https://files.pythonhosted.org/packages/90/27/45f8957c3132917f91aaa56b700bcfc2396be1253f685bd5c68529b6f610/fonttools-4.57.0-py3-none-any.whl'
readonly FONTTOOLS_SHA256='3122c604a675513c68bd24c6a8f9091f1c2376d18e8f5fe5a101746c81b3e98f'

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
