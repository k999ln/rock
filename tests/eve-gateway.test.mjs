import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
void test('Eve gateway durable limits, crash recovery and strict model input contract',()=>{
 const result=spawnSync('python3',['-m','unittest','test_gateway.py'],{cwd:new URL('../toolkits/eve-model/',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+result.stderr);
});
