'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createCatalog, readOptions, validateOptions } = require('../installer/catalog.js');
const manifest = require('../runtime/themes/nano/manifest.json');

test('Nano is selectable on both OpenCode and Antigravity with all four quality levels and palettes', () => {
  const [oc, ag] = createCatalog();
  assert(readOptions(oc).themes.some(t => t.id === 'nano'));
  assert(readOptions(ag).themes.some(t => t.id === 'nano'));
  const quality = manifest.options.find(o => o.id === 'graphics');
  assert.equal(quality.default, 'medium');
  assert.deepEqual(quality.choices.map(c => c.value), ['low','medium','high','hell']);
  const effects = fs.readFileSync(path.join(__dirname,'../runtime/themes/nano/effects.js'),'utf8');
  const ambient = ['low','medium','high','hell'].map(value =>
    Number(effects.match(new RegExp(`${value}:\\s*\\{[^}]*ambient:\\s*(\\d+)`))[1]));
  assert.deepEqual(ambient,[180,720,1500,2800]);
  const palette = manifest.options.find(o => o.id === 'palette');
  assert.equal(palette.palettes.length, 4);
  for (const q of quality.choices) for (const p of palette.palettes) {
    assert.equal(validateOptions(oc, {activeTheme:'nano',petsEnabled:true,activePets:[],themeOptions:{graphics:q.value,palette:p.id}}).activeTheme,'nano');
  }
  assert.equal(validateOptions(ag, {activeTheme:'nano',petsEnabled:true,activePets:[],themeOptions:{graphics:'high',palette:'ion'}}).activeTheme,'nano');
  assert.throws(() => validateOptions(ag, {activeTheme:'nano',petsEnabled:true,activePets:[],themeOptions:{graphics:'unlimited'}}));
  assert.throws(() => validateOptions(oc, {activeTheme:'nano',petsEnabled:true,activePets:[],themeOptions:{graphics:'unlimited'}}));
});

test('real theme loader compiles effects/bootstrap without changing config or world contracts', () => {
  const config = require('../runtime/core/config.js');
  const manager = require('../runtime/core/theme-manager.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'nano-loader-'));
  try {
    config.init({runtimeDir:path.resolve(__dirname,'../runtime'),userDataDir:dir});
    manager.ensureCache(true);
    const injection = manager.buildThemeInjection({activeTheme:'nano',themes:{nano:{graphics:'hell',palette:'ion'}}});
    assert.equal(injection.id,'nano');assert.equal(injection.scope,'visual');
    assert.equal(injection.layoutJs,null);assert.equal(injection.overridesDefaultShell,false);
    assert.equal(injection.effects.options.graphics,'hell');assert.equal(injection.effects.colors.accent,'#78caff');
    assert.doesNotThrow(() => new Function(`return (${injection.effects.code});`));
    assert.doesNotThrow(() => new Function(require('../runtime/core/world/index.js').getBootstrapScript(true)));
    assert(!fs.existsSync(path.join(dir,'config.json')));
    for (const palette of manifest.options.find(o=>o.id==='palette').palettes) {
      const inj=manager.buildThemeInjection({activeTheme:'nano',themes:{nano:{palette:palette.id}}});
      assert.equal(inj.effects.colors.accent,palette.accent);
    }
    const createWorld = require('../runtime/core/world/world-registry.js');
    const world=createWorld();
    world.registerSurface({id:'preserved-test',type:'ground',x:0,y:10,width:100,isFloor:true});
    world.setLegacyManager({entities:[]});
    assert(world.querySurfaces().some(s=>s.id==='preserved-test'));
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('Nano Tech / Tek controls and assembly are independent manifest-driven switches', () => {
  const [oc]=createCatalog();
  assert.equal(manifest.name,'Nano Tech');
  for(const id of ['corePrompt','assembly','hud','intro','organic','glyphs','overload','backdrop']) {
    const option=manifest.options.find(o=>o.id===id);
    assert.equal(option.type,'toggle');assert.equal(option.default,true);
  }
  assert.doesNotThrow(()=>validateOptions(oc,{activeTheme:'nano',petsEnabled:true,activePets:[],themeOptions:{corePrompt:true,assembly:false}}));
  const effects=fs.readFileSync(path.join(__dirname,'../runtime/themes/nano/effects.js'),'utf8');
  assert(!effects.includes('function dockPoint'),'supply proximity chasing must not return');
  for(const form of ['sphere','shield','code','torus','vortex','spiral'])assert(effects.includes(`${form}:{`),form+' has a stable target bank');
  for(const form of ['helix','flower'])assert(effects.includes(`${form}:{`),form+' has a target bank');
  assert(effects.includes('tree,'));
  assert(effects.includes('bird,human,jellyfish:jelly'));
  assert(!effects.includes("bg.fillText("),'Tek has no solid text/icon render');
  assert(!effects.includes("bg.arc("),'Tek has no enclosing ring');
  assert(effects.includes('duration:8000'));
  assert(effects.includes("on(coreControl,'dblclick'"));
  assert(effects.includes("on(coreControl,'click',event=>corePulse(event))"));
  assert(!effects.includes('MAX_HOP = 220'),'no artificial short-hop restriction');
  assert(!effects.includes('fragmentPoint('),'distant deliveries cannot originate next to their target');
  assert(!effects.includes('p.roundTrip'),'no decorative outbound grain auto-returns without object teardown');
  assert(effects.includes('Math.acos('),'skin waves propagate angularly over both hemispheres');
  assert(effects.includes('humanPoint(i)'),'human particles use anatomical volume');
  assert(effects.includes('Số liệu minh họa ngẫu nhiên'),'random figures cannot masquerade as provider usage');
  assert(!effects.includes('cloneNode('),'cinematic destruction never clones native content');
});

test('material is attached to exact object geometry and teardown returns the same slots', () => {
  const effects=fs.readFileSync(path.join(__dirname,'../runtime/themes/nano/effects.js'),'utf8');
  assert(effects.includes('const ASSEMBLY_MS = 2100;'));
  assert(effects.includes('node.loan=p;'));
  assert(effects.includes('if(v.p.loan?.detached)continue;'));
  assert(effects.includes('reservoirPoint(p.loan,t,home)'));
  assert(effects.includes('materialAnchors(job.el,rect,n,owner.direction)'));
  assert(effects.includes('p.attachX=(target.x-rect.x)/rect.w'));
  assert(effects.includes('p.returnAt=job.born+p.attachU*ASSEMBLY_MS'));
  assert(!effects.includes("addParticle(null,target,'in'"),'local feedback must not borrow and return pretend Tek material');
  assert(effects.includes('if(closing)return;'),'a close without an owner cannot invent replacement grains');
  assert(!effects.includes('function reclaimCloud('));
  assert(!effects.includes('p.loan=now()+'),'issued nodes must never respawn on a timer');
  assert(effects.includes('t-lastTransfer>=220'));
  assert(effects.includes('transfers[0].immediate'),'prompt transitions bypass the visual queue delay');
});

test('assembly flights and native OpenCode wordmark have a clearer bounded particle pass', () => {
  const effects=fs.readFileSync(path.join(__dirname,'../runtime/themes/nano/effects.js'),'utf8');
  assert.match(effects,/const flow = \{ low:5, medium:9, high:12, hell:16 \}/);
  assert.match(effects,/const transitLimit = \{ low:14, medium:28, high:44, hell:60 \}/);
  assert.match(effects,/const brandPointLimit = \{ low:750, medium:2800, high:4800, hell:5600 \}/);
  assert(effects.includes('drawMaterialFlights();'),'assembly and return flights receive an explicit visual pass');
  assert(effects.includes("kind==='build'?1.5:1"),'leased material is reserved for real object builds');
  assert(effects.includes('brandPoints:'),'wordmark sampling density remains inspectable without exposing its text');
  assert(effects.includes("c.fillText('opencode'"),'native wordmark is rebuilt as readable lowercase lettering');
});

test('overload is a Tek-origin shockwave with progressive native-surface damage', () => {
  const effects=fs.readFileSync(path.join(__dirname,'../runtime/themes/nano/effects.js'),'utf8');
  const css=fs.readFileSync(path.join(__dirname,'../runtime/themes/nano/theme.css'),'utf8');
  assert(effects.includes("root.setAttribute('data-hx-nano-scene',kind==='intro'?'hidden':'wave')"));
  assert(effects.includes('hitAt:.055+clamp(distance/reach,0,1)*.39'));
  assert(effects.includes('emitSceneFragments(job)'));
  assert(effects.includes('materialAnchors(job.el,job.rect,count,job.direction)'));
  assert(css.includes("[data-hx-nano-scene='wave'] [data-hx-nano-scene-surface='true'][data-hx-nano-scene-hit='true']"));
  assert(effects.includes("if(kind==='intro')for(let i=0;i<profile.debris;i++)"),'arbitrary scene points are used only for the intro assembly');
  assert(effects.includes("if(scene.kind==='overload') {\n      for(const job of scene.surfaceJobs)"),'overload damage waits for target-specific surface jobs');
});
