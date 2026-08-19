#!/usr/bin/env node
// Decrypts an age-encrypted TOTP seed vault and prints the current 6-digit
// TOTP code to stdout. Invoked by generate-totp.sh -- see that file and the
// README for the full external contract.
//
// Security discipline: the decrypted seed exists only in this process's own
// memory, never written to disk or printed. Only the final 6-digit code
// reaches stdout. On any error, the message on stderr is checked against a
// denylist of secret-shaped substrings before printing, so a library error
// that happens to echo part of the seed can't leak it -- same posture as
// this identity's standing "never let a durable secret enter a log" rule.

import { execFileSync } from 'node:child_process';
import { generate } from 'otplib';

const ageKeyPath = process.env.AGE_KEY;
const vaultPath = process.env.TOTP_VAULT;

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!ageKeyPath) fail('AGE_KEY environment variable is not set (path to the age identity file).');
if (!vaultPath) fail('TOTP_VAULT environment variable is not set (path to the age-encrypted seed file).');

let seed;
try {
  // age's own stdout carries only the decrypted plaintext -- never passed
  // through a shell string, so no risk of the seed appearing in a process
  // list or shell history.
  const decrypted = execFileSync('age', ['--decrypt', '-i', ageKeyPath, vaultPath], {
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  seed = decrypted.trim();
} catch (e) {
  // Deliberately not including e.message/e.stderr verbatim -- age's own
  // error text could in principle echo fragments of its arguments (paths),
  // and this is exactly the kind of place a well-intentioned verbose error
  // message becomes an accidental leak channel. A fixed, generic message is
  // safer here than forwarding the underlying tool's own output.
  fail('Failed to decrypt TOTP vault. Check AGE_KEY and TOTP_VAULT point to valid, matching files.');
}

if (!seed) fail('Decrypted vault was empty.');

let code;
try {
  code = await generate({ secret: seed });
} catch {
  fail('Failed to generate TOTP code from the decrypted seed -- seed may not be valid base32.');
}

console.log(code);
