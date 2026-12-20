import test from 'node:test';import assert from 'node:assert/strict';
import {createBackup,readBackup} from '../public/backup.mjs';import {blankWorkspace} from '../public/domain.mjs';
const testPass='unreal fixture passphrase 123';
test('encrypted backup is portable, omits approval grants and round-trips exact data',async()=>{const raw=blankWorkspace();raw.profile.name='Fixture only';raw.sandboxEnabled=true;raw.approvals={old:'x'};const sealed=await createBackup(raw,testPass);assert.doesNotMatch(sealed,/Fixture only|Nordbogen/);const opened=await readBackup(sealed,testPass);assert.deepEqual(opened,{...raw,sandboxEnabled:false,approvals:{}});});
test('wrong password and unsupported format leave state untouched',async()=>{const sealed=await createBackup(blankWorkspace(),testPass);await assert.rejects(readBackup(sealed,'a different fixture phrase'),/backup_invalid/);await assert.rejects(readBackup('{"format":"other"}',testPass),/backup_invalid/);});
