import { spawn } from 'node:child_process';
import { unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const secretFile = resolve('functions/.secret.local');
const firebaseCli = resolve('node_modules/firebase-tools/lib/bin/firebase.js');
const emulatorSecret = 'mbtech-emulator-only-secret-not-a-real-paystack-key';

function run(command, args, label) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, { stdio: 'inherit', env: process.env });
    child.once('error', rejectRun);
    child.once('exit', (code, signal) => {
      if (code === 0) return resolveRun();
      rejectRun(new Error(`${label} failed (exit=${code}, signal=${signal || 'none'}).`));
    });
  });
}

async function main() {
  try {
    await run('npm', ['ci', '--prefix', 'functions'], 'Installing Firebase Functions dependencies');
    await writeFile(secretFile, `PAYSTACK_SECRET_KEY=${emulatorSecret}\n`, { mode: 0o600 });
    await run(
      process.execPath,
      [
        firebaseCli,
        'emulators:exec',
        '--project',
        'demo-mbtech-rules',
        '--only',
        'firestore,functions',
        'node scripts/paystack-webhook-emulator-smoke.mjs',
      ],
      'Paystack Functions emulator checks',
    );
  } finally {
    await unlink(secretFile).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
