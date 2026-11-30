#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root=resolve(import.meta.dirname,'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const digest=value=>createHash('sha256').update(value).digest('hex');
const serverSource=read('src/server.mjs');
const cliSource=read('bin/hapa-catalog.mjs');
const appSource=read('web/app.js');
const indexSource=read('web/index.html');
const nodeManifest=JSON.parse(read('hapa-node.json'));
const appManifest=JSON.parse(read('manifest.json'));
const packageJson=JSON.parse(read('package.json'));

const routeMap=new Map();
for(const line of serverSource.split('\n')){
  const methods=routeMethods(line);
  if(!methods.length)continue;
  for(const method of methods){
    for(const match of line.matchAll(/path\s*===\s*'([^']+)'/g))addRoute(method,match[1],'exact');
    for(const match of line.matchAll(/path\.startsWith\('([^']+)'\)/g))addRoute(method,`${match[1]}*`,'prefix');
    for(const match of line.matchAll(/(\/\^.*?\$\/)\.test\(path\)/g))for(const path of expandRoutePattern(match[1]))addRoute(method,path,'pattern');
  }
}
for(const declaration of dynamicPathMatchDeclarations(serverSource)){
  const paths=expandRoutePattern(declaration.pattern);
  for(const occurrence of methodOccurrences(declaration.handler)){
    const condition=nearestSurfaceCondition(declaration.handler,occurrence.index);
    const selected=condition ? paths.filter(path=>path.endsWith(`/${condition}`)) : paths;
    for(const path of selected)addRoute(occurrence.method,path,'pattern');
  }
}
const routes=[...routeMap.values()].sort((a,b)=>a.path.localeCompare(b.path)||a.method.localeCompare(b.method));

const cliPayload=JSON.parse(execFileSync(process.execPath,[resolve(root,'bin/hapa-catalog.mjs'),'help'],{encoding:'utf8',env:{...process.env,NODE_NO_WARNINGS:'1'}}));
const cliCommands=(cliPayload.commands||[]).map(command=>({command,family:command.split(/\s+/)[0],effect:'consult_owning_protocol'}));

const viewBlock=appSource.match(/const VIEW_NODE_LABELS = \{([\s\S]*?)\n\};/)?.[1]||'';
const uiViews=[...viewBlock.matchAll(/(?:'([^']+)'|^\s*([\w-]+)):\s*'([^']+)'/gm)].map(match=>({id:match[1]||match[2],label:match[3]}));
const storefrontUniverses=[...appSource.matchAll(/\{id:'([^']+)',label:'([^']+)'[^}]*source:'([^']+)'[^}]*mode:'([^']+)'\}/g)].map(match=>({id:match[1],label:match[2],source:match[3],mode:match[4]})).slice(0,11);
const navViews=[...indexSource.matchAll(/data-view="([^"]+)"/g)].map(match=>match[1]);
const contracts=Object.entries({...nodeManifest,...appManifest}).filter(([key])=>/(contract|sdk)$/.test(key)).map(([key,value])=>({key,value}));
const contractArtifacts=readdirSync(resolve(root,'docs/contracts'),{recursive:true}).filter(path=>String(path).endsWith('.json')).map(path=>String(path)).sort();
const documentationArtifacts=[...new Set([...readdirSync(resolve(root,'docs'),{recursive:true}).filter(path=>String(path).endsWith('.md')).map(path=>String(path)),'DOCUMENT_CATALOG.md'])].sort();
const routeFamilies=groupCount(routes.map(route=>route.family));
const cliFamilies=groupCount(cliCommands.map(command=>command.family));
const inventory={
  schema:'hapa.catalog.documentation-surface-census.v1',
  node_id:'hapa-catalog-node',
  source_of_truth:['src/server.mjs','bin/hapa-catalog.mjs help','web/app.js','web/index.html','hapa-node.json','manifest.json','package.json'],
  source_fingerprints:{server_sha256:digest(serverSource),cli_sha256:digest(cliSource),web_app_sha256:digest(appSource),web_index_sha256:digest(indexSource),hapa_node_sha256:digest(JSON.stringify(nodeManifest)),manifest_sha256:digest(JSON.stringify(appManifest))},
  counts:{api_routes:routes.length,api_route_families:Object.keys(routeFamilies).length,cli_commands:cliCommands.length,cli_families:Object.keys(cliFamilies).length,ui_views:uiViews.length,storefront_universes:storefrontUniverses.length,protocol_contracts:contracts.length,manifest_contract_declarations:contracts.length,contract_artifacts:contractArtifacts.length,narrative_documents:documentationArtifacts.length,npm_scripts:Object.keys(packageJson.scripts||{}).length},
  authority:{default_bind:'127.0.0.1',public_routes:['GET /','GET /health','GET /web/*','GET /docs/*','POST /auth/bootstrap (first-party loopback UI only)'],api_auth:'Bearer token or first-party same-origin HttpOnly session',ui_context_effect:'presentation_only',external_writes:'disabled unless a separately governed action contract explicitly authorizes them',runtime_data:'external to Git'},
  api:{routes,families:routeFamilies},
  cli:{commands:cliCommands,families:cliFamilies},
  ui:{views:uiViews,nav_views:[...new Set(navViews)],storefront_universes:storefrontUniverses,perspectives:['executive','operator','agent','evidence'],business_roles:['blended','ecommerce','distributor','manufacturer','reseller']},
  protocols:{manifest_declarations:contracts,contract_artifacts:contractArtifacts,card_plane:{origin:nodeManifest.overwind_card_origin,subscriber:nodeManifest.overwind_card_subscriber}},
  documentation:{artifacts:documentationArtifacts},
  verification:{scripts:Object.entries(packageJson.scripts||{}).map(([name,command])=>({name,command}))}
};

const outputs={
  'docs/SURFACE_CENSUS.json':`${JSON.stringify(inventory,null,2)}\n`,
  'docs/SURFACE_CENSUS.md':renderCensus(inventory),
  'docs/API_REFERENCE.md':renderApi(inventory).replace('Public routes are `GET /`, `GET /health`, and first-party session bootstrap. All other application routes require a bearer credential or the first-party same-origin session.','Public loopback resources are `GET /`, `GET /health`, `GET /web/*`, and `GET /docs/*`; `POST /auth/bootstrap` is restricted to the first-party loopback UI. Application data routes under `/capabilities`, `/v1/*`, and `/v2/*` require a bearer credential or the first-party same-origin session. The static documentation and web trees must contain only source-safe public-review material.'),
  'docs/DOCUMENT_CATALOG.md':renderDocumentCatalog(inventory),
  'docs/CLI.md':renderCli(inventory).replace('- Commands classified below as local mutation/governed command may change the local SQLite/audit state; inspect the owning protocol and use dry-run/preview where available.','- Treat every command as potentially stateful unless its name and owning protocol explicitly identify it as a read or preview; use dry-run/preview where available.').replace('## Commands ('+inventory.counts.cli_commands+')','## Operation vocabulary\n\n- Read/introspection verbs commonly include `contract`, `list`, `get`, `status`, `search`, `query`, `describe`, `explain`, `history`, `metrics`, `dimensions`, and `dashboard`. Confirm the owning family before automation.\n- Preview/test verbs include `preview`, `validate`, `--dry-run`, and `self-test`. Fixture/demo commands produce test truth; commands containing `seed` or `import` can still change local state.\n- Local mutation/governed-command verbs include `save`, `create`, `upsert`, `append`, `import`, `commit`, `execute`, `run`, `transition`, `apply`, `generate`, `promote`, `rebuild`, `sync`, `rotate`, `reconcile`, `rollback`, `retire`, `revoke`, `place`, and `merge`.\n- No verb alone authorizes an external write. Provider and source effects require the independent Action Contract, authority, credential reference, precondition, idempotency, receipt, and reconciliation path.\n\n## Commands ('+inventory.counts.cli_commands+')')
};
const checkOnly=process.argv.includes('--check');
const drift=[];
for(const [path,content] of Object.entries(outputs)){
  if(checkOnly){if(read(path)!==content)drift.push(path);}
  else writeFileSync(resolve(root,path),content);
}
if(drift.length){process.stderr.write(`${JSON.stringify({ok:false,error_code:'documentation_surface_drift',drift},null,2)}\n`);process.exit(1);}
process.stdout.write(`${JSON.stringify({ok:true,mode:checkOnly?'check':'write',outputs:Object.keys(outputs),counts:inventory.counts},null,2)}\n`);

function addRoute(method,path,shape){
  const key=`${method} ${path}`;
  routeMap.set(key,{method,path,shape,family:routeFamily(path),effect:['GET','HEAD'].includes(method)?'read':'mutation_or_command'});
}
function routeMethods(source){
  const methods=[...source.matchAll(/req\.method\s*===\s*'([A-Z]+)'/g)].map(match=>match[1]);
  for(const match of source.matchAll(/\[((?:\s*'[A-Z]+'\s*,?)+)\]\.includes\(req\.method\)/g)){
    methods.push(...[...match[1].matchAll(/'([A-Z]+)'/g)].map(item=>item[1]));
  }
  return [...new Set(methods)];
}
function methodOccurrences(source){
  const occurrences=[...source.matchAll(/req\.method\s*===\s*'([A-Z]+)'/g)].map(match=>({method:match[1],index:match.index}));
  for(const match of source.matchAll(/\[((?:\s*'[A-Z]+'\s*,?)+)\]\.includes\(req\.method\)/g)){
    for(const item of match[1].matchAll(/'([A-Z]+)'/g))occurrences.push({method:item[1],index:match.index});
  }
  return occurrences.sort((left,right)=>left.index-right.index||left.method.localeCompare(right.method));
}
function dynamicPathMatchDeclarations(source){
  const declarations=[];
  for(const match of source.matchAll(/const\s+(\w+)\s*=\s*path\.match\((\/\^.*?\$\/)\);/g)){
    const name=match[1];
    const handlerMatch=new RegExp(`if\\s*\\(\\s*${name}\\s*\\)\\s*\\{`,'g');
    handlerMatch.lastIndex=match.index+match[0].length;
    const handlerStart=handlerMatch.exec(source);
    if(!handlerStart)throw new Error(`No route handler found for dynamic path matcher ${name}`);
    const openBrace=source.indexOf('{',handlerStart.index);
    declarations.push({name,pattern:match[2],handler:balancedBlock(source,openBrace)});
  }
  return declarations;
}
function balancedBlock(source,openBrace){
  let depth=0;
  for(let index=openBrace;index<source.length;index+=1){
    if(source[index]==='{')depth+=1;
    else if(source[index]==='}'&&--depth===0)return source.slice(openBrace,index+1);
  }
  throw new Error(`Unterminated route handler block at source offset ${openBrace}`);
}
function nearestSurfaceCondition(source,index){
  const window=source.slice(Math.max(0,index-240),index);
  return [...window.matchAll(/surface\s*===\s*'([^']+)'/g)].at(-1)?.[1]||'';
}
function expandRoutePattern(pattern){
  let variants=[pattern.slice(2,-2).replaceAll('\\/','/')];
  variants=variants.flatMap(value=>{
    const optional=value.match(/\(\?:\/\(([-A-Za-z0-9|]+)\)\)\?/);
    if(!optional)return[value];
    return [value.replace(optional[0],''),...optional[1].split('|').map(option=>value.replace(optional[0],`/${option}`))];
  });
  variants=variants.map(value=>value.replace(/\(\[\^\/\]\+\)/g,':id').replaceAll('[^/]+',':id'));
  let expanded=true;
  while(expanded){
    expanded=false;
    variants=variants.flatMap(value=>{
      const alternatives=value.match(/\(([-A-Za-z0-9|]+)\)/);
      if(!alternatives)return[value];
      expanded=true;
      return alternatives[1].split('|').map(option=>value.replace(alternatives[0],option));
    });
  }
  return [...new Set(variants.map(value=>value.replaceAll('\\.','.').replaceAll('.*','*')))].sort();
}
function routeFamily(path){
  const segments=path.replace(/^\//,'').split('/').filter(Boolean);
  if(['v1','v2'].includes(segments[0]))return `${segments[0]}/${(segments[1]||'root').replace(/[:*].*/,':resource')}`;
  return segments[0]||'root';
}
function groupCount(values){return Object.fromEntries([...new Set(values)].sort().map(value=>[value,values.filter(candidate=>candidate===value).length]));}
function renderCensus(data){
  return `# .hapaCatalog Surface Census\n\nCanonical machine inventory: [SURFACE_CENSUS.json](SURFACE_CENSUS.json)  \nRegenerate: \`npm run docs:surfaces\`\n\nThis census is derived from live source rather than manually maintained feature counts. It describes discoverable interfaces; it does not grant authority or claim production evidence.\n\n## Current surface\n\n| Surface | Count | Owning source |\n| --- | ---: | --- |\n| HTTP route declarations | ${data.counts.api_routes} | \`src/server.mjs\` |\n| HTTP route families | ${data.counts.api_route_families} | generated grouping |\n| CLI commands | ${data.counts.cli_commands} | \`hapa-catalog help\` |\n| CLI command families | ${data.counts.cli_families} | generated grouping |\n| Management UI views | ${data.counts.ui_views} | \`VIEW_NODE_LABELS\` |\n| Storefront universes | ${data.counts.storefront_universes} | \`STOREFRONT_UNIVERSES\` |\n| Manifest contract declarations | ${data.counts.manifest_contract_declarations} | source-safe manifests |\n| Contract/schema artifacts | ${data.counts.contract_artifacts} | \`docs/contracts/\` |\n| Verification scripts | ${data.counts.npm_scripts} | \`package.json\` |\n\n## UI nodes\n\n${data.ui.views.map(view=>`- **${view.label}** — \`?view=${view.id}\``).join('\n')}\n\n## Storefront universes\n\n| Universe | Source | Projection mode |\n| --- | --- | --- |\n${data.ui.storefront_universes.map(item=>`| ${item.label} | ${item.source} | ${item.mode} |`).join('\n')}\n\n## API families\n\n${Object.entries(data.api.families).map(([family,count])=>`- \`${family}\`: ${count} declared routes`).join('\n')}\n\nFull route-level inventory: [API reference](API_REFERENCE.md).\n\n## CLI families\n\n${Object.entries(data.cli.families).map(([family,count])=>`- \`${family}\`: ${count} commands`).join('\n')}\n\nFull command inventory: [CLI reference](CLI.md).\n\n## Truth and authority boundary\n\n- The service binds to loopback by default.\n- API clients use bearer credentials; first-party web/Electron uses a short-lived same-origin HttpOnly session.\n- Executive, Operator, Agent, Evidence, and business-role selections change presentation and default questions, never permission.\n- Source Card identity/history and Catalog commerce, composition, ownership, and analytics projections remain separate.\n- Fixture, scenario, proposal-only, local-test, live-integration, human-review, and production evidence remain labeled.\n- External provider, payment, fulfillment, supplier, publishing, and source writes remain disabled unless a separate governed action contract and operator authority explicitly enable them.\n- Runtime databases, tokens, logs, imports, caches, and generated projections remain outside Git.\n\n## Source fingerprints\n\n${Object.entries(data.source_fingerprints).map(([name,value])=>`- \`${name}\`: \`${value}\``).join('\n')}\n`;
}
function renderApi(data){
  const families=Object.groupBy(data.api.routes,route=>route.family);
  return `# .hapaCatalog API Reference\n\nNarrative contracts and examples: [API.md](API.md)  \nCanonical machine inventory: [SURFACE_CENSUS.json](SURFACE_CENSUS.json)  \nRegenerate: \`npm run docs:surfaces\`\n\nDefault base URL: \`http://127.0.0.1:8770\`. Public routes are \`GET /\`, \`GET /health\`, and first-party session bootstrap. All other application routes require a bearer credential or the first-party same-origin session. Route presence does not imply write authority.\n\n## Response and safety contract\n\n- JSON success uses \`ok: true\`; typed failures use \`ok: false\`, \`error_code\`, \`message\`, \`stage\`, and optional \`correlation_id\`.\n- Mutations enforce declared scopes and preserve actor, provenance, idempotency, audit, and truth metadata where the owning domain requires them.\n- Analytics plans are bounded and parameterized; arbitrary SQL is not accepted.\n- Pagination, watermarks, freshness, truth class, privacy suppression, and degraded/local-stale state remain explicit on supporting families.\n- External writes are disabled unless a separately governed provider/action contract is configured and authorized.\n\n## Declared routes (${data.api.routes.length})\n\n${Object.entries(families).sort(([a],[b])=>a.localeCompare(b)).map(([family,routes])=>`### \`${family}\` (${routes.length})\n\n${routes.map(route=>`- \`${route.method} ${route.path}\` — ${route.effect.replaceAll('_',' ')}${route.shape==='exact'?'':`; ${route.shape} route`}`).join('\n')}`).join('\n\n')}\n`;
}
function renderCli(data){
  const families=Object.groupBy(data.cli.commands,command=>command.family);
  return `# .hapaCatalog CLI Reference\n\nCanonical help: \`node bin/hapa-catalog.mjs help\`  \nMachine inventory: [SURFACE_CENSUS.json](SURFACE_CENSUS.json)  \nRegenerate: \`npm run docs:surfaces\`\n\nThe CLI emits JSON. It uses the same core feature spine as API, web, Electron, tests, and the static read-only projections. Run from the repository root or through the installed \`hapa-catalog\` binary.\n\n## Safety\n\n- Read and preview commands do not grant authority.\n- Commands classified below as local mutation/governed command may change the local SQLite/audit state; inspect the owning protocol and use dry-run/preview where available.\n- Fixture/demo/self-test commands produce local test truth and no production credit.\n- Source repositories, payment, fulfillment, supplier, provider, and publishing systems are not written unless a separately configured and authorized Action Contract says otherwise.\n- Output must not contain bearer values, raw credentials, or private source payloads.\n\n## Environment\n\n- \`HAPA_CATALOG_STATE_ROOT\` — external runtime root.\n- \`HAPA_CATALOG_TOKEN\` — explicit API/CLI credential override.\n- \`HAPA_CATALOG_PORT\` / \`HAPA_CATALOG_HOST\` — service bind; loopback remains the safe default.\n- Granular data, artifact, database, token, board, provider, and Overwind variables are documented in [RUNBOOK.md](RUNBOOK.md) and the source-safe manifests.\n\n## Commands (${data.cli.commands.length})\n\n${Object.entries(families).sort(([a],[b])=>a.localeCompare(b)).map(([family,commands])=>`### \`${family}\` (${commands.length})\n\n${commands.map(item=>`- \`${item.command}\` — ${item.effect.replaceAll('_',' ')}`).join('\n')}`).join('\n\n')}\n`;
}
function renderDocumentCatalog(data){
  const groups=Object.groupBy(data.documentation.artifacts,path=>path.includes('/')?path.split('/')[0]:'core');
  return `# Documentation Catalog\n\nHuman entry point: [INDEX.md](INDEX.md)  \nRegenerate: \`npm run docs:surfaces\`\n\nThis generated catalog links every Markdown document beneath \`docs/\`. Inclusion means discoverable source material; it does not elevate planning, audit, fixture, or historical evidence to current implementation truth. Start with the curated index and follow each document's truth labels.\n\n${Object.entries(groups).sort(([a],[b])=>a.localeCompare(b)).map(([group,paths])=>`## ${group==='core'?'Core documents':`\`${group}/\``}\n\n${paths.map(path=>`- [${path}](${encodeURI(path)})`).join('\n')}`).join('\n\n')}\n`;
}
