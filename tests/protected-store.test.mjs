import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkspaceProtector, openWorkspaceProtector } from '../desktop/protected-store.mjs';

// Mimic only the opaque token contract. This does not emulate or verify a real OS keychain.
function harness(platform='linux',backend='gnome_libsecret'){
 let next=0;let available=true;let ready=true;const vault=new Map();
 const ctx={platform,appReady:()=>ready,safeStorage:{
  isEncryptionAvailable:()=>available,getSelectedStorageBackend:()=>backend,
  encryptString(v){const h=`credential-store-fixture-${++next}`;vault.set(h,v);return Buffer.from(h);},
  decryptString(v){const key=vault.get(v.toString());if(!key)throw Error('wrong fixture profile');return key;}
 }};
 return {ctx,backend:v=>{backend=v;},available:v=>{available=v;},ready:v=>{ready=v;},ops:()=>next};
}

test('native workspace codec round-trips through an opaque credential wrapper',()=>{
 const h=harness();const {protector,wrapped}=createWorkspaceProtector(h.ctx);
 const state={profile:{cv:'EXAMPLE RESUME ONLY'},notes:['Example note']};
 const record=protector.seal(state,9);assert.doesNotMatch(record,/EXAMPLE RESUME|Example note/);assert.notEqual(record,protector.seal(state,9));
 protector.close();assert.throws(()=>protector.seal(state,10),/native_workspace_closed/);
 const reopened=openWorkspaceProtector(h.ctx,wrapped);
 assert.deepEqual(reopened.open(record,9),state);reopened.close();
});

test('the native prototype will not wrap keys with Linux basic_text, unknown providers, or a locked platform',()=>{
 const h=harness();for(const backend of ['basic_text','unknown','unexpected']){
  h.backend(backend);assert.throws(()=>createWorkspaceProtector(h.ctx),/native_keychain_unavailable/);
 }
 h.backend('kwallet6');h.available(false);assert.throws(()=>createWorkspaceProtector(h.ctx),/native_keychain_unavailable/);
 h.available(true);h.ready(false);assert.throws(()=>createWorkspaceProtector(h.ctx),/native_keychain_unavailable/);
 assert.equal(h.ops(),0);
});

test('wrong fixture profile, changed record, and revision mismatch are rejected without replacement',()=>{
 const h=harness('darwin');const {protector,wrapped}=createWorkspaceProtector(h.ctx);
 const rec=protector.seal({example:'EXAMPLE'},1);
 assert.throws(()=>openWorkspaceProtector(harness('darwin').ctx,wrapped),/native_keychain_unavailable/);
 assert.throws(()=>protector.open(rec,2),/encrypted_workspace_invalid/);
 const tampered=JSON.parse(rec);tampered.revision=2;assert.throws(()=>protector.open(JSON.stringify(tampered),2),/encrypted_workspace_invalid/);
 const corrupt=JSON.parse(rec);const bytes=Buffer.from(corrupt.ciphertext,'base64url');bytes[0]^=1;corrupt.ciphertext=bytes.toString('base64url');
 assert.throws(()=>protector.open(JSON.stringify(corrupt),1),/encrypted_workspace_invalid/);assert.deepEqual(protector.open(rec,1),{example:'EXAMPLE'});
 protector.close();
});

test('backend downgrade after initialization stops both sealing and opening',()=>{
 const h=harness('linux','kwallet');const {protector}=createWorkspaceProtector(h.ctx);const raw=protector.seal({fixture:true},0);
 h.backend('basic_text');assert.throws(()=>protector.seal({fixture:true},1),/native_keychain_unavailable/);assert.throws(()=>protector.open(raw,0),/native_keychain_unavailable/);
 h.backend('kwallet');assert.deepEqual(protector.open(raw,0),{fixture:true});protector.close();
});
