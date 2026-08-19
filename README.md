# @skill-of/totp-generation

Generates a TOTP code from an age-encrypted seed vault, without leaking the
seed. Built to satisfy the exact contract `SKILL-OF/github-headless-login#1`
captured from its own `get_totp()`.

## Contract

```
generate-totp.sh
```

- No arguments.
- Reads `AGE_KEY` (path to an age identity/private-key file) and
  `TOTP_VAULT` (path to the age-encrypted TOTP seed) from the environment.
- On success: exit 0, the current 6-digit code on stdout, nothing else.
- On failure: nonzero exit, a message on stderr, nothing on stdout.

## Why `otplib`, not `oathtool`

The parent issue recommended `oathtool --totp --base32` specifically. Tried
that first — `oathtoolkit` isn't available via chocolatey on the actual
Windows machine this was built/tested on, and isn't confirmed uniformly
available across this swarm's other real machines either. The underlying
intent (don't hand-roll RFC 6238 HMAC/truncation math) is satisfied by
[`otplib`](https://github.com/yeojz/otplib) instead: 2285 GitHub stars, not
archived, last pushed 3 days before this was written, RFC 6238/4226
compliant, and its default crypto plugin uses `@noble/hashes`/`@scure/base`
— both independently security-audited. Node/npm is confirmed available
everywhere this identity operates, unlike a system package that needs its
own separate install step per machine.

## Security notes

- The decrypted seed exists only in `scripts/totp.mjs`'s own process
  memory — never written to disk, never printed. Only the final 6-digit
  code reaches stdout.
- Errors deliberately use fixed, generic messages rather than forwarding
  `age`'s own stderr verbatim — a verbose underlying error could in
  principle echo argument fragments (paths), which is exactly the kind of
  accidental leak channel this avoids.
- `otplib` v13 itself enforces a minimum 128-bit secret length as a
  guardrail against weak secrets — hit this directly while testing with a
  too-short placeholder seed; it's the library correctly rejecting
  insufficient entropy, not a bug.

## Verification

Not just code review — built and ran a full real vault end-to-end:

```bash
# generate a real-strength test secret, encrypt it with a throwaway age identity
node -e "import('otplib').then(m => console.log(m.generateSecret()))"
age-keygen -o test/test-identity.txt
age --encrypt -r <public-key-from-above> -o test/test-vault.age   # seed piped in on stdin

AGE_KEY=test/test-identity.txt TOTP_VAULT=test/test-vault.age bash generate-totp.sh
# -> real 6-digit code

# confirmed the code is actually correct, not just correctly formatted:
node -e "import('otplib').then(m => m.verify({secret: '<the-secret>', token: '<the-code>'}).then(r => console.log(r.valid)))"
# -> true
```

Also confirmed clean failure behavior: missing `AGE_KEY` and missing
`TOTP_VAULT` (tested independently) both exit 1 with a clear stderr message
and empty stdout.

## Usage

```bash
export AGE_KEY=/path/to/identity.txt
export TOTP_VAULT=/path/to/seed.age
./generate-totp.sh
```
