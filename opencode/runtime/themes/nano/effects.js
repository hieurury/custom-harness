(function (cfg) {
  'use strict';
  // OpenCode 2.3: Nano Tech / Tek coding core, obstacle avoidance and optional UI assembly.
  // Native actions are never delayed. Removed chrome gets a short-lived, inert,
  // sanitized visual stand-in; editors, code, secrets and embedded media are omitted.
  const root = document.documentElement;
  const o = cfg.options || {};
  const profiles = {
    low:    { max: 480, ambient: 180, burst: 24, tiles: 48, sheets: 4, fps: 30, dpr: 1, pixels: 1500000, bloom: 0, links: 0, wave: .52, rings: 1, debris: 240, cinematic: 4800 },
    medium: { max: 1800, ambient: 720, burst: 70, tiles: 150, sheets: 7, fps: 60, dpr: 1.25, pixels: 3000000, bloom: 1, links: 1, wave: .82, rings: 2, debris: 900, cinematic: 5600 },
    high:   { max: 6000, ambient: 1500, burst: 180, tiles: 420, sheets: 10, fps: 60, dpr: 1.6, pixels: 6000000, bloom: 2, links: 2, wave: 1.12, rings: 3, debris: 2400, cinematic: 6400 },
    hell:   { max: 18000, ambient: 2800, burst: 540, tiles: 1400, sheets: 16, fps: 60, dpr: 2, pixels: 12000000, bloom: 3, links: 4, wave: 1.5, rings: 4, debris: 6400, cinematic: 7200 },
  };
  const quality = Object.hasOwn(profiles, o.graphics) ? o.graphics : 'medium';
  const profile = profiles[quality];
  const signatures = {
    graphite: { secondary: '#d5e6a3', shade: '#468c82', speed: 1, orbit: .3, sparks: .1 },
    ion: { secondary: '#a0a8ff', shade: '#326bb8', speed: 1.35, orbit: .15, sparks: .7 },
    amethyst: { secondary: '#f5a7dd', shade: '#8757bd', speed: .78, orbit: 1.5, sparks: .35 },
    solar: { secondary: '#ff8261', shade: '#ae6b41', speed: 1.14, orbit: .6, sparks: 1.2 },
  };
  const signature = signatures[o.palette] || signatures.graphite;
  const color = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;
  const colors = [color(cfg.colors?.accent, '#9ce8c4'), signature.shade, signature.secondary, color(cfg.colors?.fg, '#e2e9e9')];
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let motion = 'full';
  let disposed = false;
  let raf = 0, flushTimer = 0, width = 0, height = 0, lastFrame = 0, framesDrawn = 0, rendering = false;
  let lastTyping = -Infinity, lastNavigation = location.pathname, submitIntent = null;
  const cleanups = [], animations = new Set(), portals = new Map(), streams = new Set();
  const assemblyShells = new Map(), textLengths = new WeakMap(), glyphJobs = [], glyphCache = new Map(), brandClouds = new Map();
  const glyphAtlas=document.createElement('canvas');glyphAtlas.width=128;glyphAtlas.height=96;
  const atlas=glyphAtlas.getContext('2d',{willReadFrequently:true});
  const textHighlight=typeof Highlight==='function'&&CSS.highlights?new Highlight():null;
  const previousHighlight=CSS.highlights?.get('hx-nano-synthesis');
  if(textHighlight)CSS.highlights.set('hx-nano-synthesis',textHighlight);
  const glyphBlends=[1,2,3,4].map(i=>{
    const name=`hx-nano-synthesis-${i}`,previous=CSS.highlights?.get(name);
    const highlight=textHighlight?new Highlight():null;
    if(highlight)CSS.highlights.set(name,highlight);
    return {name,previous,highlight};
  });
  let glyphsFormed=0, lastMetrics=-Infinity, lastBrand=-Infinity;
  const builds = new Map(), restorations = new Map(), buildTimers = new Set();
  const reservoir = { x:0, y:0, homeX:0, homeY:0, goalX:0, goalY:0, vx:0, vy:0, rx:0, ry:0, scale:1, introScale:1, layoutScale:1, energy:0, phase:0, cursor:0, departures:0, returns:0, outstanding:0, recycled:0, mode:'idle', shape:'sphere', shapeSince:0, morphAt:0, morphProgress:1, travel:0, rotationAngle:0, bootAt:0, rotation:{cy:1,sy:0,ct:1,st:0} };
  const transfers = [], ripples = [], recycling = [], bridges = [], pulses = [], localEffects = [];
  const materialOwners = new Map();
  const ASSEMBLY_MS = 2100;
  const flow = { low:5, medium:9, high:12, hell:16 }[quality];
  const transitLimit = { low:14, medium:28, high:44, hell:60 }[quality];
  const brandPointLimit = { low:750, medium:2800, high:4800, hell:5600 }[quality];
  let grainSerial = 0, ownerSerial = 0, materialCancelled = 0, lastMaterialReturn = null, renderedCoreNodes = 0;
  const recentMaterialReturns=[];
  const signals = new Map(), composerStates = new Map();
  let coreControl = null, hud = null, promptRequested = false, editRevision = 0, layoutDirty = true, lastLayout = -Infinity, lastTransfer = -Infinity, runningTools = 0;
  const MIN_SCALE = .64;
  const flightLimit=()=>Math.hypot(width,height)+64;
  let longestHop = 0, transfersLaunched = 0, flightsReturned = 0, lastInteraction = performance.now();
  const pointer = { x:-1000,y:-1000, overCore:false };
  const telemetry = { tab:'content', awake:false, until:0, nextAt:performance.now()+8000, demo:true, target:0, cycles:0, clicks:0, doubleClicks:0, lastPulse:0, lastRender:-Infinity, signature:'', turns:0, codeBlocks:0, surfaces:0, chars:0, tokens:0, tokenSource:'estimate', shown:0, points:[], born:0, retired:-Infinity, rect:null };
  const boot = { active:false, started:0, progress:1, emitted:false, duration:8000 };
  const overload = { heat:0, phase:'idle', threshold:12, detonations:0, lastClick:-Infinity, tint:colors[0] };
  const scene = { active:false, kind:null, started:0, duration:0, progress:0, fragments:[], panels:[], surfaces:new Map(), surfaceJobs:[], hitCount:0, timeout:0, reveal:0, radiusProperty:null };
  const surfaceWaves = [];
  const fieldCells = [], hudRefs = {};
  let occluders = [], projected = [];
  const known = new WeakSet(), streamedAt = new WeakMap();
  const candidates = new Set(), dirtyStreams = new Set();
  const particles = [], sheets = [], dust = [];
  const counts = Object.create(null);
  const buckets = Array.from({ length: 12 }, () => []);
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const now = () => performance.now();
  const random = (a, b) => a + Math.random() * (b - a);
  const owner = 'theme:nano-tech';
  const bus = window.__hxBus;

  // Selectors verified against OpenCode 2.3 renderer component templates.
  const COMPOSER = '[data-component="composer"]';
  const PROMPT_SHELL = '[data-slot="new-session-composer"], [data-component="session-composer-dock"]';
  const EDITOR = '[data-component="composer-editor"]';
  const USER = '[data-component="user-message"]';
  const ASSISTANT = '[data-slot="session-turn-assistant-content"]';
  const MARKDOWN = '[data-component="markdown"]';
  const CODE = '[data-component="markdown-code"], pre';
  const TOOL = '[data-component="tool-output"], [data-component="tool-part-wrapper"], [data-component="execute-tool-calls"]';
  const ACTIVITY = `${ASSISTANT} [data-status="running"], ${ASSISTANT} [data-status="streaming"], [data-slot="session-turn-thinking-row"][data-live-slot]`;
  const PORTAL = '.desktop-app-menu, .desktop-app-menu-sub, [data-component="menu-v2-content"], [data-slot="dialog-container"], [role="dialog"], [data-component="composer-suggestions"], [role="tabpanel"], [data-component="terminal"], .hx-panel';
  const SCENE_TARGETS = `${COMPOSER}, ${PROMPT_SHELL}, ${USER}, ${MARKDOWN}, ${CODE}, ${TOOL}, ${PORTAL}, [data-slot="header"], [data-slot="titlebar-v2"], [data-slot="sidebar-header"], [data-slot="session-side-panel"], header, aside, main, button:not(#hx-nano-core-control), a, input, textarea, select, [role="button"], [role="tab"], p, h1, h2, h3, pre, blockquote, li`;
  const WATCH = [USER, MARKDOWN, CODE, TOOL, PORTAL, COMPOSER, ACTIVITY].join(',');
  const OWNED = '#hx-nano-layer, #hx-nano-core-control, #hx-nano-hud';
  root.setAttribute('data-hx-theme', 'nano');
  root.setAttribute('data-hx-nano-brand', 'nano-tech');
  root.setAttribute('data-hx-nano-core', 'tek');
  root.setAttribute('data-hx-nano-quality', quality);

  const host = document.createElement('div');
  host.id = 'hx-nano-layer';
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483100;contain:strict;overflow:hidden;';
  const fieldCanvas=document.createElement('canvas'),ambient = document.createElement('canvas'), canvas = document.createElement('canvas');
  for (const c of [fieldCanvas,ambient,canvas]) { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';host.append(c); }
  document.body.append(host);
  fieldCanvas.id='hx-nano-atmosphere';ambient.id = 'hx-nano-reservoir';canvas.id = 'hx-nano-transfers';
  const ghostHost = document.createElement('div');
  ghostHost.id = 'hx-nano-ghosts';
  ghostHost.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;';
  host.insertBefore(ghostHost,canvas);
  const fieldCtx=fieldCanvas.getContext('2d'),bg = ambient.getContext('2d'), ctx = canvas.getContext('2d');
  const glow = document.createElement('canvas');glow.width = glow.height = 48;
  const glowContext = glow.getContext('2d');
  const gradient = glowContext.createRadialGradient(24,24,0,24,24,24);
  gradient.addColorStop(0, colors[0]);gradient.addColorStop(.15, colors[0] + '90');gradient.addColorStop(1, colors[0] + '00');
  glowContext.fillStyle = gradient;glowContext.fillRect(0,0,48,48);
  const grid = document.createElement('canvas');grid.width=grid.height=96;
  const gridContext=grid.getContext('2d');
  gridContext.fillStyle=colors[0];gridContext.fillRect(47,47,1,1);gridContext.fillRect(1,1,1,1);
  const fieldPattern=bg.createPattern(grid,'repeat');
  const backdrop=document.createElement('canvas');backdrop.width=640;backdrop.height=400;
  const nebula=backdrop.getContext('2d');
  for(const [x,y,r,c] of [[140,190,250,colors[1]],[470,110,220,colors[2]],[360,350,250,colors[0]]]) {
    const haze=nebula.createRadialGradient(x,y,0,x,y,r);haze.addColorStop(0,c+'38');haze.addColorStop(.45,c+'12');haze.addColorStop(1,c+'00');nebula.fillStyle=haze;nebula.fillRect(0,0,640,400);
  }

  function on(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  }
  function bounds(el) {
    if (!(el instanceof Element) || !el.isConnected || el.closest('[hidden], [inert], [aria-hidden="true"]')) return null;
    if (el.getAttribute('data-state')==='closed') return null;
    if(el.checkVisibility&&!el.checkVisibility({checkVisibilityCSS:true}))return null;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > height || r.right < 0 || r.left > width) return null;
    return { x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(width, r.right) - Math.max(0,r.left), h: Math.min(height, r.bottom) - Math.max(0,r.top) };
  }
  function center(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  function record(type, rect, source='opencode-dom') {
    counts[type] = (counts[type] || 0) + 1;
    bus?.emit('nano:activity', { type, source, rect: rect ? { ...rect } : null });
  }
  function defer(fn, ms) {
    const id=setTimeout(()=>{buildTimers.delete(id);fn();},ms);buildTimers.add(id);return id;
  }
  function restore(el) {
    const saved=restorations.get(el);if(!saved)return;
    for(const [name,value,priority] of saved) {
      if(value)el.style.setProperty(name,value,priority);else el.style.removeProperty(name);
    }
    restorations.delete(el);
  }
  function finishBuild(el,reason='complete') {
    const job=builds.get(el);if(!job)return;
    clearTimeout(job.timeout);buildTimers.delete(job.timeout);
    restore(el);builds.delete(el);
    if(job.closing&&reason!=='complete'&&job.owner){
      job.owner.closing=false;
      for(const p of job.owner.grains)if(p.phase==='bound')p.returnAt=Infinity;
    }
    if(job.ghost)el.remove();
    job.done?.(reason);
  }
  function finishAll(reason='interrupt') { for(const el of builds.keys())finishBuild(el,reason); }
  function refreshOcclusion() {
    occluders=[];
    // Prefer current visible content, not the first 160 historical blocks. Include
    // the markdown container itself so nested lists/streaming prose cannot leak.
    const nodes=document.querySelectorAll(`${COMPOSER}, ${PROMPT_SHELL}, ${CODE}, ${USER}, ${TOOL}, ${PORTAL}, ${MARKDOWN}, [data-component="new-session-wordmark"], [data-slot="header"], [data-slot="titlebar-v2"], [data-slot="sidebar-header"], aside, [data-slot="session-side-panel"], button:not(#hx-nano-core-control), a, input, textarea, select, [role="button"], [role="tab"], [role="toolbar"]`);
    for(let i=nodes.length-1;i>=Math.max(0,nodes.length-700);i--) {
      if(nodes[i].closest(OWNED))continue;
      if(nodes[i].matches('[role="tabpanel"]'))continue;
      if(nodes[i].getAttribute('data-hx-nano-prompt')==='closed')continue;
      const r=bounds(nodes[i]);if(r&&!occluders.some(parent=>r.x>=parent.x&&r.y>=parent.y&&r.x+r.w<=parent.x+parent.w&&r.y+r.h<=parent.y+parent.h))occluders.push(r);
      if(occluders.length>=160)break;
    }
    layoutDirty=true;
  }
  function clearance(x,y,radius) {
    let result=Math.min(x,width-x,y,height-y)-radius-14;
    for(const r of occluders) {
      const dx=Math.max(r.x-x,0,x-r.x-r.w),dy=Math.max(r.y-y,0,y-r.y-r.h);
      const distance=dx||dy?Math.hypot(dx,dy):-Math.min(x-r.x,r.x+r.w-x,y-r.y,r.y+r.h-y);
      result=Math.min(result,distance-radius-32);
    }
    return result;
  }
  function planAvoidance(t) {
    if(scene.active)return;
    if(boot.active&&boot.progress<.65)return;
    if(!layoutDirty||t-lastLayout<200)return;
    layoutDirty=false;lastLayout=t;
    const positions=[{x:reservoir.homeX,y:reservoir.homeY}];
    for(let y=1;y<7;y++)for(let x=1;x<11;x++)positions.push({x:width*x/11,y:height*y/7});
    // Rectangle edges supply precise safe candidates between the coarse samples.
    const gap=reservoir.rx*1.16+34;
    for(const r of occluders.slice(0,40))positions.push({x:r.x-gap,y:reservoir.homeY},{x:r.x+r.w+gap,y:reservoir.homeY},{x:reservoir.homeX,y:r.y-gap},{x:reservoir.homeX,y:r.y+r.h+gap});
    let best=null;
    for(const size of [1,.84,.68]) {
      const margin=reservoir.rx*1.16*size+15;
      const probes=[...positions,{x:margin,y:reservoir.homeY},{x:width-margin,y:reservoir.homeY},{x:reservoir.homeX,y:margin},{x:reservoir.homeX,y:height-margin}];
      for(const p of probes) {
        const radius=reservoir.rx*1.16*size,c=clearance(p.x,p.y,radius);
        if(c<0)continue;
        const score=Math.hypot(p.x-reservoir.homeX,p.y-reservoir.homeY)+Math.hypot(p.x-reservoir.goalX,p.y-reservoir.goalY)*.14;
        if(!best||score<best.score)best={...p,score,size};
      }
      if(best)break;
    }
    if(!best) {
      // Dense/small windows: choose the least obstructed location; never sit on
      // top of native controls. Rendering masks and hit-test suppression remain.
      for(const p of positions) {
        const score=clearance(p.x,p.y,reservoir.rx*.68)*-8+Math.hypot(p.x-reservoir.homeX,p.y-reservoir.homeY)*.08;
        if(!best||score<best.score)best={...p,score,size:.68};
      }
    }
    const current=clearance(reservoir.goalX,reservoir.goalY,reservoir.rx*1.16*reservoir.layoutScale);
    const homeDistance=Math.hypot(reservoir.goalX-reservoir.homeX,reservoir.goalY-reservoir.homeY);
    if(best&&(current<0||Math.hypot(best.x-reservoir.homeX,best.y-reservoir.homeY)<homeDistance-55||best.size>reservoir.layoutScale+.01)) {
      reservoir.goalX=best.x;reservoir.goalY=best.y;reservoir.layoutScale=best.size;
    }
  }
  const smooth=v=>v*v*v*(v*(v*6-15)+10);
  function shapeTarget(p,shape) {
    return p.forms[shape]||p.forms.sphere;
  }
  function animatePose(p,shape,time) {
    const base=shapeTarget(p,shape),v=p.live||(p.live={x:0,y:0,z:0});v.x=base.x;v.y=base.y;v.z=base.z;
    const t=time*.00045;
    if(shape==='code') {
      // Continuous dataflow: branches route packets, sorting lanes exchange them,
      // then columns compact the result. No static code icon or synthetic text.
      const stage=Math.floor(t/3)%3,u=(p.u+t*(.16+(p.group%3)*.04))%1;
      const lane=(p.group%9-4)/5;
      v.x=u*1.9-.95;v.y=lane*.8;v.z=(Math.floor(p.group/9)%3-1)*.32;
      if(stage===0)v.y+=Math.max(0,v.x+.18)*(p.group%2?1:-1)*.48;
      else if(stage===1)v.y=mix(lane*.8,-lane*.8,smooth(clamp((u-.25)*2,0,1)));
      else {v.x=lane*.83;v.y=u*1.75-.88;v.z+=Math.sin(u*TAU+t)*.16;}
      v.y=clamp(v.y,-.87,.87)+Math.sin(p.phase+t*2)*.018;v.z+=Math.cos(p.phase+t)*.04;
    } else if(shape==='helix') {
      const a=p.u*TAU*2.5+(p.group%2?Math.PI:0)+t*.65;
      v.x=Math.cos(a)*.5;v.z=Math.sin(a)*.5;
      if(p.group%9===0){v.x*=p.u;v.z*=p.u;}
    } else if(shape==='bird') {
      if(base.wing)v.y+=Math.abs(base.x)*Math.sin(t*2.2)*.22;
      v.z+=Math.sin(t*2.2+base.x*2)*Math.abs(base.x)*.12;
    } else if(shape==='human') {
      if(base.y>.28){v.x+=Math.sin(t*1.2+(base.x>0?Math.PI:0))*(base.y-.28)*.045;v.z+=Math.cos(t*1.2)*base.x*.05;}
      else {v.y+=Math.sin(t*1.2)*.012;v.z+=Math.sin(t*1.2)*Math.max(0,.5+base.y)*.012;}
    } else if(shape==='tree'||shape==='flower') {
      v.x+=Math.sin(t+base.y*2)*Math.max(0,.6-base.y)*.055;v.z+=Math.cos(t*.8+base.x*3)*.035;
    } else if(shape==='jellyfish') {
      if(base.y>0){v.x+=Math.sin(t*2-base.y*4+p.group)*base.y*.08;v.z+=Math.cos(t*2-base.y*4)*.07;}
      else {v.x*=1+Math.sin(t*2)*.08;v.z*=1+Math.sin(t*2)*.08;}
    }
    return v;
  }
  function chooseShape(shape,t) {
    if(shape===reservoir.shape)return;
    reservoir.shape=shape;reservoir.shapeSince=t;reservoir.morphAt=t;reservoir.morphProgress=0;
    for(const p of dust){p.fx=p.hx;p.fy=p.hy;p.fz=p.hz;}
  }
  function signal(type) {
    lastInteraction=now();setHudAwake(false);
    const shape=type==='typing'||type==='code'?'code':type==='stream'?'torus':type==='tool:appear'?'vortex':type==='close'||type==='send'?'spiral':type==='response:settled'?'sphere':'shield';
    const mode=type==='close'?'reclaim':type==='typing'?'typing':type==='stream'||type==='code'?'synthesis':type==='tool:appear'?'processing':type==='response:settled'?'settling':'assembly';
    signals.set(mode,{shape,mode,until:now()+4200,priority:type==='close'||type==='send'?4:type==='typing'?3:2});
    reservoir.energy=Math.min(1.5,reservoir.energy+.12);wake();
  }
  function reservoirPoint(index, time, out) {
    const p=dust[index%dust.length];
    if(!p)return {x:reservoir.x,y:reservoir.y,z:0};
    const t=time*.00016*signature.speed;
    const target=animatePose(p,reservoir.shape,time),morph=smooth(reservoir.morphProgress);
    p.hx=mix(p.fx,target.x,morph);p.hy=mix(p.fy,target.y,morph);p.hz=mix(p.fz,target.z,morph);
    const breath=1+Math.sin(p.theta*4+t*2)*.012;
    const x=p.hx*breath,y=p.hy*breath,z0=p.hz*breath;
    const {cy,sy,ct,st}=reservoir.rotation;
    const xx=x*cy+z0*sy,zz=z0*cy-x*sy,yy=y*ct-zz*st;
    const z=zz*ct+y*st;
    const perspective=1+z*.12;
    let px=reservoir.x+xx*reservoir.rx*reservoir.scale*reservoir.introScale*perspective;
    let py=reservoir.y+yy*reservoir.ry*reservoir.scale*reservoir.introScale*perspective;
    const dx=px-pointer.x,dy=py-pointer.y,d=Math.hypot(dx,dy)||1;
    const force=Math.max(0,1-d/125)**2*14*reservoir.introScale;
    px+=(dx/d-dy/d*.35)*force;py+=(dy/d+dx/d*.35)*force;
    for(const wave of ripples) {
      const age=clamp((time-wave.born)/wave.life,0,1),wx=px-wave.x,wy=py-wave.y,wd=Math.hypot(wx,wy)||1;
      const displacement=Math.max(0,1-Math.abs(wd-age*wave.radius)/45)*(1-age)*18*wave.power;
      px+=wx/wd*displacement;py+=wy/wd*displacement;
    }
    // A geodesic front travels over BOTH hemispheres, starting at the hit point.
    // This displaces the existing skin; it is not a ring expanding off the core.
    let crest=0,lift=0;
    const normalLength=Math.hypot(xx,yy,z)||1;
    for(const wave of surfaceWaves) {
      const age=clamp((time-wave.born)/wave.life,0,1);
      const angle=Math.acos(clamp((xx*wave.x+yy*wave.y+z*wave.z)/normalLength,-1,1));
      const distance=angle-age*Math.PI*1.12;
      const band=Math.exp(-distance*distance/ .038)*(1-age*.55);
      crest=Math.max(crest,band);lift+=Math.cos(distance*17)*band*22*wave.power;
    }
    px+=xx/normalLength*lift;py+=yy/normalLength*lift;
    out.x=px;out.y=py;out.z=z;out.crest=crest;
  }
  function materialPoint(toward) {
    // Emit from the facing skin, not a random point on the back of the core.
    const dx=toward.x-reservoir.x,dy=toward.y-reservoir.y,d=Math.hypot(dx,dy)||1;
    const r=Math.min(d*.6,reservoir.rx*reservoir.scale*.82);
    return {x:reservoir.x+dx/d*r,y:reservoir.y+dy/d*r};
  }
  function lendMaterial(target) {
    if(particles.filter(p=>p.phase!=='bound').length>=transitLimit)return null;
    if(reservoir.outstanding>=Math.floor(dust.length*.18))return null;
    // Reserve an actual unowned node on the facing hemisphere. It remains drawn
    // in the core until departure, then ONLY its travelling object is rendered.
    let best=null,score=Infinity;const at={};
    for(let n=0;n<dust.length;n++) {
      const index=(n+reservoir.cursor)%dust.length,node=dust[index];if(node.loan)continue;
      reservoirPoint(index,now(),at);
      const distance=Math.hypot(at.x-target.x,at.y-target.y)+(at.z<0?reservoir.rx:0);
      if(distance<score){score=distance;best={index,node,x:at.x,y:at.y,z:at.z};}
    }
    if(best)reservoir.cursor=(best.index+1)%dust.length;
    return best;
  }
  function releaseGrain(p,arrived=false) {
    if(p.loan===null)return;
    const node=dust[p.loan];
    if(node?.loan===p)node.loan=null;
    p.owner?.grains.delete(p);reservoir.outstanding=Math.max(0,reservoir.outstanding-1);
    if(p.owner?.closing&&!p.owner.grains.size)materialOwners.delete(p.owner.el);
    if(arrived){reservoir.returns++;reservoir.recycled++;flightsReturned++;}
    else materialCancelled++;
    p.loan=null;
  }
  function clearMaterial() {
    for(const p of particles)releaseGrain(p);
    particles.length=0;materialOwners.clear();
  }
  function materialOwner(el,rect) {
    let owner=materialOwners.get(el);
    if(!owner){
      const c=center(rect),dx=c.x-reservoir.x,dy=c.y-reservoir.y,length=Math.hypot(dx,dy)||1;
      owner={id:++ownerSerial,el,rect:{...rect},fromRight:dx<0,fromBottom:dy<0,frontAxis:Math.abs(dx)>=Math.abs(dy)?'x':'y',direction:{x:dx/length,y:dy/length},anchors:[],grains:new Set(),closing:false};
      materialOwners.set(el,owner);
    }
    return owner;
  }
  function returnGrain(p,t) {
    if(particles.filter(other=>other!==p&&other.phase!=='bound').length>=transitLimit){p.returnAt=t+80;return;}
    p.sx=p.x;p.sy=p.y;p.kind='return';p.phase='return';p.born=t;
    const home={};reservoirPoint(p.loan,t,home);p.tx=home.x;p.ty=home.y;
    p.life=flightDuration({x:p.sx,y:p.sy},home);
  }
  function materialAnchors(el,rect,count,direction) {
    const points=[],seen=new Set();
    const add=(r,ratios=[.5])=>{
      if(!r||r.width<=0||r.height<=0||r.right<rect.x||r.left>rect.x+rect.w||r.bottom<rect.y||r.top>rect.y+rect.h)return;
      const y=clamp(r.top+r.height*.5,rect.y+1,rect.y+rect.h-1);
      for(const ratio of ratios) {
        const x=clamp(r.left+r.width*ratio,rect.x+1,rect.x+rect.w-1),key=`${Math.round(x/3)}:${Math.round(y/3)}`;
        if(!seen.has(key)){seen.add(key);points.push({x,y});}
      }
    };
    if(el instanceof Element) {
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node,visited=0;
      while((node=walker.nextNode())&&visited++<1200) {
        const parent=node.parentElement;
        if(!node.length||!parent||parent.closest('[contenteditable],[data-sensitive],input,textarea,script,style,[aria-hidden="true"]'))continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const line of range.getClientRects())add(line,[.2,.5,.8]);
      }
      let visitedElements=0;
      for(const child of el.querySelectorAll('button,a,[role="button"],[role="tab"],svg,img,canvas,[data-slot],:empty')) {
        if(visitedElements++>=500)break;
        if(child.closest('[contenteditable],[data-sensitive],[aria-hidden="true"]'))continue;
        if(child.checkVisibility&&!child.checkVisibility({checkVisibilityCSS:true}))continue;
        add(child.getBoundingClientRect());
      }
    }
    if(!points.length) {
      const cols=Math.max(1,Math.ceil(Math.sqrt(count*rect.w/Math.max(1,rect.h)))),rows=Math.ceil(count/cols);
      for(let row=0;row<rows;row++)for(let col=0;col<cols&&points.length<count;col++)points.push({x:rect.x+(col+.5)*rect.w/cols,y:rect.y+(row+.5)*rect.h/rows});
    }
    const cx=rect.x+rect.w/2,cy=rect.y+rect.h/2;
    points.sort((a,b)=>(a.x-cx)*direction.x+(a.y-cy)*direction.y-((b.x-cx)*direction.x+(b.y-cy)*direction.y));
    if(points.length<=count)return points;
    return Array.from({length:count},(_,i)=>points[Math.min(points.length-1,Math.floor((i+.5)*points.length/count))]);
  }
  function queueTransfer(rect,type,emit,job=null) {
    if(disposed||motion!=='full'||document.hidden)return;
    const key=job?null:type;
    const existing=key&&transfers.find(item=>item.key===key&&Math.hypot(center(item.rect).x-center(rect).x,center(item.rect).y-center(rect).y)<100);
    if(existing){existing.rect={...rect};existing.emit=emit;return;}
    const immediate=type==='open'||type==='close';
    const priority=immediate?0:job?1:type==='typing'?2:3;
    if(transfers.length>=profile.sheets*2) {
      let replace=transfers.findLastIndex(entry=>entry.priority>priority);
      if(replace<0&&immediate)replace=transfers.findLastIndex(entry=>!entry.immediate);
      if(replace<0){if(job)finishBuild(job.el);return;}
      const [discarded]=transfers.splice(replace,1);if(discarded.job)finishBuild(discarded.job.el);
    }
    const item={rect:{...rect},type,emit,job,key,priority,immediate};
    const before=transfers.findIndex(entry=>entry.priority>priority);
    if(before<0)transfers.push(item);else transfers.splice(before,0,item);
    signal(type);
    wake();
  }
  function updateReservoir(t,dt) {
    updateBoot(t);
    updateScene(t);
    if(!scene.active&&t-overload.lastClick>650)overload.heat=Math.max(0,overload.heat-dt*.085);
    const heat=clamp(overload.heat,0,1),hot=heat<.5?heat*2:(heat-.5)*2;
    const from=heat<.5?colors[0]:'#ffba63',to=heat<.5?'#ffba63':'#ff354d';
    overload.tint='#'+[1,3,5].map(i=>Math.round(mix(parseInt(from.slice(i,i+2),16),parseInt(to.slice(i,i+2),16),hot)).toString(16).padStart(2,'0')).join('');
    for(let i=surfaceWaves.length-1;i>=0;i--)if(t-surfaceWaves[i].born>=surfaceWaves[i].life)surfaceWaves.splice(i,1);
    for(let i=bridges.length-1;i>=0;i--)if(t-bridges[i].born>=bridges[i].life)bridges.splice(i,1);
    for(let i=recycling.length-1;i>=0;i--)if(t>=recycling[i].at) {
      reservoir.outstanding=Math.max(0,reservoir.outstanding-recycling[i].amount);
      reservoir.recycled+=recycling[i].amount;recycling.splice(i,1);
    }
    while(transfers.length&&transfers[0].job&&!builds.has(transfers[0].job.el))transfers.shift();
    if(!scene.active&&transfers.length&&(transfers[0].immediate||t-lastTransfer>=220)) {
      const next=transfers.shift();next.emit();transfersLaunched++;lastTransfer=t;
    }
    planAvoidance(t);
    // Exact critically damped spring: continuous velocity, no target chasing,
    // frame-rate-dependent lerp, teleport or hard speed cutoff.
    const omega=3.6,decay=Math.exp(-omega*dt),oldX=reservoir.x,oldY=reservoir.y;
    for(const [axis,velocity,goal] of [['x','vx','goalX'],['y','vy','goalY']]) {
      const delta=reservoir[axis]-reservoir[goal],c=reservoir[velocity]+omega*delta;
      reservoir[axis]=reservoir[goal]+(delta+c*dt)*decay;
      reservoir[velocity]=(reservoir[velocity]-omega*c*dt)*decay;
    }
    reservoir.travel+=Math.hypot(reservoir.x-oldX,reservoir.y-oldY);
    const organicForms=['sphere','tree','bird','helix','human','jellyfish','flower','torus'];
    const idleForm=o.organic===false?'sphere':organicForms[Math.floor((t-reservoir.idleAt)/14000)%organicForms.length];
    let selected={shape:idleForm||'sphere',mode:'idle',priority:0};
    for(const [key,item] of signals) {
      if(item.until<t){signals.delete(key);continue;}
      if(item.priority>=selected.priority)selected=item;
    }
    if(o.stream!==false&&runningTools&&selected.priority<3)selected={shape:runningTools>1?'helix':'vortex',mode:'processing',priority:2};
    else if(o.stream!==false&&streams.size&&selected.priority<2)selected={shape:streams.size>1?'vortex':'torus',mode:'synthesis',priority:1};
    // Morph immediately when state changes. A delayed shape swap followed by a
    // fresh morph made prompt-open and prompt-close feel like a sudden pop.
    if(selected.shape!==reservoir.shape)chooseShape(selected.shape,t);
    reservoir.mode=selected.mode;
    reservoir.morphProgress=clamp((t-reservoir.morphAt)/1800,0,1);
    reservoir.rotationAngle+=dt*.13*signature.speed;
    const mouseYaw=pointer.overCore?clamp((pointer.x-reservoir.x)/reservoir.rx,-1,1)*.3:0;
    const rotation=reservoir.rotation,desiredYaw=['shield','code','tree','bird','human','flower','jellyfish'].includes(reservoir.shape)?Math.sin(t*.00012)*.3+mouseYaw:reservoir.rotationAngle+mouseYaw;
    rotation.yaw=(rotation.yaw||0)+Math.atan2(Math.sin(desiredYaw-(rotation.yaw||0)),Math.cos(desiredYaw-(rotation.yaw||0)))*(1-Math.exp(-dt*1.8));
    const tilt=-.18+(pointer.overCore?clamp((pointer.y-reservoir.y)/reservoir.ry,-1,1)*.2:0);
    rotation.cy=Math.cos(rotation.yaw);rotation.sy=Math.sin(rotation.yaw);rotation.ct=Math.cos(tilt);rotation.st=Math.sin(tilt);
    const desired=1-(1-MIN_SCALE)*reservoir.outstanding/(profile.burst*2.5+reservoir.outstanding);
    reservoir.materialScale=desired;
    reservoir.scale=mix(reservoir.scale,desired*reservoir.layoutScale,1-Math.exp(-dt*2.4));
    reservoir.energy=Math.max(0,reservoir.energy-dt*.35);
    updateIdleTelemetry(t);
    updateCoreControl();
  }
  function coreEnabled() { return o.ambient!==false&&motion==='full'; }
  function corePromptEnabled() { return o.corePrompt!==false&&coreEnabled(); }
  function attribute(el,name,value) { if(value===null){if(el.hasAttribute(name))el.removeAttribute(name);}else if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
  function hasDraft(el) {
    const editor=el.querySelector(EDITOR),attachments=el.querySelector('[data-component="composer-attachments"]');
    // Read only a boolean; never retain, clone, log or clear a user's draft.
    return Boolean(editor?.textContent.trim()||attachments?.children.length||el.querySelector('input[type="file"]')?.files?.length);
  }
  function restoreComposer(state) {
    attribute(state.el,'inert',state.inert);attribute(state.el,'aria-hidden',state.ariaHidden);attribute(state.el,'data-hx-nano-prompt',state.marker);
    if(state.shell&&state.shell!==state.el){const saved=assemblyShells.get(state.shell);if(saved){attribute(state.shell,'inert',saved.inert);attribute(state.shell,'aria-hidden',saved.ariaHidden);attribute(state.shell,'data-hx-nano-prompt-shell',saved.marker);}}
  }
  function setComposerClosed(state,closed) {
    state.closed=closed;state.retiring=false;
    if(closed) {
      state.el.setAttribute('data-hx-nano-prompt','closed');state.el.inert=true;state.el.setAttribute('aria-hidden','true');
      if(state.shell!==state.el){state.shell.setAttribute('data-hx-nano-prompt-shell','closed');state.shell.inert=true;state.shell.setAttribute('aria-hidden','true');}
    } else {
      restoreComposer(state);state.el.setAttribute('data-hx-nano-prompt','open');
    }
    refreshOcclusion();updateCoreControl();
  }
  function syncComposers() {
    for(const el of document.querySelectorAll(COMPOSER)) {
      if(composerStates.has(el)||el.closest('.hx-root'))continue;
      const shell=el.closest(PROMPT_SHELL)||el;
      if(shell!==el&&!assemblyShells.has(shell))assemblyShells.set(shell,{inert:shell.getAttribute('inert'),ariaHidden:shell.getAttribute('aria-hidden'),marker:shell.getAttribute('data-hx-nano-prompt-shell')});
      const state={el,shell,inert:el.getAttribute('inert'),ariaHidden:el.getAttribute('aria-hidden'),marker:el.getAttribute('data-hx-nano-prompt'),closed:false,retiring:false};
      composerStates.set(el,state);
      const closed=corePromptEnabled()&&!promptRequested&&!hasDraft(el);
      if(closed&&el.contains(document.activeElement))document.activeElement.blur();
      setComposerClosed(state,closed);
    }
    for(const [el,state] of composerStates)if(!el.isConnected){finishBuild(state.shell,'interrupt');restoreComposer(state);assemblyShells.delete(state.shell);composerStates.delete(el);}
    if(!corePromptEnabled())for(const state of composerStates.values())if(state.closed||state.retiring){finishBuild(state.shell,'interrupt');setComposerClosed(state,false);}
  }
  function focusComposer(el) {
    if(!el.isConnected)return;
    const editor=el.querySelector(EDITOR);editor?.focus({preventScroll:true});
  }
  function openPrompt() {
    promptRequested=true;syncComposers();
    for(const state of composerStates.values()) {
      if(state.retiring)finishBuild(state.shell,'interrupt');
      if(!state.closed){focusComposer(state.el);continue;}
      setComposerClosed(state,false);
      const rect=bounds(state.shell);if(!rect)continue;
      record('prompt:open',rect);signal('open');
      if(o.assembly===false||o.transitions===false) {burst(rect,'open');focusComposer(state.el);continue;}
      const job=prime(state.shell);
      if(job)job.done=reason=>{
        if(reason==='complete'&&(document.activeElement===coreControl||document.activeElement===document.body))focusComposer(state.el);
      };
      launchBuild(state.shell,rect,'open');
      if(!job)focusComposer(state.el);
    }
    updateCoreControl();
  }
  function togglePrompt() {
    if(!corePromptEnabled())return;
    const open=[...composerStates.values()].some(state=>!state.closed&&!state.retiring);
    if(!open){openPrompt();return;}
    promptRequested=false;
    for(const state of composerStates.values()) {
      finishBuild(state.shell,'interrupt');
      // Explicit hide is allowed even with a draft: only visibility/inert changes.
      // No editor contents, attachments, selection or native state are rewritten.
      if(state.el.contains(document.activeElement))coreControl?.focus({preventScroll:true});
      reclaimComposer(state,true);
    }
    updateCoreControl();
  }
  function reclaimComposer(state,explicit=false) {
    if(state.closed||state.retiring||!explicit&&hasDraft(state.el))return;
    finishBuild(state.shell,'interrupt');
    const rect=bounds(state.shell);if(!rect)return;
    record(explicit?'prompt:hide':'prompt:reclaim',rect);signal('close');
    const focused=state.el.contains(document.activeElement);
    if(focused)coreControl?.focus({preventScroll:true});
    if(o.assembly===false||o.transitions===false||motion!=='full') {burst(rect,'close');setComposerClosed(state,true);return;}
    const job=prime(state.shell);
    if(!job){setComposerClosed(state,true);return;}
    state.retiring=true;job.rect=rect;job.closing=true;job.owner=materialOwners.get(state.shell);
    job.fromRight=job.owner?.fromRight??rect.x+rect.w/2<reservoir.x;
    job.fromBottom=job.owner?.fromBottom??rect.y+rect.h/2<reservoir.y;
    job.frontAxis=job.owner?.frontAxis??(Math.abs(reservoir.x-center(rect).x)>=Math.abs(reservoir.y-center(rect).y)?'x':'y');
    job.done=reason=>setComposerClosed(state,reason==='complete'&&(explicit||!hasDraft(state.el)));
    reveal(job,1);queueTransfer(rect,'close',()=>emitBuild(job,rect,false),job);
  }
  function confirmedSend(intent) {
    if(!corePromptEnabled())return;
    promptRequested=false;
    let tries=0;
    const check=()=>{
      if(disposed||editRevision!==intent.revision)return;
      syncComposers();
      let pending=false;
      for(const state of composerStates.values()) {
        if(hasDraft(state.el)){pending=true;continue;}
        reclaimComposer(state);
      }
      if(pending&&++tries<5)defer(check,150);
    };
    defer(check,80);
  }
  function telemetrySnapshot() {
    const promptOpen=[...composerStates.values()].filter(state=>!state.closed).length;
    return { turns:telemetry.turns, codeBlocks:telemetry.codeBlocks, content:telemetry.chars, tokens:telemetry.tokens, tokenSource:telemetry.tokenSource, surfaces:telemetry.surfaces, activity:runningTools+streams.size, promptOpen, nodes:dust.length, shape:reservoir.shape, mode:reservoir.mode };
  }
  function sampleTelemetry() {
    if(now()-lastMetrics<300)return;lastMetrics=now();
    telemetry.turns=document.querySelectorAll(USER).length;
    telemetry.codeBlocks=[...document.querySelectorAll(CODE)].filter(el=>!el.parentElement?.closest(CODE)).length;
    telemetry.surfaces=portals.size;
    let chars=0,nodes=0;
    for(const el of document.querySelectorAll(`${USER},${MARKDOWN}`)) {
      if(el.parentElement?.closest(`${USER},${MARKDOWN}`))continue;
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()&&nodes++<6000)chars+=walker.currentNode.length;
      if(nodes>=6000)break;
    }
    telemetry.chars=chars;telemetry.tokens=Math.ceil(chars/4);telemetry.tokenSource='estimate';
    // Reuse only an explicitly exposed native usage number. Never invent exact
    // provider tokens from text. Compact native values remain labelled rounded.
    const exact=document.querySelector('[data-token-count]');
    if(exact&&/^\d+$/.test(exact.getAttribute('data-token-count')||'')) {
      telemetry.tokens=Number(exact.getAttribute('data-token-count'));telemetry.tokenSource='native';
    } else {
      const headers=document.querySelectorAll('.session-header-actions button[aria-label], [data-slot="session-header"] button[aria-label], [data-slot="header"] button[aria-label]');
      for(const button of headers) {
        if(!/usage|context|token|ngữ cảnh|sử dụng/i.test(button.getAttribute('aria-label')))continue;
        const match=button.textContent.trim().match(/^(\d+(?:[.,]\d+)?)\s*([km])?\b/i);
        if(!match)continue;
        telemetry.tokens=Math.round(Number(match[1].replace(',','.'))*(match[2]?.toLowerCase()==='m'?1e6:match[2]?1000:1));telemetry.tokenSource='native-rounded';break;
      }
    }
  }
  function glyphPoints(character,font='18px monospace',step=2) {
    const key=`${font}|${step}|${character}`;
    if(glyphCache.has(key))return glyphCache.get(key);
    atlas.clearRect(0,0,128,96);atlas.font=font;atlas.textBaseline='top';atlas.fillStyle='#fff';atlas.fillText(character,2,2);
    const pixels=atlas.getImageData(0,0,128,96).data,points=[];
    for(let y=0;y<64;y+=step)for(let x=0;x<120;x+=step)if(pixels[(Math.floor(y)*128+Math.floor(x))*4+3]>100)points.push({x:x-2,y:y-2});
    if(glyphCache.size>=160)glyphCache.delete(glyphCache.keys().next().value);
    glyphCache.set(key,points);return points;
  }
  function textPoints(text,size,spacing=1.8) {
    const points=[];let x=0;
    for(const ch of text){for(const p of glyphPoints(ch,`${size}px monospace`,spacing))points.push({x:x+p.x,y:p.y});x+=size*.62;}
    return {points,w:x};
  }
  function renderHud(force=false) {
    if(!hud||!telemetry.awake||(!force&&now()-telemetry.lastRender<45))return;
    telemetry.lastRender=now();
    const target=telemetry.target,settle=clamp((now()-telemetry.born)/320,0,1);
    telemetry.shown=Math.round(target*(1-(1-settle)**3));
    const value=Math.round(telemetry.shown).toLocaleString('en-US');
    const label=telemetry.tab==='tokens'?'TOKENS ~ / DEMO':telemetry.tab==='code'?'CODE ~ / DEMO':'CONTENT ~ / DEMO';
    const key=label+value;if(key===telemetry.signature)return;telemetry.signature=key;
    const labelPoints=textPoints(label,15,1),numberPoints=textPoints(value,46,2);
    const targets=[...labelPoints.points.map(p=>({x:p.x,y:p.y})),...numberPoints.points.map(p=>({x:p.x,y:p.y+28}))];
    const max=quality==='low'?800:quality==='medium'?2000:3200;
    const stride=Math.max(1,Math.ceil(targets.length/max));
    const old=telemetry.points;
    telemetry.points=targets.filter((_,i)=>i%stride===0).map((p,i)=>({x:old[i]?.x??p.x+Math.sin(i)*7,y:old[i]?.y??p.y+Math.cos(i)*5,tx:p.x,ty:p.y,id:i}));
    attribute(hudRefs.hit,'aria-label',`${label}: ${value}. Số liệu minh họa ngẫu nhiên, không phải usage thực. Bấm để đổi.`);
  }
  function setHudAwake(awake) {
    if(awake&&!telemetry.awake){telemetry.born=now();telemetry.retired=0;}
    if(!awake&&telemetry.awake)telemetry.retired=now();
    telemetry.awake=awake;
    if(!hud)return;
    const visible=awake&&!scene.active&&coreEnabled()&&o.hud!==false&&hud.dataset.clear==='true';
    attribute(hud,'data-awake',String(visible));if(hud.inert===visible)hud.inert=!visible;attribute(hud,'aria-hidden',String(!visible));
  }
  function telemetryIdle(t) {
    return coreEnabled()&&!scene.active&&!boot.active&&reservoir.mode==='idle'&&!runningTools&&!streams.size&&t-lastInteraction>4500&&!(document.activeElement instanceof Element&&document.activeElement.closest(`${EDITOR},input,textarea`));
  }
  function wakeHud(manual=false) {
    const t=now();if(o.hud===false||!hud||!telemetryIdle(t))return;
    const types=['content','tokens','code'];
    telemetry.tab=manual?types[(types.indexOf(telemetry.tab)+1)%types.length]:types[Math.floor(Math.random()*types.length)];
    telemetry.target=Math.round(telemetry.tab==='code'?random(8,192):telemetry.tab==='tokens'?random(1500,96000):random(12000,380000));
    telemetry.shown=0;telemetry.signature='';telemetry.born=t;telemetry.until=t+3200;telemetry.cycles++;
    setHudAwake(true);renderHud(true);wake();
  }
  function updateIdleTelemetry(t) {
    if(telemetry.awake&&(t>=telemetry.until||!telemetryIdle(t))) {
      setHudAwake(false);telemetry.nextAt=t+random(6500,11500);
    }
    if(!telemetry.awake&&t>=telemetry.nextAt&&telemetryIdle(t)&&o.hud!==false) {
      wakeHud();telemetry.nextAt=t+random(10000,16000);
    }
    if(!telemetry.awake&&t-telemetry.retired>750&&telemetry.points.length)telemetry.points.length=0;
  }
  function positionTechUi(radius) {
    if(!coreControl)return;
    const side=reservoir.x<width*.62?1:-1;
    const free=(p,w,h)=>p.x>=12&&p.y>=68&&p.x+w<=width-12&&p.y+h<=height-12&&!occluders.some(r=>p.x<r.x+r.w+8&&p.x+w>r.x-8&&p.y<r.y+r.h+8&&p.y+h>r.y-8);
    if(hud){
      // HUD never floats over a reading surface. If there is no free slot it
      // sleeps; its own geometry is excluded from core avoidance and DOM activity.
      const w=Math.min(266,width-24),h=102,gap=20;
      const slots=[
        {x:reservoir.x+radius+gap,y:reservoir.y+16},
        {x:reservoir.x-radius-gap-w,y:reservoir.y+16},
        {x:reservoir.x-w/2,y:reservoir.y+radius+gap},
        {x:reservoir.x-w/2,y:reservoir.y-radius-gap-h},
      ];
      const slot=slots.find(p=>free(p,w,h));
      attribute(hud,'data-clear',String(Boolean(slot)));
      if(slot){hud.style.left=`${slot.x}px`;hud.style.top=`${slot.y}px`;hud.style.width=`${w}px`;}
      telemetry.rect=slot?{x:slot.x,y:slot.y,w,h}:null;
      hud.style.transformOrigin=side===1?'top left':'top right';
      setHudAwake(telemetry.awake);
    }
  }
  function updateCoreControl() {
    if(!coreControl)return;
    if(coreControl.hidden!==!coreEnabled())coreControl.hidden=!coreEnabled();
    const radius=Math.max(16,reservoir.rx*reservoir.scale*.82*reservoir.introScale);
    coreControl.style.width=coreControl.style.height=`${radius*2}px`;
    coreControl.style.transform=`translate3d(${reservoir.x-radius}px,${reservoir.y-radius}px,0)`;
    // In transit or a crowded viewport, do not steal a click from text/code.
    coreControl.style.pointerEvents=!scene.active&&clearance(reservoir.x,reservoir.y,radius)>=0?'auto':'none';
    const expanded=[...composerStates.values()].some(state=>!state.closed);
    attribute(coreControl,'aria-expanded',corePromptEnabled()?String(expanded):null);
    const label=!corePromptEnabled()?'Tek · bấm tạo sóng nano':expanded?'Tek · prompt đang mở · double click để ẩn':'Tek · lõi coding nano · double click để mở prompt';
    if(coreControl.getAttribute('aria-label')!==label)coreControl.setAttribute('aria-label',label);
    positionTechUi(Math.max(radius,reservoir.rx*reservoir.scale*reservoir.introScale*1.2));
    renderHud();
  }
  function createTechUi() {
    // Invisible accessible hit area only. Every visible counter pixel is a grain.
    hud=document.createElement('div');hud.id='hx-nano-hud';hud.setAttribute('data-awake','false');hud.setAttribute('aria-label','Nano counters');
    const hit=document.createElement('button');hit.type='button';hit.setAttribute('aria-label','Thống kê content và token');hud.append(hit);hudRefs.hit=hit;
    document.body.append(hud);
    on(hit,'click',()=>wakeHud(true));
    on(hud,'keydown',event=>{if(event.key==='Escape'){coreControl?.focus({preventScroll:true});setHudAwake(false);}});
    setHudAwake(false);
  }
  function createCoreControl() {
    coreControl=document.createElement('button');coreControl.id='hx-nano-core-control';coreControl.type='button';
    coreControl.setAttribute('data-hx-nano-owned','true');coreControl.setAttribute('data-hx-tek','true');document.body.append(coreControl);
    on(coreControl,'click',event=>corePulse(event));
    on(coreControl,'dblclick',event=>{event.preventDefault();if(scene.active)return;telemetry.doubleClicks++;togglePrompt();});
    on(coreControl,'mouseenter',()=>{pointer.overCore=true;});
    on(coreControl,'mouseleave',()=>{pointer.overCore=false;});
    on(coreControl,'keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.repeat){event.preventDefault();if(corePromptEnabled())togglePrompt();else corePulse();}});
    updateCoreControl();
  }
  function clearGlyphs() {glyphJobs.length=0;textHighlight?.clear();for(const blend of glyphBlends)blend.highlight?.clear();}
  function unhighlight(range) {textHighlight?.delete(range);for(const blend of glyphBlends)blend.highlight?.delete(range);}
  function synthesizeText(el,baseline=false) {
    if(!(el instanceof Element)||el.closest(`${COMPOSER},[contenteditable],.hx-root,[data-sensitive]`))return;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node,visits=0;
    const limit=quality==='low'?18:quality==='medium'?48:quality==='high'?90:140;
    while((node=walker.nextNode())&&visits++<900) {
      const previous=textLengths.get(node)??0; textLengths.set(node,node.length);
      if(baseline||o.glyphs===false||o.stream===false||motion!=='full'||document.hidden||node.length<=previous||glyphJobs.length>=limit)continue;
      const parent=node.parentElement;if(!parent||parent.closest('button,script,style,[aria-hidden="true"],[data-sensitive]'))continue;
      const selection=getSelection();if(selection&&!selection.isCollapsed&&el.contains(selection.anchorNode))continue;
      const style=getComputedStyle(parent),size=parseFloat(style.fontSize)||14;
      const font=`${style.fontWeight} ${size}px ${style.fontFamily}`;
      let start=Math.max(previous,node.length-limit);
      for(const ch of Array.from(node.data.slice(start))) {
        if(glyphJobs.length>=limit)break;
        const end=start+ch.length;
        if(/\S/u.test(ch)) {
          const range=document.createRange();range.setStart(node,start);range.setEnd(node,end);const r=range.getBoundingClientRect();
          if(r.width>0&&r.height>0&&r.x>=0&&r.right<=width&&r.y>=0&&r.bottom<=height) {
            const points=glyphPoints(ch,font,quality==='low'?3:2);
            if(points.length){glyphJobs.push({range,node,points,x:r.x,y:r.y+(r.height-size)*.5,born:now(),life:520,color:style.color,stage:0});textHighlight?.add(range);glyphsFormed++;}
          }
        }
        start=end;
      }
    }
    if(glyphJobs.length)wake();
  }
  function drawGlyphs(t) {
    for(let i=glyphJobs.length-1;i>=0;i--) {
      const job=glyphJobs[i],age=(t-job.born)/job.life;
      if(age>=1||!job.node.isConnected){unhighlight(job.range);glyphJobs.splice(i,1);continue;}
      const stage=Math.min(4,Math.floor(clamp((age-.48)/.48,0,1)*5));
      if(stage!==job.stage){unhighlight(job.range);(stage?glyphBlends[stage-1].highlight:textHighlight)?.add(job.range);job.stage=stage;}
      const u=smooth(clamp(age/.8,0,1));ctx.fillStyle=job.color;
      for(let k=0;k<job.points.length;k++) {
        const p=job.points[k],spread=(1-u)*3;
        ctx.globalAlpha=smooth(clamp(age*7,0,1))*(1-smooth(clamp((age-.48)/.52,0,1)));
        ctx.fillRect(job.x+p.x+Math.sin(k*2.4)*spread,job.y+p.y-Math.cos(k*1.7)*spread,1.2,1.2);
      }
    }
    ctx.globalAlpha=1;
  }
  function ripple(x,y,kind='background') {
    if(motion!=='full'||o.ambient===false||document.hidden)return;
    if(ripples.length>=Math.min(6,profile.sheets))ripples.shift();
    const system=kind!=='background';
    const reach=Math.max(Math.hypot(x,y),Math.hypot(width-x,y),Math.hypot(x,height-y),Math.hypot(width-x,height-y));
    const radius=system?(quality==='low'&&kind!=='init'?Math.min(420,reach*.6):reach+80):Math.min(580,reach*.6);
    ripples.push({x,y,kind,power:system?profile.wave:profile.wave*.45,born:now(),life:system?2200:1250,radius});
    record(system?`tek:${kind}`:'background:ripple',{x,y,w:0,h:0});wake();
  }
  function corePulse(event) {
    if(!coreEnabled()||document.hidden||scene.active&&scene.kind==='overload')return;
    finishIntro();
    const t=now();telemetry.clicks++;telemetry.lastPulse=t;lastInteraction=t;setHudAwake(false);
    reservoir.energy=Math.min(1.5,reservoir.energy+.65);
    if(pulses.length>=profile.rings+2)pulses.shift();
    pulses.push({born:t,life:950,power:profile.wave});
    const radius=reservoir.rx*reservoir.scale||1;
    let x=event?.detail?clamp((event.clientX-reservoir.x)/radius,-.98,.98):0;
    let y=event?.detail?clamp((event.clientY-reservoir.y)/radius,-.98,.98):0;
    const length=Math.hypot(x,y);if(length>.98){x*=.98/length;y*=.98/length;}
    if(surfaceWaves.length>=profile.rings+2)surfaceWaves.shift();
    surfaceWaves.push({x,y,z:Math.sqrt(Math.max(.01,1-x*x-y*y)),born:t,life:1550,power:profile.wave});
    record('tek:pulse',{x:reservoir.x+x*radius,y:reservoir.y+y*radius,w:0,h:0});
    if(o.overload!==false) {
      overload.heat=clamp(overload.heat+1/overload.threshold,0,1);overload.lastClick=t;
      if(overload.heat>=.999){overload.detonations++;beginScene('overload',profile.cinematic);}
    }
    wake();
  }
  function sceneGeometry() {
    const rectangles=[];
    const add=r=>{if(r&&r.w>2&&r.h>1&&rectangles.length<1000)rectangles.push(r);};
    // Geometry only. Never screenshot/clone chat, code, credentials or a draft.
    const elements=document.querySelectorAll('header,aside,main,button,a,[data-slot="header"],[data-slot="titlebar-v2"],[data-component="composer"],[data-component="markdown-code"],[data-slot="dialog-container"],.hx-panel');
    for(let i=0;i<Math.min(elements.length,600);i++){const el=elements[i];if(!el.closest(OWNED))add(bounds(el));}
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let text,visited=0;
    while((text=walker.nextNode())&&visited++<2400&&rectangles.length<1000) {
      const parent=text.parentElement;
      if(!text.length||!parent||parent.closest(`${OWNED},script,style,input,textarea,[contenteditable],[data-sensitive]`)||!bounds(parent))continue;
      const range=document.createRange();range.selectNodeContents(text);
      for(const r of range.getClientRects())if(r.right>0&&r.bottom>0&&r.x<width&&r.y<height)add({x:Math.max(0,r.x),y:Math.max(0,r.y),w:Math.min(r.right,width)-Math.max(0,r.x),h:Math.min(r.bottom,height)-Math.max(0,r.y)});
    }
    if(!rectangles.length)rectangles.push({x:0,y:0,w:width,h:height});
    return rectangles;
  }
  function beginScene(kind,duration) {
    if(scene.active||!coreEnabled()||document.hidden)return;
    finishAll('cinematic');clearGlyphs();setHudAwake(false);
    const rectangles=sceneGeometry();scene.panels=kind==='intro'?rectangles.filter(r=>r.w>70&&r.h>25).slice(0,profile.sheets*3):[];
    scene.kind=kind;scene.duration=duration;scene.started=now();scene.progress=0;scene.reveal=0;
    scene.fragments.length=scene.surfaceJobs.length=0;scene.hitCount=0;
    if(kind==='intro')for(let i=0;i<profile.debris;i++) {
      const r=rectangles[i%rectangles.length],u=(i*.61803398875)%1,v=(i*.754877666)%1;
      const x=r.x+u*r.w,y=r.y+v*r.h,a=Math.atan2(y-reservoir.y,x-reservoir.x)+Math.sin(i)*.55;
      const distance=Math.hypot(width,height)*(.12+((i*.56984)%1)*.4);
      const reflect=(value,edge)=>edge-Math.abs(((value%(2*edge))+2*edge)%(2*edge)-edge);
      scene.fragments.push({x,y,dx:reflect(x+Math.cos(a)*distance,width),dy:reflect(y+Math.sin(a)*distance,height),phase:i*2.39996,size:1.2+(i%7)*.42,color:i%7===0?2:i%3===0?3:0,delay:(i%47)/47*.16,px:x,py:y});
    }
    scene.radiusProperty=[root.style.getPropertyValue('--hx-nano-reveal'),root.style.getPropertyPriority('--hx-nano-reveal')];
    // Only temporary markers/custom properties. Native DOM, listeners, scroll,
    // focus, selection, inline visibility and inert state are never reconstructed.
    const surfaces=kind==='intro'?[...document.body.children]:[...document.querySelectorAll(SCENE_TARGETS)].filter(el=>sceneTarget(el)).slice(0,1000);
    for(const el of surfaces)markSceneSurface(el);
    clearMaterial();sheets.length=transfers.length=bridges.length=recycling.length=surfaceWaves.length=pulses.length=localEffects.length=0;reservoir.outstanding=0;
    scene.active=true;root.setAttribute('data-hx-nano-scene',kind==='intro'?'hidden':'wave');root.style.setProperty('--hx-nano-reveal','0px');
    if(kind==='overload'){overload.phase='compression';record('tek:overload',null);}
    scene.timeout=defer(()=>finishScene(),duration+900);updateCoreControl();wake();
  }
  function sceneTarget(el) {
    if(!(el instanceof Element)||el.matches(`${OWNED},script,style,link`))return false;
    if(scene.kind==='intro')return el.parentElement===document.body;
    if(!el.matches(SCENE_TARGETS)||el.matches('#hx-nano-core-control,#hx-nano-hud button'))return false;
    // Do not let a page-wide wrapper erase all of its children at the first hit.
    if(el.matches('main,aside,header')&&el.querySelector(SCENE_TARGETS))return false;
    if(el.matches(MARKDOWN)&&el.querySelector(CODE))return false;
    return true;
  }
  function markSceneSurface(el) {
    if(!sceneTarget(el)||scene.surfaces.has(el))return;
    if(scene.kind==='overload'&&scene.surfaceJobs.length>=1000)return;
    const r=bounds(el);if(!r)return;
    scene.surfaces.set(el,{marker:el.getAttribute('data-hx-nano-scene-surface'),hitMarker:el.getAttribute('data-hx-nano-scene-hit'),unstyled:!el.hasAttribute('style'),props:['--hx-nano-scene-x','--hx-nano-scene-y','--hx-nano-scene-fracture'].map(name=>[name,el.style.getPropertyValue(name),el.style.getPropertyPriority(name)])});
    el.style.setProperty('--hx-nano-scene-x',`${reservoir.x-r.x}px`);el.style.setProperty('--hx-nano-scene-y',`${reservoir.y-r.y}px`);
    if(scene.kind==='overload')el.style.setProperty('--hx-nano-scene-fracture','inset(0)');
    attribute(el,'data-hx-nano-scene-surface','true');
    if(scene.kind==='overload') {
      const c=center(r),dx=c.x-reservoir.x,dy=c.y-reservoir.y,length=Math.hypot(dx,dy)||1;
      const reach=Math.max(Math.hypot(reservoir.x,reservoir.y),Math.hypot(width-reservoir.x,reservoir.y),Math.hypot(reservoir.x,height-reservoir.y),Math.hypot(width-reservoir.x,height-reservoir.y));
      const nearX=clamp(reservoir.x,r.x,r.x+r.w),nearY=clamp(reservoir.y,r.y,r.y+r.h),distance=Math.hypot(nearX-reservoir.x,nearY-reservoir.y);
      const direction={x:dx/length,y:dy/length},frontAxis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
      scene.surfaceJobs.push({el,rect:{...r},direction,frontAxis,fromRight:dx<0,fromBottom:dy<0,hitAt:.055+clamp(distance/reach,0,1)*.39,duration:clamp(.075+Math.max(r.w/width,r.h/height)*.095,.075,.18),hit:false,damage:0,fragments:false});
    }
  }
  function finishScene() {
    if(!scene.active)return;
    const kind=scene.kind;
    clearTimeout(scene.timeout);buildTimers.delete(scene.timeout);scene.timeout=0;
    root.removeAttribute('data-hx-nano-scene');
    const saved=scene.radiusProperty;
    if(saved?.[0])root.style.setProperty('--hx-nano-reveal',saved[0],saved[1]);else root.style.removeProperty('--hx-nano-reveal');
    for(const [el,state]of scene.surfaces) {
      attribute(el,'data-hx-nano-scene-surface',state.marker);
      attribute(el,'data-hx-nano-scene-hit',state.hitMarker);
      for(const [name,value,priority]of state.props){if(value)el.style.setProperty(name,value,priority);else el.style.removeProperty(name);}
      if(state.unstyled&&!el.style.length)el.removeAttribute('style');
    }
    scene.surfaces.clear();scene.surfaceJobs.length=0;scene.fragments.length=scene.panels.length=0;scene.hitCount=0;scene.active=false;scene.kind=null;scene.progress=1;scene.reveal=1;
    overload.phase='idle';overload.heat=0;surfaceWaves.length=pulses.length=0;
    if(kind==='intro'){boot.active=false;boot.progress=1;reservoir.introScale=1;root.removeAttribute('data-hx-nano-boot');}
    lastInteraction=now();telemetry.nextAt=now()+8000;layoutDirty=true;
    if(!disposed){collect(document.body);scheduleFlush();refreshOcclusion();record('tek:rebuilt',null);wake();}
  }
  function updateScene(t) {
    if(!scene.active)return;
    const p=scene.progress=clamp((t-scene.started)/scene.duration,0,1);
    if(scene.kind==='overload') {
      for(const job of scene.surfaceJobs) {
        if(!job.el.isConnected)continue;
        if(p>=job.hitAt&&!job.hit){job.hit=true;scene.hitCount++;attribute(job.el,'data-hx-nano-scene-hit','true');}
        if(!job.hit)continue;
        const damage=job.damage=clamp((p-job.hitAt)/job.duration,0,1),inset=`${(damage*100).toFixed(2)}%`;
        const positive=job.frontAxis==='y'?job.fromBottom:job.fromRight;
        const clip=job.frontAxis==='y'?(positive?`inset(0 0 ${inset} 0)`:`inset(${inset} 0 0 0)`):(positive?`inset(0 0 0 ${inset})`:`inset(0 ${inset} 0 0)`);
        if(job.lastClip!==clip){job.el.style.setProperty('--hx-nano-scene-fracture',clip);job.lastClip=clip;}
        if(!job.fragments)emitSceneFragments(job);
      }
      scene.reveal=smooth(clamp((p-.67)/.27,0,1));
      overload.phase=p<.075?'compression':p<.58?'shockwave':p<.68?'fracture':'rebuild';
      attribute(root,'data-hx-nano-scene',p>=.67?'rebuild':'wave');
    } else {
      scene.reveal=smooth(clamp((p-.57)/.36,0,1));
      attribute(root,'data-hx-nano-scene',scene.reveal>0?'rebuild':'hidden');
    }
    root.style.setProperty('--hx-nano-reveal',`${scene.reveal*(Math.hypot(width,height)+100)}px`);
    if(p>=1)finishScene();
  }
  function emitSceneFragments(job) {
    job.fragments=true;
    if(scene.fragments.length>=profile.debris)return;
    const available=profile.debris-scene.fragments.length,count=Math.min(available,Math.max(5,Math.floor(flow*1.5)));
    const points=materialAnchors(job.el,job.rect,count,job.direction),reflect=(value,edge)=>edge-Math.abs(((value%(2*edge))+2*edge)%(2*edge)-edge);
    points.forEach((point,i)=>{
      const u=(i+.5)/Math.max(1,points.length),angle=Math.atan2(point.y-reservoir.y,point.x-reservoir.x)+random(-.36,.36),distance=random(32,Math.min(260,Math.hypot(width,height)*.24));
      scene.fragments.push({x:point.x,y:point.y,dx:reflect(point.x+Math.cos(angle)*distance,width),dy:reflect(point.y+Math.sin(angle)*distance,height),phase:angle,angle:random(-.6,.6),size:random(1.5,4.8),color:i%7===0?2:i%3===0?3:0,delay:job.hitAt+u*job.duration*.78,life:random(.11,.2),surface:job.el});
    });
  }
  function sceneCorePoint(v) {
    if(!scene.active)return;
    const p=scene.progress,dx=v.x-reservoir.x,dy=v.y-reservoir.y;
    if(scene.kind==='intro'&&p<.3) {
      const u=smooth(clamp(p/.3,0,1)),a=v.i*2.39996+(1-u)*3,r=(1-u)*Math.hypot(width,height)*.48;
      v.x+=Math.cos(a)*r;v.y+=Math.sin(a)*r*.64;
    } else if(scene.kind==='overload') {
      const out=smooth(clamp((p-.085)/.24,0,1)),back=smooth(clamp((p-.56)/.37,0,1));
      const compress=1-smooth(clamp(p/.085,0,1))*.93;
      const scatter=out*(1-back)*(.12+.88*((v.i*.754877666)%1)),a=v.i*2.39996;
      v.x=reservoir.x+dx*(p<.085?compress:mix(.07,1,back))+Math.cos(a)*width*.48*scatter;
      v.y=reservoir.y+dy*(p<.085?compress:mix(.07,1,back))+Math.sin(a)*height*.48*scatter;
    }
  }
  function drawCinematic(t) {
    if(!scene.active)return;
    const p=scene.progress,isIntro=scene.kind==='intro',cx=reservoir.x,cy=reservoir.y;
    ctx.save();
    // A sustained, low-luminance energy bloom, not repeated full-screen flashes.
    const energy=isIntro?Math.sin(clamp((p-.2)*2,0,1)*Math.PI):Math.sin(clamp((p-.055)*2.4,0,1)*Math.PI);
    if(profile.bloom&&energy>0) {
      const radius=Math.hypot(width,height)*(.12+energy*.45),g=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
      const tint=isIntro?colors[0]:'#ff5c66';g.addColorStop(0,tint+'30');g.addColorStop(.3,tint+'12');g.addColorStop(1,tint+'00');
      ctx.globalAlpha=energy*.65;ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    }
    if(isIntro)for(let c=0;c<4;c++) {
      ctx.fillStyle=colors[c];ctx.globalAlpha=.78;ctx.beginPath();
      for(const f of scene.fragments) {
        if(f.color!==c)continue;
        let x,y;
        if(p<.36) {
          const u=smooth(clamp((p-f.delay*.5)/.32,0,1)),a=f.phase+(1-u)*3.2,r=(1-u)*Math.hypot(width,height)*.62;
          x=cx+Math.cos(a)*r;y=cy+Math.sin(a)*r*.64;
        } else {
          const u=smooth(clamp((p-.36-f.delay)/.34,0,1)),s=Math.sin(u*Math.PI)*60;
          x=mix(cx,f.x,u)+Math.cos(f.phase)*s;y=mix(cy,f.y,u)+Math.sin(f.phase)*s;
        }
        const size=f.size*(1-scene.reveal*.65);ctx.rect(x,y,size,size);
      }
      ctx.fill();
    } else {
      ctx.globalCompositeOperation='lighter';
      for(const f of scene.fragments) {
        const age=clamp((p-f.delay)/f.life,0,1);if(age<=0)continue;
        const u=smooth(age),swirl=Math.sin(age*Math.PI)*12,x=mix(f.x,f.dx,u)-Math.sin(f.phase)*swirl,y=mix(f.y,f.dy,u)+Math.cos(f.phase)*swirl;
        ctx.save();ctx.translate(x,y);ctx.rotate(f.angle+age*2.6);ctx.globalAlpha=(1-age)**1.5;ctx.fillStyle=f.color===2?'#ffd2a8':f.color===3?'#ff6e78':'#ff9886';
        ctx.fillRect(-f.size*.55,-f.size*.2,f.size*1.8,f.size*.4);ctx.restore();
      }
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
      if(p>.055&&p<.47) {
        const age=clamp((p-.055)/.39,0,1),reach=Math.max(Math.hypot(cx,cy),Math.hypot(width-cx,cy),Math.hypot(cx,height-cy),Math.hypot(width-cx,height-cy));
        const radius=reservoir.rx*.22+age*reach;
        ctx.strokeStyle='#ff796f';ctx.lineWidth=1.4+energy*1.8;ctx.setLineDash([10,7]);
        for(let ring=0;ring<2;ring++) {ctx.globalAlpha=(1-age)*(.62-ring*.18);ctx.beginPath();ctx.arc(cx,cy,Math.max(1,radius-ring*22),0,TAU);ctx.stroke();}
        ctx.setLineDash([]);ctx.globalAlpha=1;
      }
    }
    if(isIntro&&p>.4&&p<.96) {
      // Brief material scaffolds show what the core is assembling, with no
      // copied labels/text. Native content is revealed behind the arrival front.
      const stage=(p-(isIntro?.4:.59))/(isIntro?.48:.34);
      ctx.strokeStyle=colors[0];ctx.lineWidth=.8;ctx.globalAlpha=Math.sin(clamp(stage,0,1)*Math.PI)*.36;
      for(let i=0;i<scene.panels.length;i++) {
        const r=scene.panels[i],u=clamp(stage*1.4-(i%7)*.045,0,1),perimeter=2*(r.w+r.h),length=perimeter*u;
        ctx.beginPath();ctx.moveTo(r.x,r.y);
        if(length<=r.w)ctx.lineTo(r.x+length,r.y);
        else {ctx.lineTo(r.x+r.w,r.y);let remaining=length-r.w;ctx.lineTo(r.x+r.w,r.y+Math.min(r.h,remaining));remaining-=r.h;if(remaining>0){ctx.lineTo(r.x+r.w-Math.min(r.w,remaining),r.y+r.h);remaining-=r.w;if(remaining>0)ctx.lineTo(r.x,r.y+r.h-Math.min(r.h,remaining));}}
        ctx.stroke();
      }
    }
    if(isIntro&&profile.links&&p>.085&&p<.7) {
      const age=clamp((p-.085)/.5,0,1),radius=age*Math.hypot(width,height);
      ctx.strokeStyle=isIntro?colors[0]:'#ff8d83';ctx.lineWidth=1;ctx.globalAlpha=Math.sin(age*Math.PI)*.25;ctx.beginPath();
      for(let ring=0;ring<profile.rings;ring++)ctx.ellipse(cx,cy,Math.max(1,radius-ring*20),Math.max(1,(radius-ring*20)*(.68+ring*.07)),ring*.17,0,TAU);
      ctx.stroke();
      if(quality==='hell') {
        ctx.globalAlpha=energy*.28;ctx.fillStyle=isIntro?colors[0]:'#ff8d83';
        for(let i=0;i<18;i++){const a=i*2.39996+t*.00015,r=radius*.6;ctx.fillRect(cx+Math.cos(a)*r-40,cy+Math.sin(a)*r*.7,80+(i%4)*26,1);}
        ctx.globalAlpha=energy*.16;ctx.drawImage(glow,cx-width*.7,cy-16,width*1.4,32);
      }
    }
    ctx.restore();
  }
  function startIntro() {
    if(o.intro===false||!coreEnabled()||document.hidden)return;
    boot.active=true;boot.started=now();boot.progress=0;boot.emitted=false;reservoir.introScale=.085;
    root.setAttribute('data-hx-nano-boot','active');beginScene('intro',boot.duration);
    updateCoreControl();wake();
  }
  function finishIntro() {
    if(scene.active&&scene.kind==='intro')finishScene();
    boot.active=false;boot.progress=1;reservoir.introScale=1;root.removeAttribute('data-hx-nano-boot');
  }
  function updateBoot(t) {
    if(!boot.active)return;
    boot.progress=clamp((t-boot.started)/boot.duration,0,1);
    reservoir.introScale=mix(.055,1,smooth(clamp((boot.progress-.08)/.34,0,1)));
    if(!boot.emitted&&boot.progress>.34){boot.emitted=true;ripple(reservoir.x,reservoir.y,'init');}
    if(boot.progress>=1)finishIntro();
  }
  function applyBranding() {
    if(now()-lastBrand<400)return;lastBrand=now();
    for(const [el,cloud] of brandClouds)if(!el.isConnected||!coreEnabled()){attribute(el,'data-hx-nano-cloud',cloud.marker);brandClouds.delete(el);}
    if(!coreEnabled())return;
    for(const el of document.querySelectorAll('[data-component="new-session-wordmark"] [data-slot="wordmark-box"], .hx-brand')) {
      if(brandClouds.has(el)||brandClouds.size>=6)continue;
      const rect=el.getBoundingClientRect();if(!rect.width||!rect.height)continue;
      const raster=document.createElement('canvas');raster.width=Math.min(720,Math.ceil(rect.width));raster.height=Math.min(140,Math.ceil(rect.height));
      const c=raster.getContext('2d',{willReadFrequently:true});
      try {
        if(el.classList.contains('hx-brand')) {
          const image=el.querySelector('img');if(image&&!image.complete)continue;
          if(image?.src.startsWith('data:image/')){const ir=image.getBoundingClientRect();c.drawImage(image,ir.x-rect.x,ir.y-rect.y,ir.width,ir.height);}
          const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let text;
          while((text=walker.nextNode())){const range=document.createRange();range.selectNode(text);const tr=range.getBoundingClientRect(),style=getComputedStyle(text.parentElement);c.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;c.fillStyle='#fff';c.textBaseline='top';c.fillText(text.data,tr.x-rect.x,tr.y-rect.y);}
        }
        else {
          // The bundled wordmark is rebuilt as readable lowercase lettering,
          // rather than rasterizing an abstract native path into stray grains.
          const size=Math.max(16,Math.min(30,raster.height*.74));
          c.font=`650 ${size}px Inter, ui-sans-serif, system-ui, sans-serif`;
          c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';
          if('letterSpacing'in c)c.letterSpacing='1.1px';
          c.fillText('opencode',raster.width/2,raster.height/2);
        }
        const image=c.getImageData(0,0,raster.width,raster.height).data,points=[];
        // A tighter, centered sampling grid keeps the wordmark's counters and
        // letter strokes legible after its native vector is hidden.
        const step=Math.max(1.25,Math.sqrt(raster.width*raster.height/brandPointLimit));
        for(let y=step*.5;y<raster.height;y+=step)for(let x=step*.5;x<raster.width;x+=step)if(image[(Math.floor(y)*raster.width+Math.floor(x))*4+3]>70)points.push({x:x/raster.width,y:y/raster.height,id:points.length});
        if(!points.length)continue;
        brandClouds.set(el,{points,spacing:step,marker:el.getAttribute('data-hx-nano-cloud'),born:now()});attribute(el,'data-hx-nano-cloud','true');
      } catch { /* Tainted/unready assets stay native; no network/resource cloning. */ }
      raster.width=raster.height=0;
    }
  }
  function drawBrands(t) {
    for(const [el,cloud] of brandClouds) {
      const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>height)continue;
      const alpha=smooth(clamp((t-cloud.born)/1800,0,1));
      for(const p of cloud.points){ctx.fillStyle=colors[p.id%9===0?2:0];ctx.globalAlpha=alpha*(.82+.16*Math.sin(p.id+t*.001)**2);ctx.fillRect(r.x+p.x*r.width,r.y+p.y*r.height,Math.max(1.4,cloud.spacing*.86),Math.max(1.4,cloud.spacing*.86));}
    }
    ctx.globalAlpha=1;
  }
  function drawMaterialFlights() {
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const p of particles)if(p.phase==='bound'&&p.owner) {
      const size=Math.max(1.2,p.size*.9),pulse=.48+.22*Math.sin(now()*.004+p.id);
      ctx.globalAlpha=pulse;ctx.fillStyle=colors[p.color];ctx.fillRect(p.x-size*.5,p.y-size*.5,size,size);
    }
    ctx.strokeStyle=colors[0];ctx.lineWidth=1.1;ctx.globalAlpha=.3;ctx.beginPath();
    let trail=false;
    for(const p of particles) {
      if((p.phase!=='outbound'&&p.phase!=='return')||(p.kind!=='build'&&p.phase!=='return'))continue;
      const dx=p.tx-p.sx,dy=p.ty-p.sy,length=Math.hypot(dx,dy)||1,tail=Math.min(12,Math.max(5,length*.04));
      ctx.moveTo(p.x-dx/length*tail,p.y-dy/length*tail);ctx.lineTo(p.x,p.y);trail=true;
    }
    if(trail)ctx.stroke();
    for(const p of particles) {
      if((p.phase!=='outbound'&&p.phase!=='return')||(p.kind!=='build'&&p.phase!=='return'))continue;
      ctx.globalAlpha=.32;ctx.drawImage(glow,p.x-8,p.y-8,16,16);
      ctx.globalAlpha=.96;ctx.fillStyle=p.phase==='return'?colors[2]:colors[0];
      const size=Math.max(2,p.size*1.4);ctx.fillRect(p.x-size*.5,p.y-size*.5,size,size);
    }
    ctx.restore();
  }
  function prime(el, ghost=false) {
    if(scene.active||motion!=='full'||o.assembly===false||o.transitions===false||builds.has(el)||document.hidden)return null;
    if(builds.size>=profile.sheets) {
      const prompt=el instanceof Element&&(el.matches(COMPOSER)||el.matches(PROMPT_SHELL));
      const reclaim=ghost&&materialOwners.has(el);
      if(!prompt&&!reclaim)return null;
      const replace=[...builds.keys()].find(active=>!(active instanceof Element&&(active.matches(COMPOSER)||active.matches(PROMPT_SHELL))));
      if(replace)finishBuild(replace,prompt?'prompt-priority':'reclaim-priority');
      else if(!reclaim)return null;
    }
    if(!ghost&&el.closest('[contenteditable]'))return null;
    for(const active of builds.keys())if(!ghost&&active.contains(el))return null;
    const rect=ghost?null:bounds(el);if(!ghost&&!rect)return null;
    const props=['clip-path','opacity','will-change'];
    restorations.set(el,props.map(name=>[name,el.style.getPropertyValue(name),el.style.getPropertyPriority(name)]));
    el.style.setProperty('clip-path','inset(0 100% 0 0)','important');
    el.style.setProperty('opacity','0','important');
    el.style.setProperty('will-change','clip-path, opacity');
    const job={el,rect,born:now(),launched:false,delivered:0,total:0,progress:0,ghost,last:-1,timeout:0};
    job.timeout=defer(()=>finishBuild(el),5200);
    builds.set(el,job);return job;
  }
  function reveal(job, progress) {
    if(!job||!builds.has(job.el))return;
    const amount=clamp(progress,0,1),q=Math.round(amount*1000);
    if(q===job.last)return;job.last=q;job.progress=amount;
    const inset=(100-amount*100).toFixed(3);
    const positive=job.frontAxis==='y'?job.fromBottom:job.fromRight;
    const fromPositive=job.closing?!positive:positive;
    const clip=job.frontAxis==='y'
      ?(fromPositive?`inset(${inset}% 0 0 0 round 7px)`:`inset(0 0 ${inset}% 0 round 7px)`)
      :(fromPositive?`inset(0 0 0 ${inset}% round 7px)`:`inset(0 ${inset}% 0 0 round 7px)`);
    job.el.style.setProperty('clip-path',clip,'important');
    job.el.style.setProperty('opacity',String(smooth(clamp(amount*1.5,0,1))),'important');
  }
  function launchBuild(el, rect, type, ghost=false) {
    const job=builds.get(el)||prime(el,ghost);
    if(!job){if(!ghost){flash(el);burst(rect,type);}else el.remove();return;}
    job.rect=rect;job.closing=ghost;job.owner=materialOwners.get(el)||(!ghost?materialOwner(el,rect):null);
    job.fromRight=job.owner?.fromRight??rect.x+rect.w/2<reservoir.x;
    job.fromBottom=job.owner?.fromBottom??rect.y+rect.h/2<reservoir.y;
    job.frontAxis=job.owner?.frontAxis??(Math.abs(reservoir.x-center(rect).x)>=Math.abs(reservoir.y-center(rect).y)?'x':'y');
    if(ghost)reveal(job,1);
    queueTransfer(rect,ghost?'close':type,()=>emitBuild(job,rect,ghost),job);
  }
  function emitBuild(job,rect,ghost) {
    if(!builds.has(job.el))return;
    job.born=now();job.launched=true;job.duration=ASSEMBLY_MS;job.arrival=0;job.total=0;
    const owner=job.owner;
    if(owner){owner.rect={...rect};owner.closing=!!job.closing;}
    if(job.closing) {
      // Recall the exact leased grains, starting at the Tek-facing side and
      // advancing over their original attachment coordinates.
      for(const p of owner?.grains||[]) {
        p.job=job;
        p.returnAt=job.born+p.attachU*ASSEMBLY_MS;
        job.total++;
      }
      reveal(job,1);
    } else {
      const n=Math.min(transitLimit,Math.max(flow,Math.ceil(rect.w*rect.h/16000)));
      const anchors=materialAnchors(job.el,rect,n,owner.direction);
      owner.anchors=anchors.map(point=>({u:(point.x-rect.x)/rect.w,v:(point.y-rect.y)/rect.h}));
      const lead=flightDuration(materialPoint(center(rect)),center(rect));
      job.arrival=lead;
      for(let i=0;i<n;i++) {
        const u=(i+.5)/n,target=anchors[i]||{x:rect.x+rect.w*.5,y:rect.y+rect.h*.5};
        if(addParticle(target,'build',0,0,0,job)) {
          const p=particles[particles.length-1];p.owner=owner;p.attachU=u;p.attachX=(target.x-rect.x)/rect.w;p.attachY=(target.y-rect.y)/rect.h;owner.grains.add(p);
          // Every grain lands on the slow build frontier instead of overshooting
          // it and flying home while the new entity is still on screen.
          const arrival=job.born+lead+u*ASSEMBLY_MS;
          p.life=Math.min(p.life,lead+u*ASSEMBLY_MS);p.born=arrival-p.life;
          job.total++;
        }
      }
    }
    clearTimeout(job.timeout);buildTimers.delete(job.timeout);
    job.timeout=defer(()=>finishBuild(job.el),job.arrival+ASSEMBLY_MS+900);
    reservoir.energy=Math.min(1.5,reservoir.energy+.06);
    if(ghost){job.el.style.setProperty('opacity','1','important');reveal(job,1);}
    wake();
  }
  function snapshot(el,rect) {
    // This is a visual scaffold, NOT an offscreen copy of live interactive DOM.
    // Never clone inputs, chat/code, media, handlers, IDs, URLs or focusable nodes.
    const shell=document.createElement('div');
    shell.style.cssText=`position:absolute;left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;overflow:hidden;pointer-events:none;background:${color(cfg.colors?.bg,'#090f12')};border:1px solid ${colors[0]}30;border-radius:7px;`;
    shell.inert=true;shell.setAttribute('aria-hidden','true');
    // Restore the older flat geometry scaffold, NOT its semantic contents. Native
    // unmount remains immediate; this inert outline can wipe away in reverse.
    let budget=60;
    for(const node of el.querySelectorAll('button,[role="menuitem"],[role="tab"],[data-slot]')) {
      if(!budget--)break;
      if(node.closest('input,textarea,[contenteditable],[data-sensitive]'))continue;
      const r=node.getBoundingClientRect();if(!r.width||!r.height)continue;
      const box=document.createElement('div');
      box.style.cssText=`position:absolute;left:${r.x-rect.x}px;top:${r.y-rect.y}px;width:${r.width}px;height:${r.height}px;border:1px solid ${colors[0]}12;border-radius:4px;background:${colors[0]}05;`;
      shell.append(box);
    }
    return shell;
  }
  function closePortal(state) {
    const {rect,visual}=state;
    if(o.transitions===false||motion!=='full'||document.hidden)return;
    if(!visual)return;
    const owner=materialOwners.get(state.el);
    if(owner){materialOwners.delete(state.el);owner.el=visual;materialOwners.set(visual,owner);}
    // Only sanitized geometry persists. No mass burst, copied text or delayed
    // native close; the carrier uses precisely the opening frontier in reverse.
    ghostHost.append(visual);launchBuild(visual,rect,'close',true);
  }
  function drawField(t) {
    const bg=fieldCtx;bg.clearRect(0,0,width,height);
    if(o.backdrop!==false) {
      const driftX=Math.sin(t*.000035)*18,driftY=Math.cos(t*.000027)*12;
      bg.globalAlpha=scene.active?.65:.28;bg.drawImage(backdrop,-24+driftX,-18+driftY,width+48,height+36);
      for(const cell of fieldCells) {
        const depth=.25+cell.depth*.75,parallax=pointer.overCore?clamp((pointer.x-width/2)/width,-.5,.5)*depth*6:0;
        const x=cell.x+Math.sin(t*.00007+cell.id)*depth*6+parallax,y=cell.y+Math.cos(t*.00005+cell.id*.3)*depth*6;
        bg.globalAlpha=(.035+depth*.11)*(.7+.3*Math.sin(cell.id+t*.0008)**2);bg.fillStyle=colors[cell.id%7===0?2:0];
        bg.fillRect(x,y,.7+depth*.8,.7+depth*.8);
        if(profile.bloom>1&&cell.id%19===0){bg.globalAlpha=.04;bg.drawImage(glow,x-10,y-10,20,20);}
      }
      // Slow, broken field filaments add depth without a moving wallpaper or UI.
      bg.strokeStyle=colors[1];bg.lineWidth=.6;bg.globalAlpha=.12;bg.beginPath();
      for(let i=0;i<profile.rings*3;i++) {
        const y=height*(i+.5)/(profile.rings*3),offset=Math.sin(t*.00005+i)*36;
        bg.moveTo(0,y+offset);bg.bezierCurveTo(width*.35,y-70-offset,width*.62,y+80+offset,width,y-offset);
      }
      bg.stroke();
    }
    bg.globalAlpha=boot.active?.025:.065;bg.fillStyle=fieldPattern;bg.fillRect(0,0,width,height);
    for(let i=ripples.length-1;i>=0;i--) {
      const wave=ripples[i],age=clamp((t-wave.born)/wave.life,0,1);
      if(age>=1){ripples.splice(i,1);continue;}
      const radius=age*wave.radius,fade=smooth(clamp(age*8,0,1))*(1-age)**.7,power=wave.power;
      const samples=quality==='low'?24:quality==='medium'?48:quality==='high'?80:144;
      bg.fillStyle=colors[0];bg.globalAlpha=fade*.65*power;
      for(let j=0;j<samples;j++) {
        const a=j/samples*TAU,r=radius+Math.sin(j*2.4+age*8)*5;
        bg.fillRect(wave.x+Math.cos(a)*r,wave.y+Math.sin(a)*r,2,2);
      }
      if(wave.kind==='background')continue;
      // Bounded, reused field cells move as a coherent nano array. The sweep can
      // span the viewport without allocating thousands of travelling particles.
      for(const cell of fieldCells) {
        const dx=cell.x-wave.x,dy=cell.y-wave.y,d=Math.hypot(dx,dy)||1;
        const front=1-Math.abs(d-radius)/100;
        if(front<=0)continue;
        const influence=front*fade*power,shift=Math.sin((d-radius)*.035)*12*influence;
        const x=cell.x+dx/d*shift,y=cell.y+dy/d*shift;
        bg.globalAlpha=influence*.25;bg.fillStyle=colors[cell.id%7===0?2:0];
        const size=cell.size*(.5+front*.8);
        bg.fillRect(x-size/2,y-size/2,size,size);
        for(let n=0;n<profile.links*3;n++){const a=n*TAU/6;bg.globalAlpha=influence*.4;bg.fillRect(x+Math.cos(a)*size*2,y+Math.sin(a)*size*2,1,1);}
      }
    }
  }
  function drawCoreInterface(t) {
    const x=reservoir.x,y=reservoir.y;
    for(let i=pulses.length-1;i>=0;i--) {
      const pulse=pulses[i],age=clamp((t-pulse.born)/pulse.life,0,1);
      if(age>=1){pulses.splice(i,1);continue;}
    }
    if(telemetry.rect&&(telemetry.awake||t-telemetry.retired<750)) {
      const panel=telemetry.rect,enter=smooth(clamp((t-telemetry.born)/360,0,1));
      const retire=telemetry.awake?0:smooth(clamp((t-telemetry.retired)/750,0,1));
      for(const p of telemetry.points) {
        p.x=mix(p.x,p.tx,.7);p.y=mix(p.y,p.ty,.7);
        const tx=panel.x+p.x,ty=panel.y+p.y;
        const blend=enter*(1-retire);
        // Glyph detail settles locally; do not invent thousands of long-range
        // flights from the core merely to rasterize an occasional number.
        bg.globalAlpha=.75*blend;
        bg.fillStyle=colors[p.id%13===0?2:0];
        bg.fillRect(tx+Math.cos(p.id)*(1-blend)*3,ty+Math.sin(p.id)*(1-blend)*3,1.3,1.3);
      }
    }
  }
  function drawReservoir(t) {
    bg.clearRect(0,0,width,height);
    renderedCoreNodes=0;
    reservoir.phase=t;
    if(o.ambient===false){fieldCtx.clearRect(0,0,width,height);return;}
    drawField(t);
    const pulse=1+reservoir.energy*.08+(document.activeElement===coreControl?.2:0);
    for(const v of projected){reservoirPoint(v.i,t,v);sceneCorePoint(v);}
    projected.sort((a,b)=>a.z-b.z);
    bg.lineWidth=.65;
    for(const v of projected) {
      if(v.p.loan?.detached)continue;
      renderedCoreNodes++;
      const dataPulse=reservoir.shape==='code'?.55+.45*Math.sin(v.p.u*12-t*.004)**8:1;
      // Anatomy is shallower than the sphere. Normalize its depth for readable
      // front/back volume rather than leaving the entire body equally faint.
      const human=reservoir.shape==='human',depth=human?clamp(v.z/.23,-1,1):v.z;
      bg.globalAlpha=clamp((.32+(depth+1)*.36)*pulse*dataPulse+v.crest*.75,0,1);
      bg.fillStyle=overload.heat>.05?overload.tint:colors[v.i%13===0?2:v.i%(human?5:3)===0?1:0];
      const r=v.p.size*(1+(depth+1)*.32)*(1+v.crest*.5)*(human?1.12:1);
      bg.fillRect(v.x,v.y,r,r);
      if(reservoir.shape==='code'&&v.p.lastX!==undefined&&Math.hypot(v.x-v.p.lastX,v.y-v.p.lastY)<35){for(let k=1;k<=profile.links+1;k++){bg.globalAlpha*=.55;bg.fillRect(mix(v.x,v.p.lastX,k/4),mix(v.y,v.p.lastY,k/4),1,1);}}
      v.p.lastX=v.x;v.p.lastY=v.y;
      if(v.i%2===0) {
        // Attached micro-grains give the reference's dense granular texture
        // without extra animated nodes, projections, sorting or flight objects.
        bg.globalAlpha*=.5;
        bg.fillRect(v.x+v.p.speckX,v.y+v.p.speckY,r*.55,r*.55);
        bg.fillRect(v.x-v.p.speckY*.8,v.y+v.p.speckX*.8,r*.4,r*.4);
      }
    }
    // Tessellated skin lights up along the geodesic front. It wraps the volume,
    // rather than drawing a circular border around it.
    if((surfaceWaves.length||overload.heat>.2)&&!(scene.kind==='overload'&&scene.progress>.085)) {
      bg.strokeStyle=overload.heat>.05?overload.tint:colors[0];bg.lineWidth=.65;bg.beginPath();
      for(const v of projected) {
        if(v.i%(quality==='low'?3:quality==='medium'?1:2)||v.p.loan?.detached||v.crest<.06&&overload.heat<.3)continue;
        const r=(4.2+v.z)* (1+v.crest*.65);
        for(let side=0;side<6;side++){const a=side*TAU/6,x=v.x+Math.cos(a)*r,y=v.y+Math.sin(a)*r;if(side===0)bg.moveTo(x,y);else bg.lineTo(x,y);}
        bg.closePath();
      }
      bg.globalAlpha=.36+Math.min(.3,overload.heat*.32);bg.stroke();
    }
    drawCoreInterface(t);
    // Occlusion is applied after depth-sorted reservoir geometry, before flights.
    bg.globalAlpha=1;bg.globalCompositeOperation='destination-out';
    if(!scene.active)for(const r of occluders)bg.fillRect(r.x-6,r.y-5,r.w+12,r.h+10);
    bg.globalCompositeOperation='source-over';
  }
  function ellipsoid(i,x,y,z,rx,ry,rz,part) {
    const a=i*2.3999632297,v=1-2*((i*.754877666)%1),r=Math.sqrt(1-v*v);
    return {x:x+Math.cos(a)*r*rx,y:y+v*ry,z:z+Math.sin(a)*r*rz,part};
  }
  function limbPoint(i,side,ax,ay,bx,by,ra,rb,part) {
    const u=(i*.569840296)%1,r=mix(ra,rb,u),a=i*2.3999632297;
    const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy)||1;
    return {x:side*(mix(ax,bx,u)+Math.cos(a)*r*dy/length),y:mix(ay,by,u)-Math.cos(a)*r*dx/length,z:Math.sin(a)*r*.85,part};
  }
  function humanPoint(i) {
    // Anatomical VOLUME: cranium/jaw, deltoids, ribcage, waist, pelvis, tapered
    // upper/lower limbs, hands and feet. No points distributed along stick bones.
    const u=(i*.414213562373)%1,side=i%2?1:-1;
    if(u<.11)return ellipsoid(i,0,-.82,.015,.135,.165,.13,'head');
    if(u<.13)return ellipsoid(i,0,-.81,.145,.035,.035,.025,'face');
    if(u<.165)return ellipsoid(i,0,-.62,0,.08,.085,.08,'neck');
    if(u<.225)return ellipsoid(i,side*.27,-.49,0,.105,.115,.11,'shoulder');
    if(u<.435) {
      const p=ellipsoid(i,0,-.32,0,.32,.27,.19,'torso');
      p.x*=mix(.69,1,clamp((-p.y+.015)/.43,0,1));return p;
    }
    if(u<.5)return ellipsoid(i,0,-.025,0,.215,.155,.15,'waist');
    if(u<.58)return ellipsoid(i,0,.135,0,.235,.145,.17,'pelvis');
    if(u<.655)return limbPoint(i,side,.29,-.46,.37,-.12,.09,.066,'upper-arm');
    if(u<.725)return limbPoint(i,side,.37,-.12,.405,.22,.07,.046,'forearm');
    if(u<.755)return ellipsoid(i,side*.41,.28,0,.058,.085,.045,'hand');
    if(u<.875)return limbPoint(i,side,.12,.2,.16,.565,.12,.083,'thigh');
    if(u<.97)return limbPoint(i,side,.16,.565,.18,.93,.088,.047,'calf');
    return ellipsoid(i,side*.18,.965,.035,.068,.045,.125,'foot');
  }
  function birdPoint(i) {
    const u=(i*.414213562373)%1,side=i%2?1:-1;
    if(u<.22)return ellipsoid(i,0,.04,0,.18,.34,.16,'body');
    if(u<.3)return ellipsoid(i,0,-.31,.05,.13,.135,.12,'head');
    if(u<.33)return {x:side*.03,y:-.34,z:.14+(u-.3)*5};
    if(u<.43)return {x:Math.sin(i*2.4)*.18,y:.25+(u-.33)*3.5,z:Math.cos(i)*.045};
    const span=(u-.43)/.57,feather=(i%7)/7;
    return {x:side*(.13+span*.94),y:-.02-Math.sin(span*Math.PI)*.31+feather*.23*span,z:Math.sin(i*2.4)*.035+(.5-feather)*.32*(1-span),wing:true};
  }
  function jellyPoint(i) {
    const u=(i*.414213562373)%1,a=i*2.3999632297;
    if(u<.5){const v=u*2,phi=Math.acos(1-v),r=Math.sin(phi)*.76;return {x:Math.cos(a)*r,y:-.18-Math.cos(phi)*.58,z:Math.sin(a)*r};}
    if(u<.6)return {x:Math.cos(a)*.76,y:-.18+Math.sin(a*12)*.04,z:Math.sin(a)*.76};
    const tentacle=i%12,depth=(u-.6)/.4,angle=tentacle/12*TAU,r=.21+(tentacle%3)*.15;
    return {x:Math.cos(angle)*r+Math.sin(depth*8+angle)*depth*.1,y:-.12+depth*(.89+(tentacle%3)*.06),z:Math.sin(angle)*r+Math.cos(depth*6+angle)*depth*.08};
  }
  function resize() {
    if(scene.active)finishScene();
    if(boot.active)finishIntro();
    clearGlyphs();
    finishAll();
    setHudAwake(false);telemetry.points.length=0;telemetry.nextAt=now()+8000;lastInteraction=now();longestHop=0;
    width = innerWidth;height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, profile.dpr, Math.sqrt(profile.pixels / Math.max(1,width*height)));
    for (const c of [fieldCanvas,ambient,canvas]) { const scale=c===fieldCanvas?Math.min(dpr,Math.sqrt(Math.min(1000000,profile.pixels*.25)/Math.max(1,width*height))):dpr;c.width = motion==='full'?Math.max(1,Math.floor(width*scale)):1;c.height = motion==='full'?Math.max(1,Math.floor(height*scale)):1;c.getContext('2d').setTransform(scale,0,0,scale,0,0); }
     clearMaterial();sheets.length=transfers.length=ripples.length=recycling.length=pulses.length=surfaceWaves.length=localEffects.length=0;
    reservoir.x=reservoir.homeX=reservoir.goalX=width*.5;reservoir.y=reservoir.homeY=reservoir.goalY=height*.5;
    reservoir.rx=reservoir.ry=Math.max(24,Math.min(180,width*.2,height*.24));
    reservoir.mode='idle';reservoir.shape='sphere';reservoir.idleAt=now();reservoir.shapeSince=now()-2800;reservoir.morphAt=now()-1800;reservoir.morphProgress=1;
    reservoir.outstanding=0;reservoir.scale=reservoir.layoutScale=reservoir.materialScale=1;reservoir.vx=reservoir.vy=0;signals.clear();bridges.length=0;
    dust.length=projected.length=0;
    fieldCells.length=0;
    const spacing=Math.max(28,Math.sqrt(width*height/profile.tiles));
    for(let y=spacing*.5;y<height&&fieldCells.length<profile.tiles;y+=spacing)for(let x=spacing*.5;x<width&&fieldCells.length<profile.tiles;x+=spacing)fieldCells.push({x,y,id:fieldCells.length,depth:(fieldCells.length*.61803398875)%1,size:Math.min(7,spacing*.12)});
    fieldCells.sort((a,b)=>a.depth-b.depth);
    const treeSegments=[];
    function branch(x,y,a,length,depth) {
      const ex=x+Math.cos(a)*length,ey=y+Math.sin(a)*length;treeSegments.push([x,y,ex,ey]);
      if(depth){branch(ex,ey,a-.48,length*.68,depth-1);branch(ex,ey,a+.52,length*.7,depth-1);}
    }
    branch(0,.9,-Math.PI/2,.68,4);
    for (let i=0;i<profile.ambient;i++) {
      const ny=1-2*(i+.5)/profile.ambient,theta=i*2.399963229728653,rho=Math.sqrt(1-ny*ny);
      const shell=i%9===0?.56:i%5===0?.82:1;
      const p={phase:i*1.61803398875,theta,rho,nx:Math.cos(theta)*rho*shell,ny:ny*shell,nz:Math.sin(theta)*rho*shell,loan:null,size:random(.65,1.35)};
      p.cosTheta=Math.cos(theta);p.sinTheta=Math.sin(theta);p.cube=.77/Math.max(Math.abs(p.nx),Math.abs(p.ny),Math.abs(p.nz))-1;
      p.speckX=Math.cos(p.phase)*4;p.speckY=Math.sin(p.phase)*4;
      // Stable target banks, adapted from the approved demo. Morph actual point
      // coordinates once, rather than adding incompatible deformation vectors.
      const u=(i+.5)/profile.ambient;
      p.u=u;p.group=i%45;
      const radial=Math.sqrt(u),spiral=u*TAU*3;
      const shieldAngle=theta,sector=((shieldAngle%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6;
      const shieldRadius=radial*Math.cos(Math.PI/6)/Math.cos(sector);
      const along=(i*.61803398875)%1,twig=treeSegments[i%treeSegments.length];
      const human=humanPoint(i),bird=birdPoint(i),jelly=jellyPoint(i);
      const tree=i%10<2?{x:Math.cos(theta)*.075,y:mix(.94,-.35,along),z:Math.sin(theta)*.075}:i%10<6?{x:mix(twig[0],twig[2],along)+Math.sin(theta)*.025,y:mix(twig[1],twig[3],along),z:Math.cos(theta)*.08}:{x:twig[2]+p.nx*.14,y:twig[3]+p.ny*.13,z:p.nz*.19};
      p.forms={
        sphere:{x:p.nx,y:p.ny,z:p.nz},
        shield:{x:Math.cos(shieldAngle)*shieldRadius,y:Math.sin(shieldAngle)*shieldRadius,z:.18*(1-radial*radial)},
        code:{x:u*1.8-.9,y:(p.group%9-4)/6,z:(Math.floor(p.group/9)%3-1)*.32},
        helix:{x:Math.cos(u*TAU*2.5+(i%2?Math.PI:0))*.5,y:(u-.5)*1.8,z:Math.sin(u*TAU*2.5+(i%2?Math.PI:0))*.5},
        tree,
        bird,human,jellyfish:jelly,
        flower:{x:Math.cos(theta)*(.45+.3*Math.cos(theta*5))*radial,y:Math.sin(theta)*(.45+.3*Math.cos(theta*5))*radial,z:Math.cos(radial*Math.PI)*.3},
        torus:{x:Math.cos(theta)*(.68+.22*Math.cos(p.phase)),y:Math.sin(p.phase)*.24,z:Math.sin(theta)*(.68+.22*Math.cos(p.phase))},
        vortex:{x:Math.cos(spiral)*(.18+.76*u+Math.sin(p.phase)*.035),y:(u-.5)*1.65+Math.cos(p.phase)*.035,z:Math.sin(spiral)*(.18+.76*u+Math.sin(p.phase)*.035)},
        spiral:{x:Math.cos(spiral)*radial,y:Math.sin(spiral)*radial,z:(u-.5)*.32},
      };
      p.hx=p.fx=p.nx;p.hy=p.fy=p.ny;p.hz=p.fz=p.nz;
      dust.push(p);projected.push({p,i,x:0,y:0,z:0});
    }
    refreshOcclusion();
    updateCoreControl();
    wake();
  }
  function flash(el) {
    // Native chrome stays unchanged. Visual response belongs to material grains.
    if(motion==='full'){const r=bounds(el);if(r&&sheets.length<profile.sheets)sheets.push({rect:r,type:'signal',born:now(),life:700,anchor:center(r)});wake();}
  }
  function point(el) {
    const r = bounds(el);if (!r) return null;
    const selection = getSelection();
    if (selection?.rangeCount && el.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0).cloneRange();range.collapse(false);
      const rect = range.getBoundingClientRect();
      if (rect.height && rect.top >= 0 && rect.bottom <= height) return { x: clamp(rect.left, r.x, r.x+r.w), y: rect.bottom - 3 };
    }
    // Last visible text run, without copying its text or touching the native selection.
    let tail = el, steps = 0;
    while (tail.lastChild && steps++ < 32) tail = tail.lastChild;
    if (tail.nodeType === Node.TEXT_NODE && tail.length) {
      const range = document.createRange();range.setStart(tail, Math.max(0,tail.length-1));range.setEnd(tail, tail.length);
      const rect = range.getBoundingClientRect();
      if (rect.height && rect.bottom <= height && rect.top >= 0) return { x: clamp(rect.right,0,width), y: rect.bottom-3 };
    }
    return { x: r.x + Math.min(r.w*.6,240), y: r.y + Math.min(r.h-4,22) };
  }
  function flightDuration(from,to) {return clamp(620+Math.hypot(to.x-from.x,to.y-from.y)*.38/signature.speed,680,1250);}
  function addParticle(to, kind, lifetime, color, delay = 0, job = null) {
    if (particles.length >= profile.max) return false;
    const slot=lendMaterial(to);if(!slot)return false;
    const from={x:slot.x,y:slot.y};
    const distance=Math.hypot(to.x-from.x,to.y-from.y);
    if(distance>flightLimit())return false;
    longestHop=Math.max(longestHop,distance);
      const node=slot.node,sizeBoost=kind==='build'?1.5:1,p={ id:++grainSerial,sx:from.x,sy:from.y,tx:to.x,ty:to.y,kind,job,owner:null,loan:slot.index,phase:'waiting',detached:false,born:now()+delay,life:lifetime||flightDuration(from,to),curve:Math.sin(slot.index*2.4)*7,size:node.size*(1+(slot.z+1)*.32)*sizeBoost,color:slot.index%13===0?2:slot.index%3===0?1:0,x:from.x,y:from.y,px:from.x,py:from.y,alpha:.7,returnAt:Infinity };
    node.loan=p;reservoir.outstanding++;particles.push(p);
    return true;
  }
  function burst(rect, type, anchor) {
    if (!rect || disposed || document.hidden || motion !== 'full') return;
    const precise=type==='typing'||type==='stream'||type==='code';
    const c=anchor||center(rect);
    const patch=precise?{x:clamp(c.x-24,0,Math.max(0,width-48)),y:clamp(c.y-12,0,Math.max(0,height-24)),w:Math.min(48,width),h:Math.min(24,height)}:rect;
    queueTransfer(patch,type,()=>emitBurst(rect,type,c,patch));
  }
  function emitBurst(rect,type,anchor,patch) {
    const closing = type === 'close';
    const typing = type === 'typing';
    const stream = type === 'stream' || type === 'code';
    // Local feedback is not Tek material. Only an actual object build may lease
    // core grains; only that same object's owner may return those grains.
    if(closing)return;
    const c = anchor || center(rect);
    const count=Math.max(4,Math.min(20,Math.floor(flow*(typing?.55:stream?.72:.9))));
    for(let i=0;i<count;i++) {
      const angle=i*2.39996+random(-.18,.18),speed=random(14,52),life=random(260,520);
      localEffects.push({x:c.x,y:c.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,born:now()+i*9,life,size:random(1,2.6),color:i%5===0?2:0});
    }
    if (!typing&&!stream&&type!=='click') {
      sheets.push({rect:{...patch},type,born:now(),life:closing?600:650,anchor:c});
      if (sheets.length>profile.sheets) sheets.shift();
    }
    reservoir.energy=Math.min(1.5,reservoir.energy+.025);
    wake();
  }
  function drawLocalEffects(t) {
    for(let i=localEffects.length-1;i>=0;i--) {
      const p=localEffects[i],age=(t-p.born)/p.life;
      if(age>=1){localEffects.splice(i,1);continue;}
      if(age<0)continue;
      const eased=smooth(age),drag=1-(1-eased)**2,x=p.x+p.vx*eased*.24,y=p.y+p.vy*eased*.24;
      ctx.globalAlpha=(1-age)**1.4;ctx.fillStyle=colors[p.color];ctx.fillRect(x,y,p.size*drag,p.size*drag);
    }
    ctx.globalAlpha=1;
  }
  function surface(el,type) {
    const rect = bounds(el);if (!rect) return;
    record(type,rect);
    if(type.endsWith(':appear')&&type!=='response:appear'&&!el.closest('[data-streaming]')&&o.transitions!==false)launchBuild(el,rect,type);
    else {flash(el);burst(rect,type,point(el));}
  }
  function frame(t) {
    raf=0;if(disposed || document.hidden || motion!=='full') return;
    const travelling=particles.some(p=>p.phase!=='bound'||Number.isFinite(p.returnAt));
    const fps=reservoir.mode==='idle'&&!travelling&&!transfers.length&&!ripples.length&&!surfaceWaves.length&&!builds.size&&!glyphJobs.length&&!telemetry.awake&&!pointer.overCore&&!scene.active?Math.min(30,profile.fps):profile.fps;
    if (t-lastFrame < 1000/fps-1) {raf=requestAnimationFrame(frame);return;}
    const dt = Math.min((t-lastFrame)/1000,.05);lastFrame=t;
    rendering=true;
    framesDrawn++;
    updateReservoir(t,dt);
    if(scene.active){ctx.clearRect(0,0,width,height);drawReservoir(t);drawCinematic(t);rendering=false;raf=requestAnimationFrame(frame);return;}
    if(t-lastBrand>500)applyBranding();
    ctx.clearRect(0,0,width,height);
    for(const bucket of buckets)bucket.length=0;
    for(let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      if(p.owner&&p.phase==='bound'){
        const r=p.owner.rect;p.x=r.x+(p.attachX??(p.owner.fromRight?1-smooth(p.attachU):smooth(p.attachU)))*r.w;
        p.y=r.y+p.attachY*r.h;
      }
      if(t>=p.returnAt&&p.phase!=='return'){
        if(!p.detached){releaseGrain(p);particles[i]=particles.at(-1);particles.pop();continue;}
        returnGrain(p,t);
      }
      if(p.phase==='bound')continue;
      const age=(t-p.born)/p.life;
      if(age<0)continue;
      if(!p.detached){
        const source={};reservoirPoint(p.loan,t,source);
        p.sx=p.x=p.px=source.x;p.sy=p.y=p.py=source.y;p.detached=true;p.phase='outbound';reservoir.departures++;
      }
      if(age>=1){
        if(p.phase==='return'){
          const home={};reservoirPoint(p.loan,t,home);p.x=home.x;p.y=home.y;
          lastMaterialReturn={id:p.id,node:p.loan,x:p.x,y:p.y,error:Math.hypot(p.x-home.x,p.y-home.y)};
          recentMaterialReturns.push(lastMaterialReturn);if(recentMaterialReturns.length>16)recentMaterialReturns.shift();
          releaseGrain(p,true);particles[i]=particles.at(-1);particles.pop();continue;
        }
        p.x=p.tx;p.y=p.ty;p.phase='bound';
        if(p.job&&!p.job.closing)p.job.delivered++;
        p.job=null;
        continue;
      }
      const eased=smooth(age);
      if(p.phase==='return'){const home={};reservoirPoint(p.loan,t,home);p.tx=home.x;p.ty=home.y;}
      p.px=p.x;p.py=p.y;
      p.x=mix(p.sx,p.tx,eased)+Math.sin(age*Math.PI)*p.curve;
      p.y=mix(p.sy,p.ty,eased)-Math.sin(age*Math.PI)*5;
      buckets[p.color*3+Math.min(2,Math.floor(p.alpha*3))].push(p);
    }
    for(const [el,job] of builds) {
      if(!job.launched)continue;
      const age=t-job.born;
      const u=clamp((age-(job.arrival||0))/ASSEMBLY_MS,0,1);
      const progress=job.closing?1-smooth(u):smooth(u);
      reveal(job,progress);
      // The native reveal follows the arrival wave, not an unrelated fade.
      if(u>=1&&(job.closing||job.delivered>=job.total))finishBuild(el);
    }
    drawReservoir(t);drawBrands(t);
    for(let b=0;b<12;b++) {
      const list=buckets[b];if(!list.length)continue;
      ctx.fillStyle=colors[Math.floor(b/3)];ctx.globalAlpha=[.15,.4,.8][b%3];ctx.beginPath();
      for(const p of list)ctx.rect(p.x,p.y,p.size,p.size);
      ctx.fill();
      ctx.lineWidth=.65;ctx.globalAlpha=.12;ctx.strokeStyle=colors[Math.floor(b/3)];ctx.beginPath();
      for(const p of list){
        const dx=p.tx-p.sx,dy=p.ty-p.sy,length=Math.hypot(dx,dy)||1;
        const tail=Math.min(5,Math.hypot(p.x-p.px,p.y-p.py)*.45);
        ctx.moveTo(p.x-dx/length*tail,p.y-dy/length*tail);ctx.lineTo(p.x,p.y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    drawMaterialFlights();
    drawLocalEffects(t);
    // Paint the material frontier exactly where the live DOM is being revealed.
    for(const job of builds.values()) {
      if(!job.rect||!job.launched)continue;
      const r=job.rect,fromRight=job.fromRight;
      const x=r.x+(fromRight?1-job.progress:job.progress)*r.w;
      ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();
      ctx.fillStyle=colors[0];ctx.globalAlpha=.28;
      for(let y=r.y;y<r.y+r.h;y+=7)ctx.fillRect(x+Math.sin(y)*1.2,y,1.2,1.2);
      const cell=Math.max(8,Math.sqrt(r.w*r.h/profile.tiles));
      ctx.globalAlpha=.12;
      for(let y=r.y;y<r.y+r.h;y+=cell)for(let n=0;n<4;n++)ctx.fillRect(x+Math.sin(y+n)*cell*.5,y+n*2,1,1);
      ctx.restore();
    }
    for(let i=sheets.length-1;i>=0;i--) {
      const s=sheets[i],age=(t-s.born)/s.life;
      if(age>=1){sheets.splice(i,1);continue;}
      const r=s.rect,fade=Math.sin(Math.PI*age),closing=s.type==='close';
      ctx.save();ctx.beginPath();ctx.rect(r.x-5,r.y-5,r.w+10,r.h+10);ctx.clip();
      ctx.fillStyle=colors[0];ctx.globalAlpha=fade*.5;
      const step=Math.max(quality==='hell'?9:16,Math.sqrt(r.w*r.h/profile.tiles));
      const waveX=closing?r.x+r.w*(1-age):r.x+r.w*age;
      let tiles=0;
      for(let row=0;row<r.h/(step*1.73)+1;row++) for(let col=0;col<r.w/(step*3)+1;col++) {
        const x=r.x+col*step*3+(row%2?step*1.5:0),y=r.y+row*step*1.73;
        if(Math.abs(x-waveX)>r.w*.18+20 || tiles++>profile.tiles)continue;
        for(let n=0;n<3+profile.links;n++){const a=n*2.39996;ctx.fillRect(x+Math.cos(a)*step*.4,y+Math.sin(a)*step*.4,1.3,1.3);}
      }
      ctx.restore();
    }
    ctx.globalAlpha=1;
    drawGlyphs(t);
    rendering=false;
    if(particles.some(p=>p.phase!=='bound'||Number.isFinite(p.returnAt))||sheets.length||builds.size||transfers.length||ripples.length||surfaceWaves.length||bridges.length||recycling.length||localEffects.length||glyphJobs.length||o.ambient!==false)raf=requestAnimationFrame(frame);
  }
  function wake() {if(!disposed&&!rendering&&!raf&&!document.hidden&&motion==='full'){lastFrame=now()-1000/profile.fps;raf=requestAnimationFrame(frame);}}
  function updateMotion() {
    motion=o.motion==='off'?'off':motionQuery.matches||o.motion==='reduced'?'reduced':'full';
    root.setAttribute('data-hx-nano-motion',motion);
    resize();
    applyBranding();
    syncComposers();updateCoreControl();
    if(motion!=='full'){finishIntro();setHudAwake(false);cancelAnimationFrame(raf);raf=0;clearMaterial();sheets.length=localEffects.length=0;ctx.clearRect(0,0,width,height);bg.clearRect(0,0,width,height);for(const a of animations)a.cancel();}
    else wake();
  }

  function portalElement(el) {
    if(el.matches('[role="dialog"]'))return el.querySelector('[data-slot="dialog-container"]')||el;
    return el;
  }
  function preparePortals(node) {
    if(o.transitions===false||o.assembly===false||motion!=='full')return;
    const elements=node.matches(PORTAL)?[node,...node.querySelectorAll(PORTAL)]:[...node.querySelectorAll(PORTAL)];
    for(const entry of elements.slice(0,24)) {
      const el=portalElement(entry);
      if(!portals.has(el)&&bounds(el))prime(el);
    }
  }
  function streamChanged(el) {
    if(o.stream===false||!el.closest(ASSISTANT))return;
    synthesizeText(el);
    const rect=bounds(el);if(!rect)return;
    const t=now();if(t-(streamedAt.get(el)||-Infinity)<(quality==='low'?220:100))return;
    streamedAt.set(el,t);
    const code=el.matches(CODE)||Boolean(el.closest(CODE));
    record(code?'code:stream':'response:stream',rect);
    if(motion==='reduced')return;
    burst(rect,code?'code':'stream',point(el));
  }
  function inspect(el, baseline) {
    if(!(el instanceof Element)||el.closest(OWNED))return;
    if(el.matches(`${USER},${MARKDOWN},${CODE}`))synthesizeText(el,baseline);
    if(el.matches(PORTAL)) {
      el=portalElement(el);
      const rect=bounds(el);
      if(rect&&!portals.has(el)&&portals.size<32) {
        const visual=o.transitions!==false&&o.assembly!==false&&motion==='full'?snapshot(el,rect):null;
        portals.set(el,{el,rect,visual});
        if(!baseline&&o.transitions!==false){record('surface:open',rect);launchBuild(el,rect,'open');}
        else finishBuild(el);
      }
    }
    if(el.matches(USER)&&!known.has(el)) {
      known.add(el);
      if(!baseline&&submitIntent&&now()-submitIntent.time<6000) {
        const r=bounds(el);record('prompt:sent',r);
        const intent=submitIntent;
        submitIntent=null;
        if(r)launchBuild(el,r,'send');
        const composer=document.querySelector(COMPOSER),cr=bounds(composer);
        if(cr){flash(composer);burst(cr,'send');}
        confirmedSend(intent);
      }
    }
    if(el.matches(MARKDOWN)&&el.closest(ASSISTANT)) {
      if(!known.has(el)){known.add(el);if(!baseline&&o.stream!==false)surface(el,'response:appear');}
      if(el.hasAttribute('data-streaming'))streams.add(el);
      else if(streams.delete(el)&&!baseline&&o.stream!==false)surface(el,'response:settled');
    }
    if(el.matches(CODE+','+TOOL)&&!known.has(el)) {
      known.add(el);
      if(!baseline&&o.stream!==false&&el.closest(ASSISTANT))surface(el,el.matches(CODE)?'code:appear':'tool:appear');
    }
  }
  function collect(node) {
    if(!(node instanceof Element)||node.closest(OWNED))return;
    // MutationObserver runs before the next paint: no fully formed modal flashes
    // on screen for a frame before material starts arriving.
    preparePortals(node);
    if(candidates.size<400)candidates.add(node);
    const list=node.querySelectorAll(WATCH);
    for(let i=0;i<Math.min(list.length,200)&&candidates.size<400;i++)candidates.add(list[i]);
  }
  function flush() {
    flushTimer=0;if(disposed)return;
    if(scene.active)return;
    syncComposers();
    const routeChanged=lastNavigation!==location.pathname;lastNavigation=location.pathname;
    // Hydrating/history batches must not masquerade as freshly sent prompts.
    const userCount=[...candidates].filter(el=>el.matches(USER)&&!known.has(el)).length;
    const confirmedNavigationSend=routeChanged&&userCount===1&&submitIntent&&now()-submitIntent.time<6000;
    const baseline=(routeChanged&&!confirmedNavigationSend)||userCount>2;
    for(const el of candidates)inspect(el,baseline);
    candidates.clear();
    if(!baseline)for(const el of dirtyStreams)streamChanged(el);
    dirtyStreams.clear();
    for(const [el,state] of portals) {
      const current=bounds(el);
      if(!current) {
        portals.delete(el);
        finishBuild(el);
        if(o.transitions!==false){record('surface:close',state.rect);closePortal(state);}
      } else {
        state.rect=current;
        if(state.dirty&&o.assembly!==false&&motion==='full'&&!builds.has(el)){state.visual=snapshot(el,current);state.dirty=false;}
      }
    }
    for(const el of streams)if(!el.isConnected)streams.delete(el);
    for(const [el,owner] of materialOwners) {
      if(!el.isConnected&&!owner.closing){
        owner.closing=true;
        for(const p of owner.grains)p.returnAt=now()+(1-(p.attachU||0))*ASSEMBLY_MS;
        wake();
      } else if(!owner.closing) {
        const r=bounds(el);if(r)owner.rect=r;
      }
      if(!owner.grains.size&&!builds.has(el))materialOwners.delete(el);
    }
    runningTools=[...document.querySelectorAll(ACTIVITY)].filter(el=>bounds(el)&&(el.matches('[data-live-slot]')||['running','streaming'].includes(el.getAttribute('data-status')))).length;
    refreshOcclusion();
    sampleTelemetry();applyBranding();
  }
  function scheduleFlush() {if(!flushTimer&&!disposed)flushTimer=setTimeout(flush,55);}
  const observer=new MutationObserver(records=>{
    let touched=false;
    for(const r of records) {
      const el=r.target.nodeType===Node.ELEMENT_NODE?r.target:r.target.parentElement;
      if(!el||el.closest(OWNED))continue;
      touched=true;
      const portal=el.closest(PORTAL);
      if(portal&&portals.has(portalElement(portal)))portals.get(portalElement(portal)).dirty=true;
      if(r.type==='attributes') {
        if(r.attributeName==='class'&&!el.matches('.hx-root, .hx-panel, .desktop-app-menu, .desktop-app-menu-sub'))continue;
        if(candidates.size<400)candidates.add(el);
        if(el.matches('.hx-root')||el.matches(PORTAL))collect(el);
      } else if(r.type==='childList')for(const added of r.addedNodes){
        if(scene.active){
          markSceneSurface(added);
          if(added instanceof Element)for(const surface of added.querySelectorAll(SCENE_TARGETS))markSceneSurface(surface);
        }
        collect(added);
      }
      const block=el.closest(CODE)||el.closest(MARKDOWN);
      if(block&&block.closest(ASSISTANT)&&dirtyStreams.size<24)dirtyStreams.add(block);
    }
    if(touched)scheduleFlush();
  });
  // Core material is leased only to a real renderable DOM object. Rect-only
  // registry events have no exact visual target, so they never fake a flight.
  bus?.on?.('world:entity_spawned',payload=>{
    const entity=payload?.entity;
    if(!entity||entity.type==='particle'||entity.source===owner||o.transitions===false||motion!=='full'||document.hidden)return;
    const rect=bounds(entity.el);
    if(!rect)return;
    record('entity:appear',rect,'harness-world');launchBuild(entity.el,rect,'entity:appear');
  },owner);
  bus?.on?.('world:entity_despawned',payload=>{
    const entity=payload?.entity,el=entity?.el;
    if(!entity||entity.type==='particle'||entity.source===owner||o.transitions===false||motion!=='full'||document.hidden||!(el instanceof Element))return;
    const lease=materialOwners.get(el);if(!lease)return;
    const rect=lease.rect;
    record('entity:close',rect,'harness-world');finishBuild(el,'entity-despawn');
    launchBuild(el,rect,'close',true);
  },owner);
  updateMotion();
  createTechUi();createCoreControl();syncComposers();
  // Seed before observing: existing conversation is never replayed as a new answer.
  document.querySelectorAll(WATCH).forEach(el=>inspect(el,true));
  sampleTelemetry();applyBranding();
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-streaming','data-state','data-status','data-expanded','aria-expanded','aria-hidden','hidden','open','class']});
  const resizeObserver=new ResizeObserver(()=>{refreshOcclusion();wake();});
  resizeObserver.observe(document.documentElement);
  for(const el of document.querySelectorAll('main, [data-slot="session-timeline-scroll"], [data-slot="session-review"]'))resizeObserver.observe(el);
  on(document,'focusin',event=>{
    const composer=event.target instanceof Element?event.target.closest(COMPOSER):null;
    if(!composer)return;
    if(scene.active)finishScene();
    if(boot.active)finishIntro();
    for(const [el,job] of builds)if(!job.ghost&&el.contains(event.target))finishBuild(el,'interrupt');
    const state=composerStates.get(composer);if(state?.closed)setComposerClosed(state,false);
    promptRequested=true;
  },{passive:true});
  on(document,'input',event=>{
    const editor=event.target instanceof Element?event.target.closest(EDITOR):null;
    if(!editor||event.target.closest('.hx-root'))return;
    lastInteraction=now();setHudAwake(false);editRevision++;promptRequested=true;
    const state=composerStates.get(editor.closest(COMPOSER));
    if(state?.retiring)finishBuild(state.shell,'interrupt');
    if(state?.closed)setComposerClosed(state,false);
    if(o.typing===false)return;
    const t=now();if(t-lastTyping<(quality==='low'?120:55))return;lastTyping=t;
    const r=bounds(editor);if(!r)return;
    record('prompt:typing',r);
    if(motion==='reduced')flash(editor.closest(COMPOSER));
    else burst(r,'typing',point(editor));
  },{passive:true});
  on(document,'selectionchange',()=>{const selection=getSelection();if(selection&&!selection.isCollapsed)clearGlyphs();},{passive:true});
  // Submission intent is not a submission event. Only a new native user-message
  // confirms it, so IME, suggestion selection, Shift+Enter and stop remain native.
  on(document,'keydown',event=>{
    if(scene.active&&scene.kind==='overload'){finishScene();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();return;}}
    if(boot.active&&(event.code==='Space'||event.key===' ')&&!event.isComposing&&!(event.target instanceof Element&&event.target.closest('input,textarea,[contenteditable]'))){event.preventDefault();event.stopPropagation();finishIntro();return;}
    if(boot.active)finishIntro();
    lastInteraction=now();if(!event.target?.closest?.('#hx-nano-hud'))setHudAwake(false);
    clearGlyphs();
    // An intentional interaction always wins over visual construction.
    for(const el of builds.keys())if(!builds.get(el).ghost&&el.contains(event.target))finishBuild(el,'interrupt');
    if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229&&event.target instanceof Element&&event.target.closest(EDITOR))submitIntent={time:now(),revision:editRevision};
  },{capture:true});
  on(document,'submit',event=>{if(event.target instanceof Element&&event.target.matches(COMPOSER))submitIntent={time:now(),revision:editRevision};},{capture:true,passive:true});
  on(document,'pointerdown',event=>{
    if(event.button!==0)return;
    if(scene.active&&scene.kind==='overload')return;
    clearGlyphs();
    if(boot.active)finishIntro();
    if(event.target instanceof Element&&event.target.closest(OWNED))return;
    lastInteraction=now();setHudAwake(false);
    for(const [el,job] of builds)if(!job.ghost&&el.contains(event.target))finishBuild(el,'interrupt');
    const button=event.target instanceof Element?event.target.closest('button, [role="menuitem"], [role="tab"]'):null;
    if(!button) {
      const interactive=event.target instanceof Element&&event.target.closest(`a,input,textarea,select,[contenteditable],[role="textbox"],${MARKDOWN},${CODE},${USER},${TOOL},${PORTAL},.hx-root`);
      if(!interactive)ripple(event.clientX,event.clientY);
      return;
    }
    if(button.disabled)return;
    if(button.matches('[data-action="composer-submit"], [data-action="composer-alternate-delivery"]'))submitIntent={time:now(),revision:editRevision};
    else if(!button.closest(COMPOSER))submitIntent=null;
    if(motion!=='full')return;
    const r=bounds(button);if(r)burst(r,'click',{x:event.clientX,y:event.clientY});
  },{passive:true,capture:true});
  on(window,'resize',resize,{passive:true});
  on(window,'pointermove',event=>{pointer.x=event.clientX;pointer.y=event.clientY;},{passive:true});
  on(window,'pointerleave',()=>{pointer.x=pointer.y=-1000;pointer.overCore=false;},{passive:true});
  on(window,'scroll',()=>{clearGlyphs();finishAll();for(const [el,state]of portals){const r=bounds(el);if(r)state.rect=r;}refreshOcclusion();},{passive:true,capture:true});
  on(motionQuery,'change',updateMotion);
  on(document,'visibilitychange',()=>{
    if(document.hidden){finishScene();finishIntro();finishAll();clearGlyphs();setHudAwake(false);cancelAnimationFrame(raf);raf=0;clearMaterial();sheets.length=transfers.length=ripples.length=recycling.length=bridges.length=pulses.length=surfaceWaves.length=localEffects.length=0;signals.clear();reservoir.outstanding=0;ctx.clearRect(0,0,width,height);bg.clearRect(0,0,width,height);}
    else {collect(document.body);scheduleFlush();wake();}
  });
  const diagnostics={getStats:()=>({
    name:'Nano Tech',core:'Tek',quality,motion,assembly:o.assembly!==false,
    intro:{active:boot.active,progress:boot.progress,scale:reservoir.introScale},
    hud:{enabled:o.hud!==false,awake:hud?.dataset.awake==='true',tab:telemetry.tab,demo:telemetry.demo,cycles:telemetry.cycles,target:telemetry.target,shown:telemetry.shown,until:telemetry.until,nextAt:telemetry.nextAt,...telemetrySnapshot()},
    interaction:{clicks:telemetry.clicks,doubleClicks:telemetry.doubleClicks,hover:pointer.overCore,pulses:pulses.length,fieldCells:fieldCells.length,waveReach:Math.max(0,...ripples.map(w=>w.radius)),surfaceWaves:surfaceWaves.length,waveOrigins:surfaceWaves.map(w=>({x:w.x,y:w.y,z:w.z})),crestNodes:projected.filter(v=>v.crest>.15).length,backCrestNodes:projected.filter(v=>v.crest>.15&&v.z<-.1).length},
    overload:{enabled:o.overload!==false,heat:overload.heat,level:Math.min(3,Math.floor(overload.heat*4)),phase:overload.phase,threshold:overload.threshold,detonations:overload.detonations,tint:overload.tint},
     cinematic:{active:scene.active,kind:scene.kind,progress:scene.progress,reveal:scene.reveal,debris:scene.fragments.length,surfaces:scene.surfaces.size,surfaceHits:scene.hitCount,fragmentsStarted:scene.fragments.filter(f=>scene.progress>=f.delay).length},
    flights:{outbound:particles.filter(p=>p.phase==='outbound'||p.phase==='waiting').length,returning:particles.filter(p=>p.phase==='return').length,returned:flightsReturned,sample:particles.filter(p=>p.phase!=='bound').slice(0,4).map(p=>({id:p.id,node:p.loan,phase:p.phase,detached:p.detached,from:{x:p.sx,y:p.sy},to:{x:p.tx,y:p.ty},at:{x:p.x,y:p.y},returning:p.phase==='return'}))},
     material:{core:dust.filter(p=>!p.loan?.detached).length,renderedCore:renderedCoreNodes,reserved:particles.filter(p=>!p.detached).length,detached:particles.filter(p=>p.detached).length,bound:particles.filter(p=>p.phase==='bound'&&!!p.owner).length,owned:materialOwners.size,duplicates:particles.length-new Set(particles.map(p=>p.loan)).size,brokenLinks:particles.filter(p=>dust[p.loan]?.loan!==p).length,cancelled:materialCancelled,lastReturn:lastMaterialReturn,recentReturns:recentMaterialReturns.map(r=>({...r})),leases:particles.slice(0,24).map(p=>({id:p.id,node:p.loan,phase:p.phase,owner:p.owner?.id||null,at:{x:p.x,y:p.y},target:{x:p.tx,y:p.ty},attach:p.owner&&{x:p.owner.rect.x+(p.attachX??0)*p.owner.rect.w,y:p.owner.rect.y+(p.attachY??0)*p.owner.rect.h}})),transitLimit,flow,assemblyDuration:ASSEMBLY_MS},
    limit:profile.max,particles:particles.length,sheets:sheets.length,portals:portals.size,streaming:streams.size,runningTools,pending:!!flushTimer,frames:framesDrawn,builds:builds.size,buildProgress:[...builds.values()].map(job=>({closing:!!job.closing,progress:job.progress,duration:ASSEMBLY_MS,fromRight:job.fromRight})),ghosts:ghostHost.children.length,queued:transfers.length,bridges:bridges.length,ripples:ripples.length,recycling:recycling.length,maxHop:flightLimit(),longestHop,transfersLaunched,
    prompt:{enabled:corePromptEnabled(),open:[...composerStates.values()].filter(state=>!state.closed).length,retiring:[...composerStates.values()].some(state=>state.retiring)},
    reservoir:{nodes:dust.length,departures:reservoir.departures,returns:reservoir.returns,recycled:reservoir.recycled,outstanding:reservoir.outstanding,scale:reservoir.scale,materialScale:reservoir.materialScale,minScale:MIN_SCALE,layoutScale:reservoir.layoutScale,radius:reservoir.rx*reservoir.scale,mode:reservoir.mode,shape:reservoir.shape,morph:reservoir.morphProgress,maxNodeRadius:Math.max(0,...dust.map(p=>Math.hypot(p.hx,p.hy,p.hz))),travel:reservoir.travel,energy:reservoir.energy,x:reservoir.x,y:reservoir.y,goalX:reservoir.goalX,goalY:reservoir.goalY,homeX:reservoir.homeX,homeY:reservoir.homeY,clearance:clearance(reservoir.x,reservoir.y,reservoir.rx*reservoir.scale)},events:{...counts},profile:{...profile}
  })};
  diagnostics.getMaterialStats=()=>({forms:Object.keys(dust[0]?.forms||{}),shape:reservoir.shape,pose:dust.slice(0,3).map(p=>[p.hx,p.hy,p.hz]),glyphs:glyphJobs.length,glyphsFormed,highlights:(textHighlight?.size||0)+glyphBlends.reduce((n,b)=>n+(b.highlight?.size||0),0),returnClouds:0,counterParticles:telemetry.points.length,counterFontSize:46,humanVolume:dust.filter(p=>p.forms.human.part==='torso'&&Math.abs(p.forms.human.z)>.065).length,humanParts:[...new Set(dust.map(p=>p.forms.human.part))],brands:brandClouds.size,brandPoints:[...brandClouds.values()].reduce((count,cloud)=>count+cloud.points.length,0),introDuration:boot.duration,particleOnly:true});
  window.__hxNano=diagnostics;
  const initial=document.querySelector(COMPOSER);
  if(initial&&o.transitions!==false)flash(initial);
  startIntro();
  function cleanup() {
    if(disposed)return;disposed=true;
    cancelAnimationFrame(raf);clearTimeout(flushTimer);observer.disconnect();resizeObserver.disconnect();
    finishScene();finishIntro();
    finishAll('cleanup');for(const id of buildTimers)clearTimeout(id);buildTimers.clear();
    cleanups.forEach(fn=>fn());for(const a of animations)a.cancel();animations.clear();
     candidates.clear();dirtyStreams.clear();portals.clear();streams.clear();clearMaterial();sheets.length=dust.length=transfers.length=ripples.length=recycling.length=localEffects.length=0;occluders=[];projected=[];
    for(const state of composerStates.values())restoreComposer(state);composerStates.clear();assemblyShells.clear();signals.clear();bridges.length=0;
    clearGlyphs();glyphCache.clear();
    if(textHighlight&&CSS.highlights.get('hx-nano-synthesis')===textHighlight){CSS.highlights.delete('hx-nano-synthesis');if(previousHighlight)CSS.highlights.set('hx-nano-synthesis',previousHighlight);}
    for(const blend of glyphBlends)if(blend.highlight&&CSS.highlights.get(blend.name)===blend.highlight){CSS.highlights.delete(blend.name);if(blend.previous)CSS.highlights.set(blend.name,blend.previous);}
    for(const [el,cloud] of brandClouds)attribute(el,'data-hx-nano-cloud',cloud.marker);brandClouds.clear();
    coreControl?.remove();hud?.remove();host.remove();fieldCanvas.width=ambient.width=canvas.width=glow.width=grid.width=glyphAtlas.width=backdrop.width=0;
    fieldCells.length=pulses.length=surfaceWaves.length=telemetry.points.length=0;
    if(window.__hxNano===diagnostics)delete window.__hxNano;
    bus?.clear(owner);
    if(root.getAttribute('data-hx-theme')==='nano')for(const attr of ['data-hx-theme','data-hx-nano-quality','data-hx-nano-motion','data-hx-nano-brand','data-hx-nano-core','data-hx-nano-boot','data-hx-nano-scene'])root.removeAttribute(attr);
  }
  on(window,'pagehide',cleanup,{once:true});
  return cleanup;
})
