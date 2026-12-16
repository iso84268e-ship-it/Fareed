import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

describe('Security & Firestore Rules Hardening', () => {
  it('contains zero hardcoded OWNER_EMAILS or owner email addresses in src/ and firestore.rules', () => {
    const firebaseSrc = fs.readFileSync(path.join(root, 'src/services/firebase.ts'), 'utf8');
    const diwanSrc = fs.readFileSync(path.join(root, 'src/components/DiwanScreen.tsx'), 'utf8');
    const moreSrc = fs.readFileSync(path.join(root, 'src/components/MoreHubScreen.tsx'), 'utf8');
    const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

    expect(firebaseSrc).not.toContain('OWNER_EMAILS');
    expect(diwanSrc).not.toContain('OWNER_EMAILS');
    expect(moreSrc).not.toContain('OWNER_EMAILS');
    expect(rulesSrc).not.toMatch(/@gmail\.com/i);
    expect(firebaseSrc).not.toMatch(/@gmail\.com/i);
  });

  it('locks down client writes to roles/{uid} and enforces owner checks on appConfig/maker', () => {
    const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

    expect(rulesSrc).toContain('match /roles/{userId}');
    expect(rulesSrc).toContain('allow write: if false;');
    expect(rulesSrc).toContain('match /appConfig/{docId}');
    expect(rulesSrc).toContain('allow write: if isOwner()');
    expect(rulesSrc).toContain('match /auditLogs/{logId}');
  });
});
