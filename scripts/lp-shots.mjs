// LP の画面の写真を撮る（見本データ）。使い方：npm run fonts のあと、npm run dev を動かしたまま、node scripts/lp-shots.mjs
// 先に日本語フォント（Noto Sans JP）を入れる（terra-common rules/日本語フォントのルール）。出力は /tmp/lpshots/*.png
// Playwright が要る（このリポジトリの依存には入れていない）
import { chromium } from './ja-fonts/playwright.mjs';
const OUT=process.env.OUT||'/tmp/lpshots/';
import { mkdirSync } from 'node:fs'; mkdirSync(OUT,{recursive:true});
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ja-JP',hasTouch:true,isMobile:true,acceptDownloads:true});
const p=await ctx.newPage();
p.on('dialog',d=>d.accept());
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/',{waitUntil:'networkidle'});
// 数字も日本語フォントでそろえる（この環境の system-ui は、数字だけ Inter になることがある）
await p.addStyleTag({content:'#sub-banner{display:none!important} *{font-family:"Noto Sans JP",sans-serif!important}'});
await p.evaluate(()=>{navigator.share=undefined;navigator.canShare=undefined;});
await p.waitForTimeout(800);
const shot=async n=>{await p.waitForTimeout(600);await p.screenshot({path:OUT+n+'.png'});console.log('shot',n);};
const tap=async s=>{await p.locator(s).first().click();await p.waitForTimeout(250);};
await tap('#menu-btn');
const add=async(list,vals)=>{for(const v of vals){const s=p.locator(`.menu-section[data-list="${list}"]`);await s.locator('input').fill(v);await s.locator('.inline-add button').click();await p.waitForTimeout(150);}};
await add('company',['見本林業']);
await add('truck',['岩手100あ1234','岩手100い5678','岩手800う9012']);
await add('site',['見本の山 北区','見本の山 南区']);
await add('destination',['見本製材所','見本合板工場']);
// 3台目を休みに
const tr=p.locator('.menu-section[data-list="truck"] .chip-list > *').nth(2);
await tr.locator('button').first().click(); await p.waitForTimeout(300);
await p.locator('.menu-section[data-list="truck"]').scrollIntoViewIfNeeded();
await p.locator('#drawer').evaluate(d=>{const s=d.querySelector('.menu-section[data-list="truck"]');s.scrollIntoView({block:'start'});d.querySelector('.menu-section').parentElement;const sc=s.closest('.scroll')||d;sc.scrollTop-=20;});
await shot('menu-fleet');
await p.evaluate(()=>document.querySelector('#drawer-close').click()); await p.waitForTimeout(400);
// setup
await p.fill('#in-species','スギ'); await p.fill('#in-length','4');
for(let i=0;i<2;i++) await tap('.picker-btn[data-dia="max"][data-dir="1"]');
await p.selectOption('#in-truck','岩手100あ1234');
await p.selectOption('#in-site','見本の山 北区');
await p.selectOption('#in-destination','見本製材所');
await p.selectOption('#in-own','見本林業');
await tap('#save-preset-btn');
await p.evaluate(()=>document.querySelector('#screen-setup .scroll').scrollTop=0);
await shot('setup');
await tap('#start-btn');
await shot('start-confirm');
await tap('#start-yes');
await p.waitForTimeout(500);
const seq=[20,22,18,24,22,20,26,16,22,24,20,28,22,18,30,20,24,22,26,20,14,22,24,32,20,18,22,24,20,26];
for(const d of seq){await p.locator(`.dia-card[data-d="${d}"]`).click();await p.waitForTimeout(90);}
await p.locator('.dia-card[data-d="34"]').click(); await p.waitForTimeout(200);
await tap('#undo-btn');
await p.locator('.dia-card[data-d="20"]').click();
await p.waitForTimeout(1200);
await shot('measure');
await tap('#export-btn');
await shot('output');
await p.locator('#dlg-output .scroll, #dlg-output').first().evaluate(e=>e.scrollTop=400).catch(()=>{});
await shot('output2');
await tap('#output-paper');
await p.waitForTimeout(800);
await shot('paper');
await tap('#paper-close');
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null), tap('#output-yes')]);
await p.waitForTimeout(1500);
await shot('after-output');
// 2便目
await p.selectOption('#in-truck','岩手100い5678');
await tap('#start-btn'); await tap('#start-yes');
for(const d of [18,20,22,20,24,22,26,20,22,18,24,20,22,28]){await p.locator(`.dia-card[data-d="${d}"]`).click();await p.waitForTimeout(80);}
await tap('#export-btn'); await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null), tap('#output-yes')]);
await p.waitForTimeout(1200);
await tap('#menu-btn'); await tap('#open-history');
await shot('history');
await tap('#history-close').catch(()=>{});
await p.keyboard.press('Escape').catch(()=>{});
await p.waitForTimeout(400);
// 手書き伝票
if(!(await p.locator('#drawer').isVisible())) await tap('#menu-btn');
await tap('#open-slip');
await shot('slip');
await p.selectOption('#slip-owner',{index:1}).catch(()=>{});
await p.selectOption('#slip-truck',{index:1}).catch(()=>{});
await p.fill('#slip-length','4').catch(()=>{});
await shot('slip2');
await tap('#slip-close');
await p.keyboard.press('Escape').catch(()=>{});
await p.waitForTimeout(400);
// 便（複数の材）
if(!(await p.locator('#drawer').isVisible())) await tap('#menu-btn');
await p.evaluate(()=>{const c=document.querySelector('#lots-enabled');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));});
await p.evaluate(()=>document.querySelector('#drawer-close').click()); await p.waitForTimeout(400);
await p.fill('#in-species','スギ');
await tap('#start-btn'); await tap('#start-yes');
for(const d of [20,22,24,22,20,26,22,24]){await p.locator(`.dia-card[data-d="${d}"]`).click();await p.waitForTimeout(80);}
await tap('.lot-add');
await shot('lot-dialog');
await p.fill('#lot-species','ヒノキ'); await p.fill('#lot-length','3');
await tap('#lot-ok');
for(const d of [16,18,20,18,22,16,18]){await p.locator(`.dia-card[data-d="${d}"]`).click();await p.waitForTimeout(80);}
await p.waitForTimeout(1200);
await shot('lots');
// ベトナム語（データにかなを入れない。かながあると、lang=vi のページでは見張りが止める）
await tap('#menu-btn-2');
await p.evaluate(()=>{const c=document.querySelector('#lots-enabled');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});
await p.selectOption('#sel-language','vi');
await p.evaluate(()=>document.querySelector('#go-home').click()); await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelector('#home-yes')?.click()); await p.waitForTimeout(600);
await p.evaluate(()=>document.querySelector('#drawer-close').click()); await p.waitForTimeout(300);
await p.fill('#in-species','Sugi');
for(const s of ['#in-truck','#in-site','#in-destination','#in-own']) await p.selectOption(s,{index:1}).catch(()=>{});
await tap('#start-btn'); await tap('#start-yes');
for(const d of [18,20,22,20,24,22,26,20,22,18,24,20,22,16]){await p.locator(`.dia-card[data-d="${d}"]`).click();await p.waitForTimeout(80);}
await p.waitForTimeout(1200);
// 画面の外に隠れているメニュー（車番に「あ」などのかなが入る）は、写らないので閉じたまま非表示にする
await p.addStyleTag({content:'#drawer,#drawer-scrim{display:none!important}'});
await shot('vi');
await p.selectOption('#sel-language','ja').catch(()=>{});
await b.close();})();
