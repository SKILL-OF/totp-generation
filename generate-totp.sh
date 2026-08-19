#!/usr/bin/env bash
# External contract, captured verbatim from SKILL-OF/github-headless-login#1's
# get_totp():
#   - No arguments.
#   - Forwards AGE_KEY (path to age identity file) and TOTP_VAULT (path to
#     the age-encrypted seed) env vars.
#   - Exit 0 + 6-digit code on stdout on success.
#   - Nonzero exit + message on stderr on failure.
#
# Thin wrapper around scripts/totp.mjs -- the actual TOTP math is otplib
# (github.com/yeojz/otplib, RFC 6238-compliant, not hand-rolled here), per
# the issue's own recommendation to use a well-vetted existing
# implementation rather than hand-rolling HMAC/dynamic-truncation
# arithmetic. Deviates from the issue's specific `oathtool` suggestion --
# see README for why.
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "generate-totp.sh: node is required but not found on PATH." >&2
  exit 1
fi

if ! command -v age >/dev/null 2>&1; then
  echo "generate-totp.sh: age is required but not found on PATH." >&2
  exit 1
fi

node "$DIR/scripts/totp.mjs"
