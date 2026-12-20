import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeScenes} from '../src/story.js';
import {defaults,voiceLine} from '../src/studio.js';
import {shotOptions} from '../src/stage.js';

const story=(lines,settings)=>analyzeScenes(lines.map(line=>({duration:3,...(typeof line==='string'?{text:line}:line)})),settings);

test('first-person encounter keeps the other participant as the next subject',()=>{
 const a=story(['I walked up to him and asked, "Hey, are you lost?"','He slowly turned toward me.','He had no username.']);
 assert.equal(a.events[1][0].actor,'other');
 assert.equal(a.events[1][0].target,'lead');
 assert.equal(a.events[2][0].actor,'other');
});

test('named speakers keep words, voice, listener and staging separate',()=>{
 const text='Maya: Run to the forest!';
 const a=story(['Leo: Hello!',text],{aliases:['Maya','Leo']});
 assert.equal(a.plan[1].location,'road');
 assert.deepEqual(a.events[1].map(e=>e.action),['talk','look']);
 const line=voiceLine({text},a.actions[1].tracks,a.expressions[1],defaults,a.plan[1]);
 assert.equal(line.text,text);
 assert.equal(line.synthesis.spoken,'Run to the forest!');
 assert.equal(line.synthesis.voice,defaults.cast[0].voice);
});

test('ball passes transfer ownership and the receiver drops it at the same location',()=>{
 const a=story(['Maya carries a basketball at the park.','She passes it to Leo.','He drops it.'],{aliases:['Maya','Leo']});
 assert.deepEqual(a.plan.map(p=>p.owner),['lead','other',null]);
 assert.equal(a.actions[1].cues.at(-1).held,1);
 assert.equal(a.actions[2].cues[0].held,1);
 assert.ok(a.actions[2].cues.at(-1).rest);
 assert.equal(a.plan[2].location,'park');
 assert.deepEqual(a.notes,[]);
});

test('environment continuity and matching transitions respect explicit settings',()=>{
 const a=story(['Blue opens the chest in the forest at night.','He walks.','The next morning Blue runs in the park.','Blue returns to the forest.']);
 assert.equal(a.plan[1].props[0].trigger,-2);
 assert.equal(a.plan[2].props.length,0);
 assert.equal(a.plan[3].props[0].type,'Chest');
 assert.equal(a.plan[1].lighting,'night');
 assert.equal(a.plan[2].lighting,'day');
 assert.equal(a.plan[1].outgoing,'Fade');
 assert.equal(shotOptions({},undefined,a.plan[2]).transition,'Fade');
 assert.equal(shotOptions({},{transition:'Cut'},a.plan[2]).transition,'Cut');
});

test('automatic conflict repair and manual beat preservation',()=>{
 const text='Blue passes a football to Red while Green kicks a ball.';
 const a=story([text]);
 assert.equal(a.events[0][1].action,'idle');
 assert.ok(a.notes.some(n=>n.message.includes('Conflicting')));
 const beats=[{weight:1,actors:{lead:{action:'pass',target:'other'},extra0:{action:'kick'}}}];
 const b=story([{text,beats}]);
 assert.equal(b.events[0][1].action,'kick');
 assert.ok(b.notes.some(n=>n.message.includes('same ball')));
});

test('drop repair, parallel and sequential action order, and validation',()=>{
 const a=story(['Blue drops the ball.','Blue waves while Red bows then Blue runs.',{text:'Blue waves.',follow:'extra2'}]);
 assert.deepEqual(a.events[0].map(e=>e.action),['carry','drop']);
 const [wave,bow,run]=a.events[1];
 assert.equal(wave.start,bow.start);
 assert.equal(run.start,wave.end);
 assert.ok(a.notes.some(n=>n.message.includes('off stage')));
});

test('emotion memory expires, overrides take precedence, classic mode stays available',()=>{
 const a=story(['Blue was scared.','Blue walked.','Blue waved.','Blue turned.',{text:'Red was scared.',expression:'happy'}]);
 assert.deepEqual(a.expressions,['scared','scared','scared','neutral','happy']);
 assert.equal(story(['Blue walked.'],{enabled:false}).cast,undefined);
});

test('speaker capacity and duplicate names warn rather than overwrite existing roles',()=>{
 const a=story(['Ava: Hello','Ben: Hi','Cal: Hello','Dan: Hi','Eli: Hi','Finn: Hi'],{aliases:['Ava','Ava']});
 assert.ok(a.warnings.length);
 assert.ok(a.notes.some(n=>n.message.includes('Finn')));
});
