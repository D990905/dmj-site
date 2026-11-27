/* Synthetic account, gzip and full-cache tests. Never calls a live service. */
'use strict';
const assert = require('node:assert/strict');
const {gzipSync} = require('node:zlib');
const raw = '<?xml version="1.0"?><gpx><trk><trkseg><trkpt lat="0" lon="0"/></trkseg></trk></gpx>';
let owner = null, delivered, downloads = [], writes = 0, locks = 0;
const data = new Map();
globalThis.localStorage = {
  getItem(key) { return data.get(key) ?? null; },
  setItem() { writes++; throw new DOMException('Full storage', 'QuotaExceededError'); }
};
globalThis.RDStorage = {withSessionLock(fn) { locks++; return Promise.resolve().then(fn); }};
const sb = {storage:{from(bucket){
  assert.equal(bucket, 'tracks');
  return {download(path) {
    downloads.push(path);
    return delivered ? delivered(path) :
      Promise.resolve({data:new Blob([gzipSync(raw)]),error:null});
  }};
}}};
globalThis.DMJAuth = {
  currentUserId:()=>owner, _ensureClient:async()=>{}, _supabase:()=>sb
};
const cloud = require('./js/cloud-sync.js');
(async()=>{
  owner='account-a';
  const old = await cloud.ensureTrack('legacy');
  assert.deepEqual(old, {ok:false,reason:'local-write-failed'});
  const counters=[writes,locks];
  let record = await cloud.ensureTrack('saved', {readOnly:true});
  assert.deepEqual(record,{ok:true,source:'cloud',trackText:raw});
  assert.deepEqual([writes,locks],counters,'no persistent write or lock');
  assert.equal(downloads.at(-1),'account-a/saved/track.gpx.gz');
  data.set('rd_account-a_track_v1_cached',raw);
  const before = downloads.length;
  record=await cloud.ensureTrack('cached',{readOnly:true});
  assert.deepEqual(record,{ok:true,source:'local',trackText:raw});
  assert.equal(downloads.length,before);
  data.set('rd_account-a_cloud_deleted_v1',JSON.stringify({removed:1}));
  assert.deepEqual(await cloud.ensureTrack('removed',{readOnly:true}),{ok:false,reason:'deleted'});
  delivered=()=>{owner='account-b';return Promise.resolve({data:new Blob([gzipSync(raw)]),error:null});};
  assert.deepEqual(await cloud.ensureTrack('saved',{readOnly:true}),{ok:false,reason:'account-changed'});
  assert.deepEqual([writes,locks],counters,'no cache effect from other-account response');
  console.log('PASS: gzip restore under full cache, local fast path, deletion and owner guards');
})().catch(e=>{console.error(e);process.exitCode=1;});
