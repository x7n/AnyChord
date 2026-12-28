import assert from "node:assert/strict";
import { chromium } from "playwright";
import { routeFixture } from "./quest-fixture.js";

const browser = await chromium.launch({channel:"chrome"});
try {
  for (const width of [360,1280]) {
    const page = await browser.newPage({viewport:{width,height:820},hasTouch:width===360});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const origin = await routeFixture(page);
    await page.goto(origin + "/quest-board.test.html");
    await page.waitForSelector(".qb-neck");
    for (const lang of ["zh","en"]) {
      await page.evaluate(async lang => {
        const { reviews } = await import("./quest-harmony-model.js");
        const check = (ok, name) => { if (!ok) throw Error(name); };
        const action = name => document.querySelector('[data-action="'+name+'"]').click();
        const finish = () => {
          const before = log.stopped;
          action("finish");
          check(log.finished && log.stopped > before,"finish stops playback");
        };
        const cells = () => [...document.querySelectorAll("[data-string]")];
        const pitch = c => [0,64,59,55,50,45,40][c.dataset.string]+Number(c.dataset.fret);
        const select = (key,val) => {
          const field = document.querySelector("[data-"+key+"]");
          field.value = val;
          field.dispatchEvent(new Event("change",{bubbles:true}));
        };
        localStorage.setItem("anychord-fret-limit", "20");
        for (const mode of ["light","all","explore","interval","octave","zone"]) {
          for (const level of [1,2,3]) {
            mount(mode,level,lang);
            check(document.documentElement.scrollWidth <= innerWidth,"page overflow");
            check(/翻转/.test(document.body.innerText) === (lang==="zh"),"language");
            if (mode === "explore") {
              check(cells().length===126,"full neck");
              for (const c of cells()) {
                c.click();
                check(log.notes.at(-1)[0]===pitch(c),"explore tuning");
              }
              check(!log.events.length,"explore scoring");
              finish();
              continue;
            }
            const jump = ["interval","octave"].includes(mode);
            for (const rule of jump ? ["exact"] : ["degree","exact"]) {
              mount(mode,level,lang);
              if (!jump) select("rule",rule);
              if (mode==="zone") select("zone","16");
              const n = log.notes.at(-1)[0];
              const matches = c => rule==="degree" ? (pitch(c)-n)%12===0 : pitch(c)===n;
              const count = cells().filter(matches).length;
              check(count >= (mode==="all" ? 2 : 1),"solvable");
              if (jump) {
                const start = cells().find(c=>c.dataset.state==="start");
                const d = Math.abs(pitch(start)-n);
                check(mode==="octave" ? d===12 : d>0 && d<=12,"interval");
              }
              const wrong = cells().find(c=>!matches(c));
              wrong.click();
              const played = log.notes.length;
              wrong.click();
              cells().find(matches).click();
              check(log.notes.length===played && log.notes.at(-1)[0]===pitch(wrong),"feedback blocks extra taps");
              action("ref");
              check(log.notes.at(-1)[0]===(jump ? pitch(cells().find(c=>c.dataset.state==="start")) : 60),"feedback reference");
              action("play");
              action("compare");
              check(log.notes.length===played+3 && log.notes.at(-2)[0]===n && log.notes.at(-1)[0]===pitch(wrong),"feedback target and selection");
              const stopped = log.stopped;
              action("stop");
              check(log.stopped===stopped+1,"stop during feedback");
              const retry = log.events[0];
              check(log.events.length===1 && !retry.correct && !retry.hinted,"first answer");
              action("flip");
              check(cells()[0].dataset.string==="6","flip");
              const targets=cells().filter(c=>c.dataset.state==="hit");
              check(targets.length===count && targets.every(matches),"reveal all positions");
              check(log.result&&!log.result[1],"miss settles");
              check(!document.querySelector('[data-action=next]'),"no manual step");
              mount(mode,level,lang,retry);
              check(log.notes.at(-1)[0]===n,"retry pitch");
              cells().find(matches).click();
              check(log.events[0].target===retry.target && log.events[0].correct,"retry target");
              if (mode === "all") {
                const history = [retry];
                const stage = () => reviews([...history,...log.events])[0].stage;
                check(stage()===0,"partial replay must stay due");
                cells().find(c=>!matches(c)).click();
                cells().filter(matches).forEach(c=>c.click());
                check(stage()===0,"missed round must stay due");
                history.push(...log.events);
                mount(mode,level,lang,retry);
                cells().filter(matches).forEach(c=>c.click());
                check(stage()===1,"one clean round earns one interval");
                history.push(...log.events);
                mount(mode,level,lang,retry);
                cells().find(matches).click();
                check(stage()===1,"incomplete round cannot advance");
                action("hint");
                cells().filter(matches).forEach(c=>c.click());
                check(stage()===0,"assisted round must stay due");
              }
              check(!document.querySelector("[data-rule],[data-zone],[data-action=next]"),"review stays on selected question");
              check(log.result,"settled");
            }
          }
        }
        const readout = () => document.querySelector(".qb-readout").textContent;
        for (const review of [false,true]) {
          for (const flipped of [false,true]) {
            for (const skip of [false,true]) {
              if (review) mount("all",3,lang,{target:"board1|exact|0|24|64|0|0"});
              else {
                mount("all",3,lang);
                const random = Math.random;
                Math.random = () => 0;
                select("rule","degree");
                Math.random = random;
              }
              if (flipped) action("flip");
              const matches = cells().filter(c => review ? pitch(c)===64 : pitch(c)%12===4);
              const fret = flipped ? 0 : 19;
              const string = flipped ? 1 : 5;
              const goal = matches.find(c => +c.dataset.string===string && +c.dataset.fret===fret);
              const extra = !review && matches.find(c => +c.dataset.string===1 && +c.dataset.fret===12);
              matches.filter(c => c!==goal && c!==extra).forEach(c => c.click());
              const scroll = document.querySelector(".qb-scroll");
              scroll.scrollLeft = flipped ? scroll.scrollWidth : 0;
              if (skip) action("skip");
              else cells().find(c => +c.dataset.string===string && +c.dataset.fret===(flipped ? 1 : 18)).click();
              const box = goal.getBoundingClientRect();
              const frame = scroll.getBoundingClientRect();
              check(box.left>=frame.left+48 && box.right<=frame.right+1,"unmatched E visible beyond tuning column");
              check(matches.every(c => c.dataset.state==="hit"),"all E positions stay lit");
              const place = (s,f) => lang==="zh" ? s+" 弦 "+f+" 品" : "String "+s+", fret "+f;
              check(readout().includes(place(string,fret)) && (!extra || readout().includes(place(1,12))),
                "readout lists every missing E");
              check(!readout().includes(place(4,14)),"readout excludes already found E4");
            }
          }
        }
        const octave = lang === "zh" ? "相邻八度" : "Octave";
        const openE = () => document.querySelector('[data-string="6"][data-fret="0"]').click();
        localStorage.removeItem("anychord-fret-limit");
        mount("explore", 2, lang);
        openE();
        check(readout().endsWith(lang === "zh" ? "4 弦 2 品" : "String 4, fret 2"), "open E2 teaches visible E3");
        localStorage.setItem("anychord-fret-limit", "20");
        mount("zone",3,lang,{target:"board1|exact|5|9|45|0|0"});
        document.querySelector('[data-string="6"][data-fret="5"]').click();
        check(readout().endsWith(lang === "zh" ? "4 弦 7 品" : "String 4, fret 7"), "A3 stays inside the review zone");
        mount("explore", 2, lang);
        openE();
        check(readout().includes(octave + " E3"), "explore teaches E2 to E3");
        for (const level of [2, 3]) {
          for (const hint of [false, true]) {
            mount("all", level, lang, {target:`board1|degree|0|${level === 2 ? 12 : 24}|40|0|0`});
            openE();
            action("flip");
            check(!readout().includes("E3") && !readout().includes("12"), "unaided E set hides fret 12");
            if (hint) {
              action("hint");
              check(readout().includes(octave + " E3"), "hint reveals E3");
            }
            cells().filter(c => pitch(c) % 12 === 4 && pitch(c) !== 40).forEach(c => c.click());
            check(readout().includes(octave), "completed set teaches octaves");
            check(log.result[1] === !hint, "only unaided sets are clean");
            check(log.events.slice(1).every(e => e.hinted === hint), "hint applies to remaining positions");
          }
        }
        mount("octave", 2, lang, {target:"board1|exact|0|12|40|4|2"});
        document.querySelector('[data-string="6"][data-fret="1"]').click();
        action("play");
        check(log.notes.at(-1)[0] === 40, "descending octave reveals E2");
        action("compare");
        check(log.notes.at(-1)[0] === 41, "comparison retains F2 after reveal");
        for (const target of ["", "board2|exact|0|5|64|0|0", "board1|degree|0|5|64|0|1",
          "board1|exact|0|5|41|0|0", "board1|exact|0|5|64|0|0|extra"]) {
          mount("light",1,lang,{target});
          check(!cells().length && !log.notes.length && !log.events.length,"no replacement question");
          check(document.body.innerText.includes(lang==="zh"?"失效":"unavailable"),"unavailable review");
          finish();
        }
        mount("interval",1,lang,{target:"board1|exact|0|5|59|3|0"});
        check(document.querySelector(".qb-prompt").textContent.includes(lang==="zh"?"大三度":"major third"),"G to B interval label");
        document.querySelector('[data-string="2"][data-fret="0"]').click();
        check(log.events[0].correct,"G to B");
        for (const rule of ["degree","exact"]) {
          mount("light",3,lang,{target:"board1|"+rule+"|0|24|64|0|0"});
          document.querySelector('[data-string="6"][data-fret="12"]').click();
          check(log.events[0].correct === (rule==="degree"),"octave matching");
          if (rule==="exact") check(/八度|octave/.test(document.querySelector(".qb-readout").textContent),"octave teaching");
        }
        mount("zone",2,lang);
        for (let i=0;i<=16;i++) {
          select("zone",String(i));
          check(cells().length===30 && cells().some(c=>pitch(c)===log.notes.at(-1)[0]),"zone");
        }
        mount("octave",3,lang,{target:"board1|exact|0|24|72|6|20"});
        const startCell = document.querySelector('[data-state=start]').getBoundingClientRect();
        check(startCell.left>48 && startCell.right<=innerWidth,"visible anchor");
        action("hint");
        const hintCell = document.querySelector('[data-state=hint]').getBoundingClientRect();
        check(hintCell.left>48 && hintCell.right<=innerWidth,"visible hint");
        mount("explore",3,lang);
      },lang);
      const last = page.locator('[data-string="6"][data-fret="20"]');
      if (width===360) await last.tap();
      else await last.click();
      assert.deepEqual(await page.evaluate(()=>log.notes.at(-1)),[60]);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("Board tests passed",width);
  }
} finally {
  await browser.close();
}
