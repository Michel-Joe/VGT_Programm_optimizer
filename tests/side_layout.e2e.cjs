// Isolated browser, server and database: node tests/side_layout.e2e.cjs
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const runtime=path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies');
const {chromium} = require(process.env.VGT_TEST_PLAYWRIGHT||path.join(runtime,'node','node_modules','playwright'));

(async()=>{
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vgt-side-layout-'));
  const server=spawn(process.env.VGT_TEST_PYTHON||path.join(runtime,'python','python.exe'),
    ['app.py','--no-browser','--port','0','--db',path.join(temporary,'qa.sqlite3')],{cwd:path.resolve(__dirname,'..'),stdio:['ignore','pipe','pipe']});
  const url=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Testserver nicht gestartet')),10000);
    server.stdout.once('data',data=>{clearTimeout(timer);const found=String(data).match(/http:\/\/127\.0\.0\.1:\d+/);found?resolve(found[0]):reject(new Error(String(data)));});
    server.once('error',reject);
  });
  const browser=await chromium.launch({headless:true,executablePath:process.env.VGT_TEST_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
    page.on('pageerror',error=>console.error('PAGE ERROR:',error.message));
    await page.goto(url);
    await page.locator('article.exercise-card').first().locator('[data-do="side-after"]').click();
    assert.equal(await page.locator('#editor [data-form="side"] .side-step-edit').count(),4);
    for(const [index,text] of ['Landung','Hände auf Oberschenkel','Rolle vorwärts','Position halten'].entries())
      await page.locator('#editor .side-step-edit').nth(index).locator('.side-text').fill(text);
    await page.locator('#editor .side-step-edit').first().locator('.side-station').selectOption('side1');
    await page.locator('#editor button[type="submit"]').click();
    await page.locator('.side-compact').filter({hasText:'Abgang / Nebenposten'}).first().locator('summary').click();
    for(const text of ['Landung','Hände auf Oberschenkel','Rolle vorwärts','Position halten'])
      assert.match(await page.locator('.side-compact').filter({hasText:'Abgang / Nebenposten'}).first().innerText(),new RegExp(text));
    await page.locator('.side-compact').filter({hasText:'Abgang / Nebenposten'}).first().locator('[data-do="edit-side"]').click();
    await page.locator('#editor .side-step-edit').first().locator('.side-place-input').check();
    assert.match(await page.locator('#editor .side-step-edit').first().locator('.side-position-warning').innerText(),/bestehende Positionspunkte werden ersetzt/);
    await page.locator('#editor button[type="submit"]').click();
    await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('Lokal gespeichert'));
    const withPositions=(await (await page.request.get(url+'/api/project')).json()).project;
    assert.ok(withPositions.people.every(person=>person.frames.some(frame=>frame.beat===8&&frame.x===9&&frame.y===10.5)));
    await page.screenshot({path:'tmp/side-overview-qa.png',fullPage:true});
    await page.locator('[data-do="tab"][data-id="setup"]').click();
    await page.locator('[data-do="toggle-layout"]').click();
    await page.locator('.station-list-row [data-do="select-station"]').nth(0).click();
    await page.locator('.station-list-row [data-do="select-station"]').nth(1).click({modifiers:['Shift']});
    assert.match(await page.locator('.layout-align-tools').innerText(),/2 gewählt/);
    await page.locator('[data-do="align-horizontal"]').click();
    await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('Lokal gespeichert'));
    const before=(await (await page.request.get(url+'/api/project')).json()).project;
    assert.equal(before.stations[0].y,before.stations[1].y);
    const box=await page.locator('.stage-station[data-id="b1"]').boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(box.x+box.width/2+40,box.y+box.height/2+40,{steps:8});await page.mouse.up();
    await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('Lokal gespeichert'));
    const after=(await (await page.request.get(url+'/api/project')).json()).project;
    assert.ok(Math.abs((after.stations[1].x-after.stations[0].x)-(before.stations[1].x-before.stations[0].x))<1e-8);
    assert.ok(after.stations[0].x>before.stations[0].x);
    await page.locator('#stage').scrollIntoViewIfNeeded();
    const points=await page.evaluate(()=>['b3','b4'].map(id=>{const node=document.querySelector(`.stage-station[data-id="${id}"]`);const point=new DOMPoint(0,0).matrixTransform(node.getScreenCTM());return {x:point.x,y:point.y};}));
    await page.mouse.move(points[0].x-45,points[0].y-82);await page.mouse.down();
    await page.mouse.move(points[1].x+45,points[1].y+82,{steps:12});await page.mouse.up();
    assert.match(await page.locator('.layout-align-tools').innerText(),/2 gewählt/);
    await page.screenshot({path:'tmp/side-layout-qa.png',fullPage:true});
    await page.locator('.station-list-row').filter({hasText:'Nebenposten'}).locator('[data-do="delete-station"]').click();
    await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('Lokal gespeichert'));
    const withoutStation=(await (await page.request.get(url+'/api/project')).json()).project;
    const savedSide=withoutStation.actions.find(action=>action.title==='Abgang / Nebenposten');
    assert.equal(savedSide.cues[0].station_id,'');assert.equal(savedSide.cues[0].text,'Landung');
    console.log('Browser QA: vier Schritte, bewusste Positionssetzung, kompakte Ansicht, Mehrfachauswahl, Ausrichten, Gruppenziehen und Referenzbereinigung erfolgreich.');
  }finally{await browser.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
