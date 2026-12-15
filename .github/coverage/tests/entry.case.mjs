import { test } from 'node:test';
import a from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levels } from '../../../src/levels.ts';
import { loadProgress,restoreGame,saveProgress,saveKey } from '../../../src/storage.ts';
const solutions=JSON.parse(readFileSync(new URL('../../../src/replays.json',import.meta.url),'utf8'));
const pick=(t,k,value)=>{const p=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});t.after(()=>p?Object.defineProperty(globalThis,k,p):delete globalThis[k]);};

test('saves reject invalid levels and moves and tolerate unavailable persistence',t=>{
 let value=JSON.stringify({level:1,completed:[0],moves:solutions[1].slice(0,1)}),fail=false;
 pick(t,'localStorage',{getItem:k=>{a.equal(k,saveKey);return value;},setItem:(k,v)=>{a.equal(k,saveKey);if(fail)throw Error('denied');value=v;}});
 const good=loadProgress();a.equal(good.level,1);a.equal(restoreGame(good).turns,1);
 for(const p of [{...good,level:9},{...good,completed:[-1]},{...good,moves:['X']}]){
  value=JSON.stringify(p);a.deepEqual(loadProgress(),{level:0,completed:[],moves:[]});
 }
 // No persisted save uses the same safe entry as a rejected payload.
 value=null;a.deepEqual(loadProgress(),{level:0,completed:[],moves:[]});

 value='{';a.equal(loadProgress().level,0);
 a.equal(saveProgress(good),true);a.deepEqual(loadProgress(),good);
 fail=true;a.equal(saveProgress(good),false);
});
test('the puzzle UI plays a full solution, supports undo and saves chapter navigation',async t=>{
 class El{
  constructor(id){this.id=id;this.listeners=new Map();this.hidden=false;this.textContent='';this.innerHTML='';this.dataset={};this.style={setProperty(){}};}
  addEventListener(k,f){this.listeners.set(k,f);}
  emit(k,v){this.listeners.get(k)?.(v);}
  click(){this.emit('click',{});}
  closest(q){return q==='button'?this:null;}
 }
 const ids='chapter title turns board progress rules message completion win-copy next hint undo restart'.split(' ');
 const nodes=new Map(ids.map(k=>[k,new El(k)])),el=k=>{a.ok(nodes.has(k),k);return nodes.get(k);};
 const win=new El('win'),root=new El('app'),nav=new El('nav');
 let written={level:0,completed:[],moves:[]},blocked=false;
 pick(t,'document',{querySelector:q=>q==='#app'?root:q==='nav'?nav:null,getElementById:el});
 pick(t,'window',win);pick(t,'HTMLButtonElement',El);
 pick(t,'localStorage',{getItem:()=>JSON.stringify(written),setItem:(k,v)=>{a.equal(k,saveKey);if(blocked)throw Error('denied');written=JSON.parse(v);}});
 const press=(key,target=win,mods={})=>{let prevent=false;win.emit('keydown',{key,target,...mods,preventDefault(){prevent=true;}});return prevent;};
 const delegated=(k,v)=>{const btn=new El('test');btn.dataset[k]=v;root.emit('click',{target:btn});};
 await import('../../../src/main.ts');
 a.equal(el('title').textContent,levels[0].title);
 a.match(el('board').innerHTML,/role="gridcell"/);
 a.equal((nav.innerHTML.match(/data-level=/g)||[]).length,9);
 a.equal(el('undo').disabled,true);
 const initial=JSON.stringify(written);
 a.equal(press('z'),true);
 a.equal(JSON.stringify(written),initial);
 el('hint').click();a.equal(el('message').textContent,levels[0].hint);
 a.equal(press(' ',el('hint')),false);a.equal(press('r',win,{ctrlKey:true}),false);
 blocked=true;delegated('dir','.');a.match(el('message').textContent,/could not save/);
 blocked=false;press('z');a.equal(el('turns').textContent,'0 turns');
 const arrows={U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight','.':' '};
 for(const d of solutions[0])a.equal(press(arrows[d]),true);
 a.equal(el('completion').hidden,false);a.deepEqual(written.completed,[0]);
 const turns=el('turns').textContent;
 a.equal(press('ArrowUp'),true);
 a.equal(el('turns').textContent,turns);
 el('undo').click();a.equal(el('completion').hidden,true);
 press(arrows[solutions[0].at(-1)]);a.equal(el('completion').hidden,false);
 el('next').click();a.equal(written.level,1);a.deepEqual(written.moves,[]);
 delegated('level','8');a.equal(el('title').textContent,levels[8].title);
 el('next').click();a.equal(written.level,0);
 press(' ');press('r');a.deepEqual(written.moves,[]);
 // Complete the full campaign via the UI, including a replay of the already-completed first garden.
 for(let i=0;i<solutions.length;i++){
  delegated('level',String(i));
  for(const d of solutions[i])press(arrows[d]);
  a.equal(el('completion').hidden,false,levels[i].title);
 }
 a.deepEqual(written.completed,[0,1,2,3,4,5,6,7,8]);
 a.match(el('win-copy').textContent,/All nine lights are awake/);
 a.equal(press('r',win,{metaKey:true}),false);
 a.equal(press('z',win,{altKey:true}),false);
 const unchanged=JSON.stringify(written);
 a.equal(press('x'),false);
 a.equal(JSON.stringify(written),unchanged);

 delegated('level','5');
 for(let i=0;i<8;i++)press('ArrowRight');
 a.match(el('message').textContent,/No YOU remains/);
 a.equal(el('completion').hidden,true);
 press('z');
 a.doesNotMatch(el('message').textContent,/No YOU remains/);
 a.match(el('board').innerHTML,/controlled/);
});
