import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const allowedLinux = new Set(['gnome_libsecret', 'kwallet', 'kwallet5', 'kwallet6']);
const keyTag='bewerbungsdesk-desktop-key:v1:';
const workspaceTag='bewerbungsdesk-desktop-workspace:v1';
const max=1_500_000;
const fail=(code)=>Object.assign(Error(code),{code});

// Native-main-only adapter. Never pass safeStorage, a key, or its wrapper to a renderer.
function assertCredentialStore({platform,safeStorage,appReady}){
 if(typeof appReady!=='function'||!appReady()||!['darwin','win32','linux'].includes(platform)||safeStorage?.isEncryptionAvailable?.()!==true)throw fail('native_keychain_unavailable');
 if(platform==='linux'&&!allowedLinux.has(safeStorage.getSelectedStorageBackend?.()))throw fail('native_keychain_unavailable');
}
function decode(value,length){
 if(typeof value!=='string'||value.length>2_000_000||!/^[A-Za-z0-9_-]+$/.test(value))throw fail('encrypted_workspace_invalid');
 const b=Buffer.from(value,'base64url');
 if(b.toString('base64url')!==value||(length!==undefined&&b.length!==length))throw fail('encrypted_workspace_invalid');
 return b;
}
function aad(revision){
 if(!Number.isSafeInteger(revision)||revision<0)throw fail('encrypted_workspace_invalid');
 return Buffer.from(`${workspaceTag}:${revision}`);
}
function createCodec(k, context){
 let closed=false;
 function access(){if(closed)throw fail('native_workspace_closed');assertCredentialStore(context);}
 return Object.freeze({
  seal(state,revision){
   access();const data=Buffer.from(JSON.stringify(state));if(!data.length||data.length>max)throw fail('workspace_too_large');
   try{const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',k,iv);cipher.setAAD(aad(revision));const ciphertext=Buffer.concat([cipher.update(data),cipher.final()]);
    return JSON.stringify({format:workspaceTag,version:1,revision,iv:iv.toString('base64url'),tag:cipher.getAuthTag().toString('base64url'),ciphertext:ciphertext.toString('base64url')});
   }finally{data.fill(0);}
  },
  open(record,expectedRevision){
   access();try{if(typeof record!=='string'||record.length>2_000_300)throw fail('encrypted_workspace_invalid');const v=JSON.parse(record);
    if(v?.format!==workspaceTag||v.version!==1||v.revision!==expectedRevision)throw fail('encrypted_workspace_invalid');
    const encrypted=decode(v.ciphertext);if(!encrypted.length||encrypted.length>max)throw fail('encrypted_workspace_invalid');
    const decipher=createDecipheriv('aes-256-gcm',k,decode(v.iv,12));decipher.setAAD(aad(expectedRevision));decipher.setAuthTag(decode(v.tag,16));
    const data=Buffer.concat([decipher.update(encrypted),decipher.final()]);try{return JSON.parse(data.toString('utf8'));}finally{data.fill(0);}
   }catch{throw fail('encrypted_workspace_invalid');}
  },
  close(){closed=true;k.fill(0);}
 });
}

export function createWorkspaceProtector(context){
 assertCredentialStore(context);
 const dataKey=randomBytes(32);
 try{
  const wrapped=context.safeStorage.encryptString(keyTag+dataKey.toString('base64url'));
  if(!Buffer.isBuffer(wrapped)||!wrapped.length||wrapped.length>65536)throw fail('native_keychain_unavailable');
  return {wrapped:Buffer.from(wrapped), protector:createCodec(dataKey,context)};
 }catch{dataKey.fill(0);throw fail('native_keychain_unavailable');}
}

export function openWorkspaceProtector(context,wrapped){
 assertCredentialStore(context);
 try{
  if(!Buffer.isBuffer(wrapped)||!wrapped.length||wrapped.length>65536)throw fail('native_keychain_unavailable');
  const d=context.safeStorage.decryptString(wrapped);
  if(typeof d!=='string'||!d.startsWith(keyTag))throw fail('native_keychain_unavailable');
  const dataKey=decode(d.slice(keyTag.length),32);
  return createCodec(dataKey,context);
 }catch{throw fail('native_keychain_unavailable');}
}
