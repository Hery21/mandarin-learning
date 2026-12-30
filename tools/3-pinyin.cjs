const fs=require('fs');const {pinyin}=require('pinyin-pro');const d=JSON.parse(fs.readFileSync('clips.json'));const seg=new Intl.Segmenter('zh',{granularity:'word'});
const words=t=>{const r=pinyin(t,{type:'array'});const o=[];for(const {segment} of seg.segment(t)){const p=r.splice(0,[...segment].length);if(/\p{Script=Han}/u.test(segment))o.push([segment,p.join(' ')]);else if(segment.trim()){if(o.length&&/^[，。？！、…]/.test(segment))o.at(-1)[0]+=segment;else o.push([segment,''])}}return o};
const META={220:['EP220: Meeting online friends in real life',13],212:['EP212: We asked each other deep questions',21]};
const urls=fs.readFileSync('dashu.xml','utf8').match(/https:\/\/anchor\.fm\/s\/88ca316c\/podcast\/play[^"]*/g);
let s=`// Made by the scripts in tools/ from two stretches of the podcast Dashu Mandarin (大叔中文), whose words these are.
// A machine wrote them down: expect mistakes. Lines on which two programs did not agree have sure: false.
// Clips follow each other without a gap. A line is { at: seconds, words: [characters, pinyin], sure }.
export const RECORDINGS = {\n`;
for(const n of [220,212]){s+=`  "dashu-${n}": {\n    title: ${JSON.stringify(META[n][0])},\n    url: ${JSON.stringify(urls[META[n][1]-1])},\n    clips: [\n`;for(const c of d[n]){s+=`      {\n        from: ${c.from},\n        to: ${c.to},\n        lines: [\n`;for(const l of c.lines)s+=`          { at: ${l.at}, words: ${JSON.stringify(words(l.text))}${l.sure?'':', sure: false'} },\n`;s+='        ],\n      },\n'}s+='    ],\n  },\n'}
fs.writeFileSync('recordings.js',s+'};\n');
