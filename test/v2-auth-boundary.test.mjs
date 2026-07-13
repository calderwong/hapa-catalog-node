import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../src/server.mjs';

test('all v2 Card routes require the shared application credential boundary',async()=>{
  const root=mkdtempSync(join(tmpdir(),'hcat-v2-auth-'));
  const handle=await startServer({root:process.cwd(),dataDir:join(root,'data'),artifactDir:join(root,'artifacts'),token:'v2-auth-test',port:0});
  try{
    const probes=[
      ['GET','/v2/card-query/contract'],
      ['GET','/v2/card-capabilities'],
      ['POST','/v2/card-compositions/validate'],
      ['POST','/v2/card-capabilities/preview'],
      ['POST','/v2/card-providers/certify'],
      ['POST','/v2/card-compositions/command']
    ];
    for(const [method,path] of probes){
      const response=await fetch(`${handle.url}${path}`,{method,headers:method==='POST'?{'Content-Type':'application/json'}:{},body:method==='POST'?JSON.stringify({}):undefined});
      assert.equal(response.status,401,`${method} ${path} must reject unauthenticated access`);
      const payload=await response.json();assert.equal(payload.error_code,'unauthorized');
    }
    const authenticated=await fetch(`${handle.url}/v2/card-query/contract`,{headers:{Authorization:'Bearer v2-auth-test'}});
    assert.equal(authenticated.status,200);assert.equal((await authenticated.json()).ok,true);
  }finally{handle.server.closeAllConnections?.();handle.server.close();handle.core.close();}
});
