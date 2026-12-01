import {bindLayout} from './layout.mjs';
import {aliases,groupedName} from './borrower-groups.mjs';
import {mergeLoans,ledger} from './loans-core.mjs';
import {readLoans,importLoans,loanSyncStatus} from './loans.mjs';
import {weatherSymbol,activeWarnings} from './weather-icons.mjs';
import {animateDashboard,initStudio,sheetEnter,sheetExit,numberPop,enhanceSelects,routeTransition} from './studio.mjs';
import{uuid,CENTS,LABELS,TYPES,BOXES,zero,clone,quantity,amount,replay,entries,saveEntry,limits,emptyState,validateState,mergeBackup,mergeWebData,money}from'./core.mjs';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 10 12 3l9 7M5 9v12h14V9M9 21v-8h6v8',cash:'M3 7h18v14H3zM3 7V4h15v3M16 12h5v5h-5z',memo:'M6 3h10l4 4v14H4V3zM8 9h7M8 13h8M8 17h5',sd:'M7 3h10l3 3v15H4V6zM8 3v5m4-5v5m4-5v5M8 13h8v5H8z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',arrow:'M5 12h14m-6-6 6 6-6 6',chevron:'m9 5 7 7-7 7',plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'m6 6 12 12M6 18 18 6',check:'m5 12 4 4L19 6',sun:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',cloud:'M6 18a4 4 0 0 1-1-8 6 6 0 0 1 12-1 4.5 4.5 0 1 1 1 9z',moon:'M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11',clock:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 7v6l4 2',watch:'M9 2h6M12 2v3M18 6l2-2M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16M12 10v5',settings:'M4 7h16M4 17h16M9 4v6m6 4v6',display:'M3 4h18v13H3zM8 21h8M12 17v4',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',upload:'M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5',sync:'M4 9a8 8 0 0 1 13-5l3 3m0-5v5h-5M20 15a8 8 0 0 1-13 5l-3-3m0 5v-5h5',bell:'M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 21h4',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',edit:'m4 16 12-12 4 4L8 20H4zM14 6l4 4',archive:'M3 4h18v5H3zM5 9v12h14V9M9 13h6',info:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 11v6M12 7v1',history:'M3 12a9 9 0 1 0 3-7M3 3v5h5M12 7v6l3 2',down:'M12 4v16m-6-6 6 6 6-6',up:'M12 20V4m-6 6 6-6 6 6',transfer:'M3 7h17l-4-4M21 17H4l4 4',more:'M5 12h.01M12 12h.01M19 12h.01'};
function icon(n){return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]||paths.grid}"/></svg>`;}
function appIcon(n){return icon(n);}
const navs=[['home','home','主頁'],['cash','cash','現金'],['memos','memo','備忘與借款'],['library','grid','程式庫']];
const KEY='personalos-web-v1';let S,broken=false;try{S=localStorage.getItem(KEY)?validateState(JSON.parse(localStorage.getItem(KEY))):emptyState();}catch(e){broken=true;S=emptyState();}
let cloud=null,route=location.hash.slice(1).split('?')[0]||'home',cashTab='record',box=1,memoFilter='active',memoScope='local',searches={},scrolls={},modalDirty=false,modalDraft='',lastActive=Date.now(),webBusy=false,weather=read('pos-weather',null),weatherError='',weatherLoading=false,stopState=read('pos-stopwatch',{start:0,elapsed:0,laps:[]}),wake=null;
if(route==='cards'){route='home';history.replaceState(null,'','#home');}
function read(k,d){try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}}
const UIKEY='pos-ui-v120';
const uiDefaults={quality:'auto',theme:'light',lightStart:'07:00',darkStart:'22:00',library:'sheet',animation:'playful',idle:3,sound:true,reminder:'22:30',private:false};
let U={...uiDefaults,...read(UIKEY,{})},meta=read('pos-memo-ui',{}),navState=read('pos-navigation',{}),undoMemo=null;
// Appearance-only upgrade; record stores and all other preferences remain intact.
if(U.design!=='spatial-r7'){U.design='spatial-r7';saveUI();}
searches=navState.searches||{};scrolls=navState.scrolls||{};cashTab=['record','inventory','history'].includes(navState.cashWorkspace)?navState.cashWorkspace:'record';box=navState.box??1;memoFilter=navState.memoFilter||'active';memoScope='cloud';
const APPS=[['cash','cash','現金管理'],['memos','memo','備忘與借款'],['loans','cash','借款紀錄'],['clock','clock','時鐘'],['stopwatch','watch','秒錶']];
function saveUI(){localStorage.setItem(UIKEY,JSON.stringify(U));}
let notesView=navState.notesView==='loans'?'loans':'memos';
function stashNav(){scrolls[document.body.dataset.page||route]=scrollY;localStorage.setItem('pos-navigation',JSON.stringify({searches,scrolls,cashWorkspace:cashTab,box,memoFilter,memoScope,notesView}));}
function memoKey(m,scope=memoScope){return scope+':'+m.id;}
function markRead(m,scope=memoScope){const k=memoKey(m,scope);meta[k]={...meta[k],read:true};localStorage.setItem('pos-memo-ui',JSON.stringify(meta));}
function night(){const t=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());return U.darkStart>U.lightStart?(t>=U.darkStart||t<U.lightStart):(t>=U.darkStart&&t<U.lightStart);}
function libraryOpen(){if(U.library==='page')return go('library');showSheet('程式庫',`<input id="app-filter" class="filter-input" placeholder="搜尋 App" aria-label="搜尋 App">${tools()}<div class="tools-grid">${APPS.filter(a=>['clock','stopwatch'].includes(a[0])).map(([r,i,n])=>`<button class="tool-card" data-tool="${i}" data-route="${r}"><span class="tool-icon">${appIcon(i)}</span><strong>${n}</strong></button>`).join('')}</div><div class="button-row">${button('settings','設定','settings')}${button('sync','自動同步','sync')}</div>`);$('#sheet').classList.add('library-sheet');$('#app-filter').oninput=e=>{$$('.tool-card',$('#sheet')).forEach(el=>el.hidden=!el.textContent.includes(e.target.value));};}
function uiSelect(k,label,opts){return `<label class="setting-row"><span>${label}</span><select data-ui="${k}">${opts.map(([v,n])=>`<option value="${v}" ${String(U[k])===String(v)?'selected':''}>${n}</option>`).join('')}</select></label>`;}

let audioContext=null;
function sound(){if(U.sound!==true&&U.sound!=='true')return;try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();if(audioContext.state!=='running')return;const t=audioContext.currentTime;[660,880].forEach((hz,i)=>{const o=audioContext.createOscillator(),g=audioContext.createGain();o.frequency.value=hz;o.connect(g);g.connect(audioContext.destination);g.gain.setValueAtTime(0,t+i*.1);g.gain.linearRampToValueAtTime(.065,t+i*.1+.015);g.gain.exponentialRampToValueAtTime(.001,t+i*.1+.26);o.start(t+i*.1);o.stop(t+i*.1+.3);});}catch{}}
async function completeMemo(m,scope){if(!m)return;const wasDone=!!m.done;const previous=memoScope;memoScope=scope;try{await changeMemo(m,{done:!m.done});undoMemo={id:m.id,scope,done:wasDone};render();toast(wasDone?'已恢復未完成':'已完成備忘');$('#toast').insertAdjacentHTML('beforeend','<button data-act="undo-memo" class="text-button">復原</button>');}finally{memoScope=previous;}}
function overlayDrafts(state){state.drafts??={};for(const k of Object.keys(localStorage).filter(k=>k.startsWith('pos-draft:'))){try{const v=JSON.parse(localStorage.getItem(k));if(v!==null)state.drafts[k.slice(10)]=v;else delete state.drafts[k.slice(10)];}catch{}}return state;}
S=overlayDrafts(S);
function locked(fn){return navigator.locks?navigator.locks.request('personalos-write',fn):Promise.resolve().then(fn);}
async function update(fn,web=false){if(broken)throw Error('資料讀取異常，已停止寫入；請先匯出原始資料');return locked(()=>{const raw=localStorage.getItem(KEY),next=raw?validateState(JSON.parse(raw)):emptyState();overlayDrafts(next);const previousDrafts=JSON.stringify(next.drafts);fn(next);if(JSON.stringify(next.drafts)!==previousDrafts){for(const k of Object.keys(S.drafts||{}))if(!(k in next.drafts))localStorage.setItem('pos-draft:'+k,'null');}validateState(next);localStorage.setItem(KEY,JSON.stringify(next));S=next;if(web){localStorage.setItem('pos-web-dirty','1');queueMicrotask(syncWeb);}return next;});}
function toast(t){const e=$('#toast');e.innerHTML=`<span class="toast-symbol">${icon(/保存|完成|還原/.test(t)?'check':'info')}</span><span>${esc(t)}</span>`;e.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('show'),4500);}
const fmt=t=>t?new Intl.DateTimeFormat('zh-HK',{timeZone:'Asia/Hong_Kong',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(typeof t==='number'?t:t.seconds*1000)):'尚未回報';
const hkDate=new Intl.DateTimeFormat('zh-HK',{timeZone:'Asia/Hong_Kong',month:'long',day:'numeric',weekday:'long'});
const hkFullDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'});
const hkTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const date=(now=new Date())=>hkDate.format(now);
function clock(now=new Date()){return hkTime.format(now).slice(0,route==='display'?8:5).replaceAll(':','<span class="colon">:</span>');}
function title(k,h,p='',action=''){k=({cash:'每一筆，都有記錄',memos:'留低想法，放輕心事',library:'你嘅私人 App 中心',settings:'調整成你鍾意嘅樣',clock:'此刻，剛剛好',stopwatch:'掌握自己嘅節奏'})[route]||'私人生活空間';return `<div class="page-title"><div><div class="eyebrow">${k}</div><h1>${esc(h)}</h1><p>${esc(p)}</p></div>${action}</div>`;}
function empty(i,h,p,action=''){return `<div class="empty">${icon(i)}<h3>${h}</h3><p>${p}</p>${action}</div>`;}
function button(a,label,i='',cls='secondary',extra=''){return `<button type="button" class="${cls}" data-act="${a}" ${extra}>${i?icon(i):''}${label}</button>`;}
function applySettings(){const root=document.documentElement;const values={quality:U.quality,motion:S.settings.motion&&U.animation!=='off'?'on':'off',large:S.settings.font>1.1?'true':'false',contrast:S.settings.contrast?'high':'normal',theme:U.theme==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):U.theme==='schedule'?(night()?'dark':'light'):U.theme,playful:String(U.animation==='playful')};for(const [key,value] of Object.entries(values))if(root.dataset[key]!==value)root.dataset[key]=value;const zoom=String(route==='display'?1:(S.settings.font||1));if(root.style.zoom!==zoom)root.style.zoom=zoom;}
const routeNames={home:'主頁',display:'展示模式',loans:'借款紀錄',cash:'現金管理',memos:'備忘與借款',library:'程式庫',settings:'設定',clock:'時鐘',stopwatch:'秒錶'};
let outcome=null;
function locationLabel(){return routeNames[route]||'主頁';}
function operationSteps(stage){return `<ol class="operation-steps" aria-label="操作進度">${['填寫數量','核對紀錄','保存完成'].map((n,i)=>`<li ${i===stage?'aria-current="step"':''}><span>${i+1}</span>${n}</li>`).join('')}</ol>`;}
function render(){if(document.querySelector('loan-app dialog[open]'))return;const y=scrollY;const feed=$('.memo-feed');if(feed)U.feedScroll=feed.scrollTop;stashNav();applySettings();document.body.dataset.page=route;if(route==='display'){bindLayout(null);renderDisplay();return;}const nav=navs.find(x=>x[0]===route),label=nav?.[2]||({settings:'設定',clock:'時鐘',stopwatch:'秒錶'}[route]||'首頁');$('#app').innerHTML=`<div class="scroll-progress"></div><div class="shell"><aside class="sidebar"><div class="brand"><img src="./icon.svg" alt=""><div><strong>PersonalOS</strong><small>私人生活空間</small></div></div><nav class="nav" aria-label="主要導覽">${navs.map(([r,i,n],j)=>`<button data-route="${r}" class="${route===r?'active':''}" ${route===r?'aria-current="page"':''}>${icon(i)}${route===r?'<i class="sp-indicator" aria-hidden="true"></i>':''}<span class="nav-label">${n}</span><span class="nav-num" aria-hidden="true"></span></button>`).join('')}</nav><div class="sidebar-bottom"><div class="sync-line"><span class="dot"></span><span id="sidebar-status">${navigator.onLine?'本機資料已就緒':'離線 · 本機資料保留'}</span></div>${button('settings','偏好設定','settings','text-button')}</div></aside><div class="workspace"><header class="topbar"><div class="breadcrumb">${route==='home'?'':`<button class="text-button" data-route="home">${icon('home')}主頁</button><span class="route-separator" aria-hidden="true">›</span>`}<strong aria-current="page">${locationLabel()}</strong></div><div class="top-actions">${fullscreenButton()}<button class="search-launch" data-act="search" aria-label="搜尋工具及紀錄">${icon('search')}<span>搜尋空間</span><kbd>⌘ K</kbd></button>${button('sync','', 'sync','icon-btn','aria-label="同步與配對"')}${button('settings','','settings','icon-btn','aria-label="設定"')}</div></header><main id="main" tabindex="-1">${broken?'<div class="status-banner">本機資料未能讀取。已停止寫入，原始內容保留。請到設定匯出原始資料。</div>':''}${outcome?.route===route?`<div class="operation-result" role="status">${icon('check')}<div><strong>${esc(outcome.title)}</strong><p>${esc(outcome.detail)}</p></div></div>`:''}${route==='cash'?'<div class="storage-status" role="status" data-storage-status></div>':''}${page()}</main><footer class="footer-note"><span>PERSONALOS · DESIGNED FOR EVERYDAY LIFE</span><span>香港 · 私人生活中控台</span></footer></div></div>`;tick();bindPage();scrollTo(0,y);}
function page(){switch(route){case'loans':return memoPage();case'cash':return cashPage();case'memos':return memoPage();case'library':return libraryPage();case'settings':return settingsPage();case'clock':return title('TIME & SPACE','香港時間','慢一點，留返空間畀生活。')+`<div class="panel"><div class="clock" style="text-align:center" data-clock>${clock()}</div><p style="text-align:center;color:var(--muted)">${date()}</p><div class="button-row" style="justify-content:center">${button('display','進入展示模式','display','primary')}</div></div>`;case'stopwatch':return stopwatchPage();default:return homePage();}}
function timePanel(){return `<section class="time-panel"><div class="time-meta"><span>HONG KONG</span><span class="pill"><span class="dot ok"></span>HKT · UTC+8</span></div><div class="clock" data-clock>${clock()}</div><div class="time-footer"><span>${date()}</span><button data-act="display">進入展示 ${icon('arrow')}</button></div></section>`;}
function weatherPanel(){if(!S.settings.weather)return `<section class="weather-panel"><div class="eyebrow">A LITTLE BREATHING ROOM</div><h2 style="font-weight:350">留一點空間，<br>畀生活。</h2>${button('settings','天氣內容已隱藏','settings','text-button')}</section>`;const d=weather?.current,temps=d?.temperature?.data||[],temp=temps.find(x=>x.place==='香港天文台')?.value??temps[0]?.value,humid=d?.humidity?.data?.[0]?.value;const stale=!weather||Date.now()-weather.at>600000||Date.now()-Date.parse(d?.updateTime)>7200000;const warn=activeWarnings(weather?.warnings),symbol=weatherSymbol(d?.icon?.[0]);const codes=warn.map(w=>w.code),theme=codes.includes('WRAINB')?'black':codes.includes('WRAINR')||codes.includes('WFIRER')?'red':codes.some(c=>/^TC(8|9|10)/.test(c))?'storm':codes.includes('WRAINA')||codes.includes('WFIREY')?'amber':codes.includes('WCOLD')?'cold':codes.includes('WHOT')?'hot':warn.length?'notice':'clear';const days=weather?.forecast?.weatherForecast||[],uv=d?.uvindex?.data?.[0],todayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replaceAll('-',''),todayForecast=days.find(f=>f.forecastDate===todayKey),near=todayForecast||days[0];return `<section class="weather-panel weather-${theme}" data-weather-theme="${theme}"><div class="weather-head"><span>香港天氣</span><button class="text-button" data-act="weather" aria-label="${weatherLoading?'正在更新天氣':'更新天氣'}" ${weatherLoading?'disabled data-pending':''}>${icon('sync')}</button></div><div class="weather-main" ${weatherLoading&&!weather?'aria-busy="true"':''}><div class="temperature">${temp??'—'}<small>°</small></div><div class="weather-orb">${symbol?`<img class="hko-weather-icon" src="${symbol.src}" alt="${esc(symbol.name)}" width="64" height="64">`:`<span aria-label="天氣狀況未有資料">—</span>`}</div></div><div class="weather-condition">${symbol?esc(symbol.name):'天氣狀況未有資料'}</div><div class="weather-warnings" role="group" aria-label="天氣警告">${warn.map(w=>`<div class="weather-warning">${w.src?`<img src="${w.src}" alt="${esc(w.name||w.code)}" width="52" height="52">`:icon('info')}<span>${esc(w.name||w.code)}<small>${stale?'快取警告 · 待更新確認':'生效中'}</small></span></div>`).join('')}</div><div class="weather-desc">${warn.length?'':weather?.warnings?'暫無生效天氣警告':'天氣警告尚未取得'}${stale&&weather?' · 快取可能過期':''}</div><div class="weather-metrics"><div><small>相對濕度</small><strong>${humid??'—'}%</strong></div><div><small>${todayForecast?'今日預測高低溫':near?esc(near.forecastDate.slice(4,6)+'/'+near.forecastDate.slice(6))+' 預測':'預測高低溫'}</small><strong>${near?esc(near.forecastMintemp?.value)+'–'+esc(near.forecastMaxtemp?.value):'—'}°</strong></div><div><small>紫外線指數</small><strong>${uv?esc(uv.value):'—'}</strong><small>${uv?esc(uv.desc):'暫無讀數'}</small></div><div><small>預測降雨概率</small><strong>${near?.PSR?esc(near.PSR):'—'}</strong></div></div>${near?.forecastWind?`<p class="weather-wind">預測風向風力 · ${esc(near.forecastWind)}</p>`:''}<div class="weather-bottom"><span>濕度 ${humid??'—'}%</span><span>${weatherLoading?'更新中…':weatherError?'更新失敗 · '+(d?'資料 '+fmt(Date.parse(d.updateTime)):'尚未取得資料'):d?'資料 '+fmt(Date.parse(d.updateTime)):'尚未取得資料'}</span></div>${(route==='display'||S.settings.forecast)&&weather?.forecast?.weatherForecast?`<div class="forecast">${weather.forecast.weatherForecast.slice(0,5).map(f=>`<div><span>${esc(f.week)}</span>${weatherSymbol(f.ForecastIcon)?`<img src="${weatherSymbol(f.ForecastIcon).src}" alt="${esc(weatherSymbol(f.ForecastIcon).name)}" width="36" height="36">`:''}<strong>${f.forecastMintemp?.value}–${f.forecastMaxtemp?.value}°</strong></div>`).join('')}</div>`:''}${route==='display'&&weather?.forecast?.generalSituation?`<details class="weather-outlook"><summary>天氣概況與更多資訊</summary><p>${esc(weather.forecast.generalSituation)}</p><small>資料來源：香港天文台 · 預測更新 ${esc(weather.forecast.updateTime||'')}</small></details>`:''}</section>`;}
function tools(){return `<div class="tools-grid">${[['cash','cash','現金管理','收款、支出、轉移及盤點'],['memos','memo','備忘與借款','待辦備忘、借出及還款，一齊管理']].map(([r,i,h,p])=>`<button class="tool-card" data-tool="${i}" data-route="${r}"><span class="tool-icon">${appIcon(i)}</span><span><strong>${h}</strong><small>${p}</small></span>${icon('arrow')}</button>`).join('')}</div>`;}
function loanSnapshot(){
 try {
  const {total,paid,balance,loans}=ledger(readLoans());
  const groups=aliases();
  const ratio=total?Math.round(100*paid/total):0;
  const due=loans.filter(l=>l.balance&&l.due).sort((a,b)=>a.due.localeCompare(b.due))[0];
  return `<header><h2>借還款概況</h2><button class="text-button" data-route="loans">管理借款 →</button></header>
   <div class="sp-loan-grid">${[['尚未收回',balance],['累計借出',total],['已收回',paid]].map(([label,n])=>`<div><small>${label}</small><strong data-counter="${label}" data-cents="${n}" aria-label="${money(n)}">${money(n)}</strong></div>`).join('')}</div>
   <div class="sp-track" role="progressbar" aria-label="還款進度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${ratio}"><i style="transform:scaleX(${ratio/100})"></i></div>
   <div class="sp-caption"><span>${new Set(loans.map(l=>groupedName(l.person,groups))).size} 位借款人</span><span>已收回 ${ratio}%</span></div>
   ${due?`<button class="recent-row" data-route="loans">${icon('bell')}<span>${esc(due.person)} · ${esc(due.due)} 到期</span></button>`:''}`;
 } catch {return '<p role="alert">借款資料未能讀取，請到備份設定檢查紀錄。</p>';}
}
function refreshHomeLoans(){
 const panel=$('#home-loans');
 if(!panel)return;
 const next=loanSnapshot();
 if(panel._lastSnapshot!==next){panel.innerHTML=next;panel._lastSnapshot=next;animateDashboard(panel);}
}
window.addEventListener('loanschanged',refreshHomeLoans);
window.addEventListener('storage',e=>{if(e.key==='pos-loan-ledger')refreshHomeLoans();});

function monthPanel(){
 const today=new Date(Date.now()+28800000);
 const year=today.getUTCFullYear(),month=today.getUTCMonth(),day=today.getUTCDate();
 const first=new Date(Date.UTC(year,month,1)).getUTCDay(),last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return `<section class="sp-card sp-calendar"><h2>${year} 年 ${month+1} 月</h2><div class="sp-days">${[...'日一二三四五六'].map(d=>`<small>${d}</small>`).join('')}${Array.from({length:last},(_,i)=>`<span ${i===0?`style="grid-column-start:${first+1}"`:''} ${day===i+1?'aria-current="date"':''}>${i+1}</span>`).join('')}</div></section>`;
}
function cashChart(rows){
 const dayMs=86400000,today=Math.floor((Date.now()+28800000)/dayMs);
 const days=Array.from({length:7},(_,i)=>({stamp:today-6+i,income:0,expense:0}));
 for(const e of rows){
  if(e.voided||!['DEPOSIT','WITHDRAW'].includes(e.type))continue;
  const day=days[Math.floor((e.timestamp+28800000)/dayMs)-(today-6)];
  if(day)day[e.type==='DEPOSIT'?'income':'expense']+=amount(e.counts);
 }
 const maximum=Math.max(1,...days.flatMap(d=>[d.income,d.expense]));
 const label=d=>new Date(d.stamp*dayMs).toISOString().slice(5,10).replace('-','/');
 return `<section class="sp-card sp-chart"><header><h2>七日現金收支</h2><small>港幣</small></header>
 <div class="sp-chart-key"><span>收入</span><span>支出</span></div>
 <div class="sp-bars" aria-hidden="true">${days.map(d=>`<div><div class="sp-pair"><i style="--share:${d.income/maximum}"></i><i style="--share:${d.expense/maximum}"></i></div><small>${label(d)}</small></div>`).join('')}</div>
 <details><summary>每日金額</summary><table><thead><tr><th>日期</th><th>收入</th><th>支出</th></tr></thead><tbody>${days.map(d=>`<tr><th>${label(d)}</th><td>${money(d.income)}</td><td>${money(d.expense)}</td></tr>`).join('')}</tbody></table></details></section>`;
}

function homePage(){
 const rows=entries(S.revisions);
 const cashTotal=replay(rows).total;
 const overviewOpen=$(".home-overview")?.open;
 const latest=rows.filter(e=>!e.voided&&e.type!=='OPENING').sort((a,b)=>b.timestamp-a.timestamp).slice(0,3);
 const notes=displayNotes().slice(0,3);
 const recent=S.recent.filter(r=>APPS.some(([key])=>key===r)).slice(0,4);
 return `<div class="sp-heading"><div><small>PersonalOS</small><h1>${esc(S.settings.name||'我的空間')}</h1></div><div class="layout-actions"><button class="text-button" data-layout-toggle>編輯版面</button><button class="secondary" data-act="display">${icon('display')} 展示模式</button></div></div>
 <div class="home-capture" aria-label="快速記錄"><button class="primary" data-act="home-loan">${icon('plus')} 記借款</button><button class="secondary" data-act="cash-new" data-type="DEPOSIT">${icon('cash')} 記現金</button><button class="secondary" data-act="quick-memo">${icon('memo')} 寫備忘</button></div>
 <div data-layout-tools hidden><output aria-live="polite"></output><button data-select>選擇下一項</button><button data-shift="-1" aria-label="向前移">↑</button><button data-shift="1" aria-label="向後移">↓</button><button data-width></button></div>
 <div class="sp-grid"><section data-module="cash" class="sp-cash"><small>現金結餘</small><strong ${broken?'':`data-counter="cash" data-cents="${cashTotal}" aria-label="${money(cashTotal)}"`}>${broken?'—':money(cashTotal)}</strong></section>
 <section data-module="loans" class="sp-card sp-loans" id="home-loans">${loanSnapshot()}</section>
 <section data-module="notes" class="sp-card sp-notes"><header><h2>待辦備忘</h2><button class="text-button" data-act="quick-memo">＋ 新增</button></header>${notes.map(m=>`<button class="recent-row" data-act="display-memo" data-id="${esc(m.id)}" data-scope="${m.scope}"><span>${esc(m.title)}</span>${icon('chevron')}</button>`).join('')||'<p>暫無待辦備忘</p>'}</section>
 <details class="home-overview" ${overviewOpen?"open":""}><summary>更多概覽</summary><div class="home-overview-grid">${monthPanel()}<section class="sp-card"><h2>最近交易</h2>${latest.map(e=>`<button class="recent-row" data-act="transaction" data-id="${esc(e.id)}"><span>${TYPES[e.type]}<small>${fmt(e.timestamp)}</small></span><b>${money(amount(e.counts))}</b></button>`).join('')||'<p>暫無現金交易</p>'}</section>
 ${broken?'':cashChart(rows)}${timePanel()}${weatherPanel()}<section class="sp-card"><h2>最近使用</h2>${recent.map(r=>`<button class="recent-row" data-route="${r}">${icon(APPS.find(a=>a[0]===r)[1])}<span>${APPS.find(a=>a[0]===r)[2]}</span></button>`).join('')||'<p>使用過嘅工具會喺呢度顯示。</p>'}<button class="text-button" data-route="library">開啟程式庫 →</button></section></div></details></div>`;
}

function cashResults(es,needle){return es.filter(e=>(TYPES[e.type]+BOXES[e.from]+e.id).toLowerCase().includes(needle)).reverse().map(e=>`<button class="record ${e.voided?'voided':''}" data-act="transaction" data-id="${esc(e.id)}"><span class="record-icon">${icon(e.type==='DEPOSIT'?'down':e.type==='WITHDRAW'?'up':e.type==='TRANSFER'?'transfer':'history')}</span><span class="record-content"><strong>${TYPES[e.type]}${e.voided?' · 已作廢':''}</strong><small>${BOXES[e.from]}${e.type==='TRANSFER'?' → '+BOXES[e.to]:''} · ${fmt(e.timestamp)}</small></span><span class="record-amount">${money(amount(e.counts))}</span>${icon('chevron')}</button>`).join('')||empty('cash',needle?'搵唔到相關交易':'未有交易紀錄',needle?'試吓其他關鍵字。':'撳「記帳」新增第一筆現金紀錄。');}
function cashPage(){
 const es=entries(S.revisions),snap=replay(es),q=snap.q[box],needle=(searches.cash||'').toLowerCase();
 const tabs=[['record','輸入'],['inventory','結餘'],['history','交易紀錄']];
 const content=cashTab==='record'?`
  <section class="panel cash-record-panel" aria-label="記帳">
   <div class="cash-actions task-actions">${[['DEPOSIT','收到現金','今次收到幾多 · 預設放入臨時箱','down'],['WITHDRAW','提取／支出','由指定保管箱取出現金','up'],['TRANSFER','整理／轉移','搬去另一個箱 · 唔計收入或支出','transfer'],['AUDIT','實物盤點','填箱內實際總數 · 唔係今次增減','check']].map(([t,n,d,i])=>`<button class="task-action ${t==='DEPOSIT'?'featured':''}" data-act="cash-new" data-type="${t}"><span class="task-icon">${icon(i)}</span><span><strong>${n}</strong><small>${d}</small></span>${icon('chevron')}</button>`).join('')}</div>
   ${S.drafts['cash-new']?.entry?button('resume-cash','繼續未完成草稿','edit','text-button'):''}
  </section>`:cashTab==='inventory'?`
  <section class="panel" aria-label="庫存">
   <div class="balance-hero"><div><div class="balance-label">現金總庫存 · HKD</div><div class="balance">${money(snap.total)}</div><span class="pill">${S.revisions.length} 筆歷史修訂 · ${localStorage.getItem('pos-web-sync')==='1'?(localStorage.getItem('pos-web-dirty')==='1'?'共用待確認':'共用狀態見同步頁'):'本機紀錄'}</span></div><div class="vault-breakdown">${BOXES.map((b,i)=>`<div><span style="color:var(--muted)">${b}</span><span>${money(amount(snap.q[i]))}</span></div>`).join('')}</div></div>
   <div class="segmented cash-box-tabs" aria-label="保管箱">${BOXES.map((b,i)=>`<button type="button" data-act="box" data-value="${i}" class="${box===i?'selected':''}">${b}</button>`).join('')}</div>
   <div class="section-head"><h2>紙幣</h2><small>BANKNOTES</small></div><div class="inventory">${q.slice(0,6).map((n,i)=>denom(n,i)).join('')}</div><div class="section-head"><h2>硬幣</h2><small>COINS</small></div><div class="inventory">${q.slice(6).map((n,i)=>denom(n,i+6)).join('')}</div>
  </section>`:`
  <section class="panel cash-history-panel" aria-label="交易紀錄">
   <input type="search" class="filter-input" data-search="cash" aria-label="搜尋交易" placeholder="搜尋類型、保管箱或交易 ID" value="${esc(searches.cash||'')}">
   <div id="cash-results">${cashResults(es,needle)}</div>
  </section>`;
 return title('CASH, CONSIDERED','現金管理')+`
  <nav class="segmented cash-workspace-tabs" aria-label="現金管理分區">
   ${tabs.map(([value,label])=>`<button type="button" data-act="cash-tab" data-value="${value}" class="${cashTab===value?'selected':''}">${label}</button>`).join('')}
  </nav>
  ${content}`;
}
function currencyBadge(i){return `<span class="currency-badge ${i<6?'note':'coin'} currency-${i}" aria-label="港幣 ${LABELS[i]} 元${i<6?'紙幣':'硬幣'}"><span class="currency-unit">HK$</span><b>${LABELS[i]}</b><span class="currency-kind">${i<6?'紙幣':'硬幣'}</span></span>`;}
function denom(n,i){return `<article class="denom"><div class="denom-top">${currencyBadge(i)}</div><div class="quantity">${n.toLocaleString()}<small>${i<6?'張':'枚'}</small></div><small>${money(n*CENTS[i])}</small></article>`;}
function memos(){if(memoScope!=='cloud')return S.memos;const list=clone(cloud?.state.docs||[]);for(const op of cloud?.state.queue||[]){if(!op.path.startsWith(cloud.path()+'/'))continue;const id=op.path.split('/').pop(),old=list.find(x=>x.id===id),m={...(old||{}),id,title:op.title,note:op.note,done:op.done,deleted:op.deleted,pending:true,conflict:op.conflict,updated:op.queuedAt};if(old)Object.assign(old,m);else list.unshift(m);}return list;}
function memoResults(shown,needle){return shown.length?shown.map(m=>`<article class="memo-row ${m.done?'completed':''}"><button class="check ${m.done?'done':''}" data-act="toggle-memo" data-id="${esc(m.id)}" aria-label="${m.done?'設為未完成':'標記完成'}：${esc(m.title)}" ${m.deleted?'disabled':''}><span>${m.done?icon('check'):''}</span></button><button class="memo-body" data-act="edit-memo" data-id="${esc(m.id)}"><strong>${esc(m.title)}</strong>${m.note?`<p>${esc(m.note)}</p>`:''}<small>${fmt(m.updatedAt||m.updated)}${m.deleted?' · 已刪除':''}${m.pending?' · 待同步':''}${m.conflict?' · 衝突已保留':''}</small></button><button class="text-button memo-manage" data-act="${m.deleted?'restore-memo':'delete-memo'}" data-id="${esc(m.id)}" aria-label="${m.deleted?'還原':'刪除'}備忘">${icon(m.deleted?'history':'trash')}<span>${m.deleted?'還原':'刪除'}</span></button></article>`).join(''):empty('memo',needle?'搜尋無結果':memoFilter==='deleted'?'未有已刪除備忘':memoFilter==='done'?'未有已完成備忘':'暫時冇未完成事項',needle?'試吓用另一個關鍵字。':'需要記住嘅事，就交畀呢度。');}
function memosMatches(){const list=memos().sort((a,b)=>Number(!!meta[memoKey(b)]?.pin)-Number(!!meta[memoKey(a)]?.pin)||(b.created||b.updatedAt?.seconds*1000||b.updated||0)-(a.created||a.updatedAt?.seconds*1000||a.updated||0)),needle=(searches.memos||'').toLowerCase(),shown=list.filter(m=>(memoFilter==='deleted'?m.deleted:!m.deleted&&(memoFilter==='done'?m.done:!m.done))&&(m.title+' '+m.note).toLowerCase().includes(needle));return {shown,needle};}
function selectNotesView(view){
 notesView=view;
 const grid=$('.notes-lending-grid');
 if(!grid)return;
 grid.dataset.view=view;
 for(const button of $$('[data-act="notes-view"]')){
  button.setAttribute('aria-pressed',String(button.dataset.value===view));
 }
 stashNav();
}
function memoPage(){const {shown,needle}=memosMatches();const dk='memo-compose-'+memoScope;return title('NOTES & LENDING','備忘與借款','生活待辦同借還款，喺同一頁睇清楚，直接新增或記錄還款。','<div class="button-row"><button class="secondary" data-act="quick-memo">＋ 記事</button><button class="primary" data-act="quick-loan">＋ 借款</button></div>')+`<div class="notes-switch" role="group" aria-label="備忘與借款">${[['memos','備忘'],['loans','借還款']].map(([value,label])=>`<button data-act="notes-view" data-value="${value}" aria-pressed="${value===notesView}">${label}</button>`).join('')}</div><div class="notes-lending-grid" data-view="${notesView}"><section class="notes-workspace"><h2>備忘錄</h2><div class="toolbar"><div class="segmented"><button data-act="memo-scope" data-value="local" class="${memoScope==='local'?'selected':''}">本機備忘</button><button data-act="memo-scope" data-value="cloud" class="${memoScope==='cloud'?'selected':''}">雲端備忘</button></div>${button('sync','自動同步','sync','text-button')}</div>${memoScope==='cloud'?`<div class="status-banner" id="memo-cloud-status">${esc(cloud?.state.status||'未連接原 Firebase')}${cloud?.state.space?' · 共用空間':' · 個人空間'}</div>`:''}<form id="memo-form" class="memo-composer"><label class="composer-label" for="memo-compose-text">新增備忘 <small>${memoScope==='cloud'?'加入雲端待送佇列':'儲存喺此裝置'}</small></label><textarea id="memo-compose-text" name="text" aria-label="新增備忘內容" placeholder="有乜想記低？直接喺呢度輸入…">${esc(S.drafts[dk]||'')}</textarea><div class="composer-footer"><span id="memo-draft-hint">${S.drafts[dk]?'草稿已保留 · 尚未送出':'第一行係標題，其餘係內容'}</span><button class="primary" ${memoScope==='cloud'&&!cloud?.state.uid?'disabled':''}>${icon('plus')}保存備忘</button></div></form><div class="toolbar"><div class="segmented">${[['active','未完成'],['done','已完成'],['deleted','已刪除']].map(([v,n])=>`<button data-act="memo-filter" data-value="${v}" class="${memoFilter===v?'selected':''}">${n}</button>`).join('')}</div><label class="list-search">搜尋現有備忘<input class="filter-input" data-search="memos" aria-label="搜尋現有備忘" placeholder="輸入關鍵字篩選列表" value="${esc(searches.memos||'')}"></label></div><div id="memo-results">${memoResults(shown,needle)}</div></section><section id="loan-records" class="unified-loans" aria-label="借款紀錄"><loan-app></loan-app></section></div>`;}
const QUICK_ACTIONS=[['WITHDRAW','記錄支出','cash'],['DEPOSIT','收到現金','cash'],['memo','寫備忘','memo'],['TRANSFER','整理現金','cash']];
function conveniencePanel(){const draft=S.drafts['cash-new'];return `<section class="convenience"><div class="section-head"><h2>即刻記低</h2><small>保存前會核對</small></div><div class="quick-actions">${QUICK_ACTIONS.map(([v,n,i])=>button('quick-start',n,i,'shortcut',`data-value="${v}"`)).join('')}</div>${draft?.entry?`<button class="resume-draft" data-act="resume-cash">${icon('edit')}<span><strong>繼續${esc(TYPES[draft.entry.type]||'現金')}草稿</strong><small>尚未入帳 · 返回上次輸入</small></span>${icon('arrow')}</button>`:''}${S.drafts['memo-quick-sheet']?button('quick-start','繼續備忘草稿','memo','resume-draft','data-value="memo"'):''}</section>`;}
function libraryPage(){const recent=[...new Set(S.recent.map(r=>r==='loans'?'memos':r))].filter(r=>['cash','memos','clock'].includes(r)).slice(0,3);return `<div class="tool-hub">`+title('PERSONALOS · 工具模式','我的工具','入程式處理紀錄，或用下方捷徑直接開始。',`<div class="button-row"><button class="primary" data-act="home-loan">記借款</button><button class="secondary" data-act="cash-new" data-type="DEPOSIT">記現金</button><button class="secondary" data-act="quick-memo">寫備忘</button>${button('display','返回展示模式','display','secondary')}</div>`)+`<section class="hub-apps" aria-label="主要程式"><div class="section-head"><h2>主要程式</h2><small>完整管理與紀錄</small></div>${tools()}</section><div class="hub-secondary">${conveniencePanel()}<section class="hub-recent"><div class="section-head"><h2>最近使用</h2></div>${recent.length?recent.map(r=>{const a=APPS.find(x=>x[0]===r);return `<button class="recent-row" data-route="${r}">${icon(a[1])}<span>${a[2]}</span>${icon('arrow')}</button>`;}).join(''):'<p class="home-empty">使用過嘅程式會留喺呢度。</p>'}<button class="recent-row" data-route="clock">${icon('clock')}<span>香港時鐘</span>${icon('arrow')}</button></section></div><section class="hub-management"><div><h2>空間管理</h2><p>外觀、配對與資料備份</p></div><div class="button-row">${button('settings','設定','settings')}${button('sync','自動同步','sync')}${button('backup','完整備份','download')}${button('import','匯入資料','upload')}</div></section></div>`;}

function toggleSetting(key,name,desc){return `<label class="setting-row"><span>${name}<small>${desc}</small></span><span class="switch-wrap"><input type="checkbox" class="switch" data-setting="${key}" ${S.settings[key]?'checked':''}></span></label>`;}
const settingsGroups=[['display','展示設定','display'],['appearance','外觀與顯示','sun'],['motion','動畫與效能','watch'],['account','帳戶與裝置','info'],['sync','資料同步','sync'],['notifications','通知與提醒','bell'],['privacy','私隱','settings'],['backup','備份與還原','download'],['about','關於 PersonalOS','info']];
let settingsGroup=settingsGroups.some(([k])=>k===history.state?.settingsGroup)?history.state.settingsGroup:'',settingsListY=0;
window.addEventListener('popstate',()=>{if(route==='settings'&&location.hash==='#settings'){settingsGroup=history.state?.settingsGroup||'';render();}});
function settingsPane(key){
 switch(key){
 case 'appearance':return `${uiSelect('theme','外觀模式',[['light','淺色'],['dark','深色'],['schedule','按時間'],['system','跟隨裝置']])}<div class="settings-grid"><label class="field">日間開始<input type="text" inputmode="text" placeholder="HH:MM" maxlength="5" data-ui="lightStart" value="${esc(U.lightStart)}"></label><label class="field">夜間開始<input type="text" inputmode="text" placeholder="HH:MM" maxlength="5" data-ui="darkStart" value="${esc(U.darkStart)}"></label></div>${uiSelect('library','程式庫開啟方式',[['sheet','浮動面板'],['page','獨立全頁']])}${toggleSetting('contrast','提高對比','加強輔助文字及邊界辨識')}<label class="setting-row"><span>文字大小</span><select class="filter-input" data-setting="font">${[[1,'標準'],[1.15,'較大'],[1.3,'大字']].map(([v,n])=>`<option value="${v}" ${S.settings.font===v?'selected':''}>${n}</option>`).join('')}</select></label><article class="settings-preview"><small>字體預覽</small><strong>借款人</strong><span>借款紀錄 · 文字預覽</span></article>`;
 case 'sync':return `<p class="setting-row">借還款<span data-loan-sync-label>${esc(loanSyncStatus())}</span></p><p style="color:var(--muted);font-size:12px">${esc(cloud?.state.status||'未連接原 Firebase 專案')}</p><div class="button-row">${button('sync','自動同步','sync')}</div>`;
 case 'motion':return `${uiSelect('quality','視覺品質',[['auto','自動'],['ultra','Ultra · 環境光'],['balanced','Balanced · 標準'],['lite','Lite · 輕量']])}${uiSelect('animation','動畫風格',[['lively','精緻流動'],['playful','彈性互動'],['off','減少動畫']])}${toggleSetting('motion','自然動態','系統減少動態設定仍會優先生效')}`;
 case 'privacy':return `<label class="setting-row"><span>展示私隱模式<small>隱藏姓名、金額同備忘內容</small></span><input class="switch" type="checkbox" data-ui="private" ${String(U.private)==='true'?'checked':''}></label>`;
 case 'account':return `<p>本裝置使用 Firebase 匿名身分同步。</p><label class="field">空間名稱<input class="filter-input" data-text-setting="name" value="${esc(S.settings.name)}" maxlength="40"></label><label class="field">裝置自訂名稱<input class="filter-input" data-text-setting="deviceName" maxlength="60" value="${esc(S.settings.deviceName)}"></label>`;
 case 'notifications':return `${button('push','背景通知設定','bell')}${uiSelect('sound','新備忘提示聲',[['true','開啟'],['false','關閉']])}<label class="field">夜深提醒時間<input type="text" inputmode="text" placeholder="HH:MM" maxlength="5" data-ui="reminder" value="${esc(U.reminder)}"></label>${button('sound-test','試聽提示聲','bell','secondary')}`;
 case 'backup':return `<p style="color:var(--muted);font-size:12px">完整備份包含交易及修訂、備忘、SD 卡、草稿及本機待送資料。匯入採合併，不清空現有內容。</p><div class="button-row">${button('backup','匯出完整備份','download')}${button('import','匯入資料','upload')}${button('raw','匯出原始儲存','download','text-button')}</div><p style="color:var(--muted);font-size:11px">${S.revisions.length} 筆修訂 · ${S.memos.length} 筆本機備忘 · ${S.cards.length} 張卡片紀錄</p>`;
 case 'about':return `<div class="setting-row">套件版本<strong>1.5.3</strong></div><div class="setting-row">網站更新<strong>Layout &amp; Motion 1</strong></div>`;
 default:return `<p>以下偏好只套用到呢部裝置。</p>${toggleSetting('weather','顯示天氣','香港天文台資料及更新時間')}${toggleSetting('forecast','顯示預報','未來三日溫度概覽')}${uiSelect('displaySide','橫向展示排列',[['left','時鐘靠左'],['right','時鐘靠右']])}${uiSelect('idle','閒置後進入展示',[[0,'不自動返回'],[1,'1 分鐘'],[3,'3 分鐘'],[5,'5 分鐘']])}${uiSelect('displayOrder','備忘排序',[['newest','最新優先'],['oldest','最舊優先']])}${uiSelect('displayRange','顯示備忘',[['all','全部'],['today','今日'],['week','最近七日']])}${button('display','預覽展示模式','display','secondary')}`;
 }
}
function settingsPage(){
 const selected=settingsGroup||'display';
 const heading=settingsGroups.find(([key])=>key===selected)[1];
 return `<header class="page-title"><h1>設定</h1></header><div class="settings-layout" data-detail="${Boolean(settingsGroup)}"><nav class="settings-menu" aria-label="設定分類"><input class="filter-input settings-search" type="search" aria-label="搜尋設定" placeholder="搜尋設定">${settingsGroups.map(([key,name,glyph])=>`<button data-settings-group="${key}" aria-current="${key===selected?'true':'false'}">${icon(glyph)}<strong>${name}</strong><small>${key==='display'?(String(U.private)==='true'?'私隱開啟':'本裝置'):key==='appearance'?({light:'淺色',dark:'深色',system:'跟隨裝置',schedule:'按時間'}[U.theme]||''):''}</small><span aria-hidden="true">›</span></button>`).join('')}<p class="settings-empty" hidden>搵唔到相關設定</p></nav><section class="settings-detail panel"><button class="text-button settings-back" data-settings-group="">‹ 返回設定</button><h2 tabindex="-1">${heading}</h2>${settingsPane(selected)}</section></div>`;
}

function stopwatchPage(){return title('ONE MOMENT AT A TIME','秒錶','分段計時，節奏由你掌握。')+`<div class="panel"><div class="stopwatch" id="stop-time"></div><div class="button-row" style="justify-content:center">${button('stop-toggle',stopState.start?'暫停':'開始',stopState.start?'minus':'watch','primary')}${button('stop-lap','分段','plus','secondary',stopState.start?'':'disabled')}${button('stop-reset','重設','history')}</div>${stopState.laps.map((n,i)=>`<div class="setting-row"><span>分段 ${i+1}</span><span>${stopFormat(n)}</span></div>`).reverse().join('')}</div>`;}
function stopFormat(ms){return `${String(Math.floor(ms/60000)).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(Math.floor(ms/10)%100).padStart(2,'0')}`;}
function displayFeed(){const local=S.memos.map(m=>({...m,scope:'local'}));const prev=memoScope;memoScope='cloud';const remote=memos().map(m=>({...m,scope:'cloud'}));memoScope=prev;return [...local,...remote].filter(m=>!m.deleted&&!m.done).sort((a,b)=>Number(!!meta[memoKey(b,b.scope)]?.pin)-Number(!!meta[memoKey(a,a.scope)]?.pin)||(b.created||b.createdAt?.seconds*1000||b.updated||b.updatedAt?.seconds*1000||0)-(a.created||a.createdAt?.seconds*1000||a.updated||a.updatedAt?.seconds*1000||0));}
function displayNotes(){const day=t=>new Date(t+28800000).toISOString().slice(0,10),now=Date.now(),stamp=m=>m.created||m.createdAt?.seconds*1000||m.updated||m.updatedAt?.seconds*1000||0;return displayFeed().filter(m=>U.displayRange==='today'?day(stamp(m))===day(now):U.displayRange==='week'?stamp(m)>=now-7*86400000:true).sort((a,b)=>(U.displayOrder==='oldest'?1:-1)*(stamp(a)-stamp(b))||String(a.id).localeCompare(String(b.id)));}
function displayControls(){return `<div class="display-note-controls"><div role="group" aria-label="備忘時間排序">${[['newest','最新'],['oldest','最舊']].map(([v,t])=>`<button type="button" data-display-key="displayOrder" data-value="${v}" aria-pressed="${(U.displayOrder||'newest')===v}">${t}</button>`).join('')}</div><div role="group" aria-label="備忘日期篩選">${[['all','全部'],['today','今日'],['week','7 日']].map(([v,t])=>`<button type="button" data-display-key="displayRange" data-value="${v}" aria-pressed="${(U.displayRange||'all')===v}">${t}</button>`).join('')}</div><small>上下滑動</small></div>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-display-key]');if(!b)return;const k=b.dataset.displayKey;if(!['displayOrder','displayRange'].includes(k))return;U[k]=b.dataset.value;U.feedScroll=0;saveUI();renderDisplay();if(route==='display'&&$('#sheet').open)actions['standby-memos']();document.querySelector(`[data-display-key="${k}"][data-value="${b.dataset.value}"]`)?.focus({preventScroll:true});});
function renderDisplay(){
 const masked=String(U.private)==='true';
 const notes=displayNotes();
 let main=document.querySelector('.standby-canvas');
 if(!main){
  $('#app').innerHTML=`<main id="main" tabindex="-1" class="standby-canvas">
   <header class="standby-top"><button data-act="standby-weather"></button><div>${button('standby-options','','more','standby-icon','aria-label="展示選項"')}<button data-route="home" aria-label="返回主頁">←</button></div></header>
   <div class="standby-clock"><div data-display-date></div><div class="standby-time"><span data-clock></span><small>:<span data-seconds></span></small></div></div>
   <div class="standby-tools"><section><button class="standby-heading" data-act="standby-memos">${icon('memo')} 待辦備忘</button><div data-standby-notes></div></section>
   <button class="standby-cash" data-act="standby-cash">${icon('cash')} 現金管理 ›<strong></strong></button>
   <section><button class="standby-heading" data-act="person-detail">${icon('transfer')} 借還款</button><loan-summary></loan-summary></section></div><div id="night-reminder" role="status"></div></main>`;
  main=$('.standby-canvas');
 }
 function patch(el,html){if(el._standbyHtml!==html){el.innerHTML=html;el._standbyHtml=html;}}
 const temps=weather?.current?.temperature?.data||[];
 const temp=temps.find(x=>x.place==='香港天文台')?.value??temps[0]?.value;
 const warnings=activeWarnings(weather?.warnings);
 const weatherButton=main.querySelector('[data-act="standby-weather"]');
 patch(weatherButton,icon('cloud')+' 香港 '+(S.settings.weather&&temp!=null?esc(temp)+'°':'天氣')+(S.settings.weather&&warnings.length?' · '+esc(warnings.map(w=>w.name||w.code).join('、')):''));
 patch(main.querySelector('[data-standby-notes]'),masked?'內容已隱藏':notes.slice(0,3).map(m=>`<button class="standby-note" data-act="display-memo" data-id="${esc(m.id)}" data-scope="${esc(m.scope)}">${esc(m.title)}</button>`).join('')||'暫無待辦');
 setText(main.querySelector('.standby-cash strong'),masked?'金額已隱藏':broken?'—':money(replay(entries(S.revisions)).total));
 for(const b of main.querySelectorAll('.standby-heading,.standby-cash'))b.disabled=masked;
 const summary=main.querySelector('loan-summary');
 summary.toggleAttribute('private',masked);
 summary.draw();tick();requestWake();
}
function quickMemo(){const scope=route==='memos'?memoScope:cloud?.state.auto&&cloud.state.space?'cloud':'local',key=scope==='cloud'?'memo-quick-sheet':'memo-quick-sheet-local';showSheet('新增記事',`<p class="draft-hint">${scope==='cloud'?'沿用已連接嘅雲端備忘空間':'保存於本機備忘'} · 未送出內容會保留草稿</p><label class="field">記事內容<textarea id="quick-memo-text" autofocus placeholder="第一行係標題，其餘係內容…">${esc(S.drafts[key]||'')}</textarea></label>`,`<button class="primary" id="quick-memo-save">${icon('arrow')}儲存記事</button>`);const input=$('#quick-memo-text');input.oninput=()=>{modalDirty=true;saveDraft(key,input.value).catch(sheetError);};$('#quick-memo-save').onclick=async ev=>{const b=ev.currentTarget;const label=b.innerHTML;b.disabled=true;b.textContent='儲存中…';try{const [head,...body]=input.value.trim().split('\n');if(!head||head.length>200||body.join('\n').length>10000)throw Error('標題 1–200 字，內容最多 10,000 字');const m={title:head,note:body.join('\n'),done:false,deleted:false};if(scope==='cloud'){const service=await loadCloud();service.enqueue(m);await update(s=>delete s.drafts[key]);}else await update(s=>{const now=Date.now();s.memos.unshift({...m,id:uuid(),created:now,updated:now});delete s.drafts[key];});sheetExit($('#sheet'));render();toast(scope==='cloud'?'已加入待送佇列':'備忘已保存於本機');}catch(e){sheetError(e);b.disabled=false;b.innerHTML=label;}};}
let wakePending=false;
async function requestWake(){
 if(wake||wakePending||document.hidden||!navigator.wakeLock)return;
 wakePending=true;
 try{
  const current=await navigator.wakeLock.request('screen');
  if(!['home','display'].includes(route)){await current.release();return;}
  wake=current;
  current.addEventListener('release',()=>{if(wake===current)wake=null;},{once:true});
 }catch{}finally{wakePending=false;}
}
let fitFrame=0,displayObserved=null;
const displayResize=typeof ResizeObserver==='function'?new ResizeObserver(scheduleDisplayFit):null;
function observeDisplayFit(){
 const home=$('.ambient-home');
 if(home!==displayObserved){displayResize?.disconnect();displayObserved=home;}
 if(home){
  for(const panel of home.querySelectorAll('.ambient-weather,.ambient-notes'))displayResize?.observe(panel);
  scheduleDisplayFit();
 }
}
function scheduleDisplayFit(){
 if(fitFrame||route!=='display')return;
 fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitDisplayContent();});
}
function fitDisplayContent(){
 const home=document.querySelector('.ambient-home');if(!home)return;
 const weather=home.querySelector('.weather-panel');
 const key=[home.clientWidth,home.clientHeight,weather?.textContent,weather?.querySelector('details')?.open].join('|');
 if(home.dataset.fitKey===key)return;home.dataset.fitKey=key;
 if(weather){const el=weather,parent=el.parentElement;el.style.zoom='1';el.style.width='100%';
 const cs=getComputedStyle(parent);
 const room=parent.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
 let scale=1;for(let i=0;i<4;i++){const h=el.scrollHeight;const w=el.scrollWidth;const ratio=Math.min(1,room/Math.max(1,h*scale),parent.clientWidth/Math.max(1,w*scale));if(ratio>=.998||scale<=.92)break;scale=Math.max(.92,scale*ratio);el.style.zoom=String(scale);el.style.width=(100/scale)+'%';}
 }
}
let clockStamp='',clockPaintTarget=null;
function tick(){
 if(document.hidden)return;
 const now=new Date(),stamp=Math.floor(now.getTime()/1000);
 const target=$('#main');
 if(clockStamp!==stamp||target!==clockPaintTarget){
  clockStamp=stamp;clockPaintTarget=target;
  const clocks=$$('[data-clock]'),seconds=$$('[data-seconds]');
  const progress=$('[data-day-progress]'),fullDate=$('[data-full-date]'),dateEl=$('[data-display-date]');
  if(clocks.length||seconds.length||progress){
   const time=hkTime.format(now),[hour,minute,second]=time.split(':');
   const digits=time.slice(0,5);
   for(const el of clocks){
    if(el.textContent===digits)continue;
    const parts=digits.split(':');
    if(el.childNodes.length===parts.length*2-1&&el.querySelector('.colon')){
     parts.forEach((part,index)=>{const node=el.childNodes[index*2];if(node.nodeValue!==part)node.nodeValue=part;});
    }else el.innerHTML=digits.replaceAll(':','<span class="colon">:</span>');
   }
   for(const el of seconds)setText(el,second);
   setText(progress,Math.floor((Number(hour)*60+Number(minute))/1440*100)+'%');
  }
  if(fullDate)setText(fullDate,hkFullDate.format(now));
  if(dateEl){setText(dateEl,date(now));
   const clockEl=clocks[0];if(clockEl&&document.documentElement.dataset.theme==='dark'){const phase=now.getMinutes()%4;clockEl.style.setProperty('--clock-shift', ['1px 0','0 1px','-1px 0','0 -1px'][phase]);}
  }
 }
 const stopwatch=$('#stop-time');
 if(stopwatch)setText(stopwatch,stopFormat(stopState.elapsed+(stopState.start?now.getTime()-stopState.start:0)));
}
function setText(el,value){if(el&&el.textContent!==value)el.textContent=value;}

let navigationId=0;
async function go(next,record=true){
 next=next.split('?')[0];
 if(next==='cards'){next='home';if(location.hash.startsWith('#cards'))history.replaceState(null,'','#home');}
 const jumpLoans=next==='loans';
 if(jumpLoans)next='memos';
 if(next==='library'&&U.library==='sheet'){libraryOpen();return;}
 if(!['stopwatch','home','cash','memos','library','settings','clock','display'].includes(next))next='home';
 if(route===next&&document.body.dataset.page===next){
  if(jumpLoans){selectNotesView('loans');$('#loan-records')?.scrollIntoView({block:'nearest'});}
  return;
 }
 if($('#sheet').open)await closeSheet();
 const openLoan=$('loan-app dialog[open]');
 if(openLoan)openLoan.close();
 stashNav();
 const previous=document.body.dataset.page||route;
 scrolls[previous]=scrollY;
 const id=++navigationId;
 if(jumpLoans)notesView='loans';
 if(next==='settings')settingsGroup=record?'':history.state?.settingsGroup||'';route=next;
 if(record&&location.hash!=='#'+next)history.pushState(null,'','#'+next);
 if(!['home','display'].includes(next)&&wake){
  const oldWake=wake;wake=null;oldWake.release().catch(()=>{});
 }
 const targetY=scrolls[next]||0;
 await routeTransition(()=>{
  if(id!==navigationId)return;
  render();
  if(next!=='display')observeDisplayFit();
  scrolls[next]=targetY;
  scrollTo(0,targetY);
 },next,previous);
 if(id!==navigationId)return;
 if(jumpLoans){selectNotesView('loans');$('#loan-records')?.scrollIntoView({block:'nearest'});}
 if(!['home','settings','display','library'].includes(next)&&S.recent[0]!==next){
  update(s=>{s.recent=[next,...s.recent.filter(x=>x!==next)].slice(0,8);}).catch(e=>toast(e.message));
 }
}
function download(name,obj){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([typeof obj==='string'?obj:JSON.stringify(obj,null,2)],{type:'application/json'}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function showSheet(h,html,actions=''){const d=$('#sheet'),wasOpen=d.open;d.classList.toggle('library-sheet',h==='程式庫');d.classList.toggle('quick-memo-sheet',h==='新增記事');d.classList.toggle('cash-fullscreen',html.includes('operation-steps'));modalDirty=false;modalDraft='';d.innerHTML=`<div class="sheet-head"><div class="sheet-heading"><p class="sheet-location">${route==='display'?'展示模式':'工具模式'}${!['home','display'].includes(route)?' › '+locationLabel():''} › <span id="sheet-operation">${esc(h)}</span></p><h2 id="sheet-title">${esc(h)}</h2></div>${fullscreenButton()}${button('close-sheet','返回'+locationLabel(),'chevron','sheet-return')}</div><div class="sheet-body">${html}<div class="error" role="alert" id="sheet-error"></div></div>${actions?`<div class="sheet-actions">${actions}</div>`:''}`;if(!wasOpen){if(!d.querySelector('[autofocus]'))d.querySelector('.sheet-return')?.setAttribute('autofocus','');d.showModal();}d.scrollTop=0;sheetEnter(d,wasOpen);enhanceSelects(d);}
async function closeSheet(){if(modalDirty)toast('輸入已保留為草稿，未保存正式紀錄');sheetExit($('#sheet'));modalDirty=false;modalDraft='';if(['home','display'].includes(route))render();}
function sheetError(e){const x=$('#sheet-error');if(x)x.textContent=e.message||e;else toast(e.message||e);}
function field(name,label,value='',type='text'){return `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" autocomplete="off"></label>`;}
function confirmSheet(h,p,fn){showSheet(h,`<p>${esc(p)}</p>`,button('close-sheet','返回','','secondary')+`<button class="primary" id="confirm-action">確認</button>`);$('#confirm-action').onclick=async e=>{e.currentTarget.disabled=true;try{await fn();sheetExit($('#sheet'));render();}catch(err){sheetError(err);$('#confirm-action').disabled=false;}};}
async function saveDraft(key,value){localStorage.setItem('pos-draft:'+key,JSON.stringify(value));S.drafts[key]=clone(value);}
function bindPage(){
 bindLayout(route==='home' ? $('.sp-grid') : null, toast);
 if(route==='home')animateDashboard($('#main'));
 const settingsSearch=$('.settings-search');
 if(settingsSearch)settingsSearch.oninput=()=>{
  const keywords={display:'天氣 預報 待機 備忘',appearance:'深色 淺色 字體 程式庫',motion:'動畫 視覺品質 減少動態',account:'空間名稱 裝置 名稱 身分',privacy:'私隱 金額 姓名',notifications:'聲音 通知 夜深',sync:'配對 連接 待送',backup:'匯出 匯入 還原',about:'版本'};
  const query=settingsSearch.value.trim().toLowerCase();
  const groups=$$('.settings-menu button[data-settings-group]');
  groups.forEach(b=>b.hidden=!(b.textContent+keywords[b.dataset.settingsGroup]).toLowerCase().includes(query));
  $('.settings-empty').hidden=groups.some(b=>!b.hidden);
 };
 $$('[data-settings-group]').forEach(b=>b.onclick=()=>{
  const previous=settingsGroup;
  if(!previous)settingsListY=scrollY;
  if(!b.dataset.settingsGroup&&history.state?.settingsGroup){history.back();return;}
  settingsGroup=b.dataset.settingsGroup;
  if(settingsGroup)history[previous?'replaceState':'pushState']({settingsGroup},'',location.href);
  render();
  if(settingsGroup){$('.settings-detail h2')?.focus({preventScroll:true});if(matchMedia('(max-width: 799px), (orientation: portrait) and (max-width: 1100px)').matches)scrollTo(0,0);}
  else{document.querySelector('[data-settings-group="'+previous+'"]')?.focus({preventScroll:true});scrollTo(0,settingsListY);}
 });
$$('[data-ui]').forEach(e=>e.onchange=()=>{if(['lightStart','darkStart','reminder'].includes(e.dataset.ui)&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.value)){e.value=U[e.dataset.ui];toast('時間請填 00:00 至 23:59');return;}U[e.dataset.ui]=e.type==='checkbox'?e.checked:e.value;saveUI();render();});$$('.segmented button').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('selected')));const quick=$('#quick-form');if(quick){quick.note.oninput=()=>{saveDraft('quick-note',quick.note.value).catch(toast);$('#quick-hint').textContent='草稿已保留 · 尚未保存正式備忘';};quick.onsubmit=async e=>{e.preventDefault();try{const text=quick.note.value.trim();if(!text)throw Error('請先輸入內容');if(text.length>200)throw Error('標題最多 200 字，長內容請到備忘錄輸入');await update(s=>{s.memos.unshift({id:uuid(),title:text,note:'',done:false,deleted:false,updated:Date.now()});delete s.drafts['quick-note'];});render();toast('備忘已保存於本機');}catch(e){toast(e.message);}};}
const form=$('#memo-form');if(form){const key='memo-compose-'+memoScope;form.text.oninput=()=>{saveDraft(key,form.text.value).catch(e=>toast(e.message));$('#memo-draft-hint').textContent='草稿已保留 · 尚未送出';};form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');if(b.disabled)return;const label=b.innerHTML;b.disabled=true;b.textContent='儲存中…';try{const [head,...body]=form.text.value.trim().split('\n'),m={title:head,note:body.join('\n'),done:false,deleted:false};if(!head||head.length>200||m.note.length>10000)throw Error('標題 1–200 字，內容最多 10,000 字');if(memoScope==='cloud')cloud.enqueue(m);else await update(s=>s.memos.unshift({...m,id:uuid(),created:Date.now(),updated:Date.now()}));await update(s=>delete s.drafts[key]);render();toast(memoScope==='cloud'?'已加入待送佇列':'備忘已保存');}catch(e){toast(e.message);b.disabled=false;b.innerHTML=label;}};}
$$('[data-search]').forEach(input=>input.oninput=()=>{
 const key=input.dataset.search;
 searches[key]=input.value;
 let html;
 if(key==='cash')html=cashResults(entries(S.revisions),input.value.toLowerCase());
 else{const {shown,needle}=memosMatches();html=memoResults(shown,needle);}
 document.getElementById(key==='memos'?'memo-results':key+'-results').innerHTML=html;
});
$$('[data-setting]').forEach(e=>e.onchange=async()=>{await update(s=>s.settings[e.dataset.setting]=e.type==='checkbox'?e.checked:Number(e.value));render();});
$$('[data-text-setting]').forEach(e=>e.onchange=async()=>{await update(s=>s.settings[e.dataset.textSetting]=e.value.trim()||'我的空間');if(e.dataset.textSetting==='deviceName'){localStorage.setItem('pos-device-name',e.value.trim()||'此瀏覽器');cloud?.heartbeat();}toast('設定已保存');});}
let cashEdit=null,cashDraftKey='',cashBaseRevision=0;
function cashEditor(type='DEPOSIT',id=null){const saved=id?entries(S.revisions).find(e=>e.id===id):null;cashDraftKey='cash-'+(id||'new');if(!id&&S.drafts[cashDraftKey]?.entry?.type!==type&&S.drafts[cashDraftKey]?.entry){const old=S.drafts[cashDraftKey];localStorage.setItem('pos-draft:cash-saved-'+old.entry.type,JSON.stringify(old));S.drafts['cash-saved-'+old.entry.type]=old;const restored=S.drafts['cash-saved-'+type]||null;localStorage.setItem('pos-draft:'+cashDraftKey,JSON.stringify(restored));if(restored)S.drafts[cashDraftKey]=restored;else delete S.drafts[cashDraftKey];}cashBaseRevision=Math.max(0,...S.revisions.filter(r=>r.id===id).map(r=>r.revision));const draft=S.drafts[cashDraftKey];cashEdit=draft?.entry?clone(draft.entry):saved?clone(saved):{id:uuid(),type,from:type==='DEPOSIT'?1:box,to:box===0?1:0,counts:zero(),timestamp:Date.now(),voided:false};if(!id&&!draft){cashEdit.type=type;if(type==='AUDIT')cashEdit.counts=Array(13).fill('');}showSheet(saved?'修訂交易':TYPES[cashEdit.type],`${operationSteps(0)}<div id="cash-context" class="operation-context"></div><div class="notice">${saved?'修訂會追加版本，並重新驗證完整歷史。':'草稿唔等於已入帳。保存前會再次核對庫存。'}</div><fieldset class="cash-box-choice"><legend id="box-label">保管箱</legend><div class="cash-box-buttons">${BOXES.map((b,i)=>`<button type="button" data-cash-box="${i}" aria-pressed="${cashEdit.from===i}"><strong>${b}</strong><span>${cashEdit.type==='DEPOSIT'?'放入呢個箱':cashEdit.type==='AUDIT'?'盤點呢個箱':'從呢個箱提取'}</span></button>`).join('')}</div><small>切換保管箱會保留輸入數量，並重新核對可用庫存。</small></fieldset><p id="cash-description"></p><button type="button" id="cash-clear-counts" class="text-button">將今次輸入數量歸零</button>${cashEdit.type==='TRANSFER'?'<button type="button" class="secondary" id="cash-transfer-all">全部轉移可用庫存</button>':''}<div id="cash-quantities"></div>${field('reason','備註／修訂原因',draft?.reason||'')}${button('discard-cash','放棄呢份草稿','','text-button')}<p class="draft-hint">關閉會保留草稿，下次可繼續。</p>`,`<div class="cash-footer-total"><small>${cashEdit.type==='AUDIT'?'盤點實物總額':'今次合計'}</small><strong id="cash-live-total">—</strong></div>`+`<button class="primary" id="review-cash">下一步：核對數量</button>`);modalDraft=cashDraftKey;if($('#cash-transfer-all'))$('#cash-transfer-all').onclick=()=>{cashEdit.counts=limits(provisionalRows(),cashEdit);cashRows();persistCash();toast('已填入可轉移數量，請核對後保存');};if(!saved&&cashEdit.type!=='OPENING'){$('.sheet-heading').insertAdjacentHTML('beforeend',`<div class="cash-mode-switch" role="group" aria-label="現金操作">${[['DEPOSIT','收款'],['WITHDRAW','支出'],['TRANSFER','轉移'],['AUDIT','盤點']].map(([t,n])=>`<button type="button" data-cash-mode="${t}" aria-pressed="${cashEdit.type===t}">${n}</button>`).join('')}</div>`);$$('[data-cash-mode]').forEach(b=>b.onclick=async()=>{if(b.dataset.cashMode===cashEdit.type)return;await persistCash();cashEditor(b.dataset.cashMode);});}$('#cash-clear-counts').onclick=()=>{cashEdit.counts=zero();cashRows();persistCash();};$('.sheet-heading').insertAdjacentHTML('beforeend','<p class="cash-persistent-context"></p>');$$('[data-cash-box]').forEach(b=>b.onclick=()=>{cashEdit.from=Number(b.dataset.cashBox);cashEdit.to=1-cashEdit.from;cashRows();persistCash();});$('[name=reason]').oninput=persistCash;cashRows();refreshCashTotal();$('#review-cash').onclick=reviewCash;}
function provisionalRows(){if(S.revisions.length)return S.revisions;let rows=[];for(let i=0;i<2;i++)rows=saveEntry(rows,{id:'web-opening-'+i,type:'OPENING',from:i,to:i,counts:zero(),timestamp:cashEdit.timestamp-2+i,voided:false});return rows;}
function cashRows(){if(cashDraftKey==='cash-new')$('#sheet-title').textContent=TYPES[cashEdit.type];const max=limits(provisionalRows(),cashEdit);$('#sheet-operation').textContent=(cashDraftKey==='cash-new'?'':'修訂 · ')+TYPES[cashEdit.type];$('#cash-context').textContent=({DEPOSIT:'放入：',WITHDRAW:'提取來源：',TRANSFER:'轉移：',AUDIT:'盤點：',OPENING:'期初：'})[cashEdit.type]+BOXES[cashEdit.from]+(cashEdit.type==='TRANSFER'?' → '+BOXES[cashEdit.to]:'');$('#box-label').textContent=cashEdit.type==='DEPOSIT'?'放入保管箱':'來源／盤點保管箱';$('#cash-description').textContent=({DEPOSIT:'填今次收到嘅數量。',WITHDRAW:'填今次提取數量；不可超過可用庫存。',TRANSFER:'轉入'+BOXES[cashEdit.to]+'；不計新增收入或支出。',AUDIT:'填實物實際總數，唔係今次增減。',OPENING:'修改最初庫存；後續交易會一併核對。'})[cashEdit.type];$$('[data-cash-box]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.cashBox)===cashEdit.from)));const head=$('.cash-persistent-context');if(head)head.textContent=$('#cash-context').textContent;$('#cash-quantities').innerHTML=LABELS.map((v,i)=>`${i===0||i===6?`<div class="section-head"><h2>${i===0?'紙幣':'硬幣'}</h2></div>`:''}<div class="quantity-row"><div class="cash-denomination">${currencyBadge(i)}<small>${i<6?'紙幣 · 張':'硬幣 · 枚'}${max[i]!==999999?' · 最多 '+max[i]:''}</small></div><div class="cash-count-group"><div class="stepper"><button type="button" data-step="-1" data-i="${i}" aria-label="減少 ${v} ${i<6?'紙幣':'硬幣'}">−</button><input inputmode="numeric" pattern="[0-9]*" data-q="${i}" aria-label="${v} ${i<6?'紙幣張數':'硬幣枚數'}" placeholder="未點算" value="${cashEdit.counts[i]}" ${max[i]===0?'disabled':''}><button type="button" data-step="1" data-i="${i}" aria-label="增加 ${v} ${i<6?'紙幣':'硬幣'}">+</button></div><small class="cash-row-summary" data-row-summary="${i}"></small></div></div>`).join('');function refresh(i){const el=$(`[data-q="${i}"]`);let n;try{n=quantity(el.value,max[i]);el.setAttribute('aria-invalid','false');}catch{el.setAttribute('aria-invalid','true');}const bs=$$(`[data-step][data-i="${i}"]`);bs[0].disabled=n===undefined||n<=0;bs[1].disabled=(n===undefined&&el.value!=='')||n>=max[i];const detail=$(`[data-row-summary="${i}"]`);if(detail){const q=replay(entries(provisionalRows())).q[cashEdit.from][i];detail.textContent=n===undefined?(cashEdit.type==='AUDIT'&&el.value===''?'未點算 · 請填數量，冇就填 0':'數量無效或超額'):money(n*CENTS[i])+(cashEdit.type==='WITHDRAW'||cashEdit.type==='TRANSFER'?' · 可用 '+max[i]+' → 餘 '+(max[i]-n):cashEdit.type==='AUDIT'?' · 原有 '+q+' · 差額 '+(n-q>0?'+':'')+(n-q):'');}}$$('[data-q]').forEach(el=>{refresh(+el.dataset.q);el.onfocus=()=>el.select();el.oninput=()=>{cashEdit.counts[+el.dataset.q]=el.value;refresh(+el.dataset.q);persistCash();};});$$('[data-step]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,el=$(`[data-q="${i}"]`);el.value=quantity(el.value===''?'0':el.value,max[i])+(+b.dataset.step);cashEdit.counts[i]=+el.value;refresh(i);numberPop(el);persistCash();});}
function refreshCashTotal(){const el=$('#cash-live-total');if(!el||!cashEdit)return;if(cashEdit.type==='AUDIT'&&cashEdit.counts.some(n=>n==='')){el.textContent='尚有 '+cashEdit.counts.filter(n=>n==='').length+' 個面額未點算';return;}try{const max=limits(provisionalRows(),cashEdit);el.textContent=money(amount(cashEdit.counts.map((n,i)=>quantity(String(n),max[i]))));}catch{el.textContent='請修正超額或無效數量';}}
function persistCash(){refreshCashTotal();modalDirty=true;return saveDraft(cashDraftKey,{entry:cashEdit,reason:$('[name=reason]')?.value||''}).catch(sheetError);}
async function reviewCash(){try{if(cashEdit.type==='AUDIT'&&$$('[data-q]').some(el=>el.value===''))throw Error('仲有面額未點算；實際冇庫存請明確填 0。');const max=limits(provisionalRows(),cashEdit),e={...cashEdit,counts:$$('[data-q]').map((el,i)=>quantity(el.value,max[i]))},reason=$('[name=reason]').value;if(['DEPOSIT','WITHDRAW','TRANSFER'].includes(e.type)&&!e.counts.some(n=>n>0))throw Error('請至少填一個面額數量');const rows=saveEntry(provisionalRows(),e,reason),before=replay(entries(provisionalRows())),after=replay(entries(rows));await persistCash();showSheet('核對 · '+TYPES[e.type],`${operationSteps(1)}<div class="eyebrow">${TYPES[e.type]}</div><h3 style="font-size:30px;font-weight:350">${money(amount(e.counts))}</h3><p>${BOXES[e.from]}${e.type==='TRANSFER'?' → '+BOXES[e.to]:''}</p><div class="notice">${e.type==='AUDIT'?'呢個數量係實物總數。':e.type==='TRANSFER'?'只改存放位置，唔計收入或支出。':'確認後會追加正式紀錄。'}${localStorage.getItem('pos-web-sync')==='1'?' 共用資料仍須等候雲端確認。':''}</div>${BOXES.map((b,i)=>`<div class="setting-row"><span>${b}</span><span>${money(amount(before.q[i]))} → ${money(amount(after.q[i]))}</span></div>`).join('')}<p>${esc(reason)}</p>`,button('cash-back','返回修改','','secondary')+`<button class="primary" id="commit-cash">確認保存</button>`);let saved=false;$('#commit-cash').onclick=async ev=>{if(saved)return;saved=true;const submitButton=ev.currentTarget;submitButton.disabled=true;try{await update(s=>{let base=s.revisions;if(!base.length){base=[];for(let i=0;i<2;i++)base=saveEntry(base,{id:'web-opening-'+i,type:'OPENING',from:i,to:i,counts:zero(),timestamp:e.timestamp-2+i,voided:false});}const latest=base.filter(r=>r.id===e.id).sort((a,b)=>b.revision-a.revision)[0];if(latest&&latest.revision!==cashBaseRevision&&latest.payload!==JSON.stringify(e))throw Error('此交易已被另一頁修改；草稿保留，請重新核對');s.revisions=saveEntry(base,e,reason);delete s.drafts[cashDraftKey];delete s.drafts['cash-saved-'+e.type];},true);modalDirty=false;outcome={route:'cash',title:TYPES[e.type]+'已記錄',detail:BOXES[e.from]+(e.type==='TRANSFER'?' → '+BOXES[e.to]:'')+' · '+money(amount(e.counts))+' · 已保存在本機；雲端狀態請查看同步面板'};sheetExit($('#sheet'));render();toast(TYPES[e.type]+'已記錄');}catch(err){saved=false;submitButton.disabled=false;sheetError(err);}};}catch(e){sheetError(e);}}
function transaction(id){const e=entries(S.revisions).find(e=>e.id===id);if(!e)return;showSheet(TYPES[e.type],`<div class="balance">${money(amount(e.counts))}</div><p>${BOXES[e.from]}${e.type==='TRANSFER'?' → '+BOXES[e.to]:''} · ${fmt(e.timestamp)}${e.voided?' · 已作廢':''}</p><div class="section-head"><h2>完整修訂歷史</h2></div>${S.revisions.filter(r=>r.id===id).sort((a,b)=>b.revision-a.revision).map(r=>{const p=typeof r.payload==='string'?JSON.parse(r.payload):r.payload;return `<div class="history-rev"><h3>版本 ${r.revision}${p.voided?' · 作廢':''}</h3><small>${fmt(r.changed_at)}</small><p>${money(amount(p.counts))} · ${BOXES[p.from]}</p><p>${p.counts.map((n,i)=>n?`$${LABELS[i]} ${i<6?'紙幣':'硬幣'} × ${n}`:'').filter(Boolean).join('、')}</p>${r.reason?`<p>${esc(r.reason)}</p>`:''}</div>`;}).join('')}`,button('revise-cash','修訂','edit','secondary',`data-id="${esc(id)}"`)+button('void-cash',e.voided?'恢復交易':'作廢交易','history','danger',`data-id="${esc(id)}"`));}
function memoEditor(id){const m=memos().find(m=>m.id===id)||S.memos.find(m=>m.id===id);if(!m)return;markRead(m);const key=`memo-edit-${memoScope}-${id}`,v=S.drafts[key]||m;showSheet('編輯備忘',`${field('title','標題',v.title)}<label class="field">內容<textarea name="note">${esc(v.note)}</textarea></label><p class="draft-hint">關閉會保留草稿；完成狀態喺列表獨立操作。</p>`,(route==='display'?button('standby-complete','標記完成','check','secondary',`data-id="${esc(id)}" data-scope="${memoScope}"`):'')+button('discard-memo','放棄草稿','','secondary',`data-key="${key}"`)+`<button class="primary" id="save-memo">保存修改</button>`);modalDraft=key;$$('input,textarea',$('#sheet')).forEach(el=>el.oninput=()=>{modalDirty=true;saveDraft(key,{title:$('[name=title]').value,note:$('[name=note]').value}).catch(sheetError);});$('#save-memo').onclick=async ev=>{const submitButton=ev.currentTarget;submitButton.disabled=true;try{const title=$('[name=title]').value.trim(),note=$('[name=note]').value;if(!title||title.length>200||note.length>10000)throw Error('標題 1–200 字，內容最多 10,000 字');await changeMemo(m,{title,note});await update(s=>delete s.drafts[key]);sheetExit($('#sheet'));render();toast('修改已保存');}catch(e){sheetError(e);submitButton.disabled=false;}};}
async function changeMemo(m,patch){if(memoScope==='cloud')cloud.enqueue({...m,...patch},m);else await update(s=>{const found=s.memos.find(x=>x.id===m.id);if(found.updated!==m.updated)throw Error('此備忘已被另一頁修改；本機草稿仍保留');Object.assign(found,patch,{updated:Date.now()});});}
function syncPanel(){const st=cloud?.state;showSheet('自動同步',`<p>此網站會自動連接同一份共用資料，毋須登入或輸入配對碼。</p><div class="setting-row"><span>備忘</span><span id="cloud-status">${esc(st?.status||'連接中…')}</span></div><div class="setting-row"><span>現金</span><span>${esc(st?.webStatus?.replace('與 SD 卡','')||'等待雲端確認')}</span></div><div class="setting-row"><span>裝置回報</span><span>${esc(st?.deviceStatus||'等待回報')}</span></div>${st?.queue?.length?`<div class="notice">${st.queue.length} 項待送或衝突內容保留於本機。</div>`:''}${(st?.queue||[]).filter(o=>o.conflict).map(o=>`<div class="notice">${esc(o.title)} ${button('copy-conflict','保留為新備忘','copy','secondary',`data-op="${esc(o.op)}"`)}</div>`).join('')}<div class="button-row">${button('retry-sync','重試同步','sync')}${button('resolve-web','合併待確認資料','history')}${button('backup','匯出完整備份','download')}</div>${localStorage.getItem('pos-web-conflict')?'<div class="notice">有資料衝突，兩份內容保留，尚未同步完成。</div>':''}`);}
async function loadCloud(){if(!cloud)cloud=await import('./cloud.bundle.mjs');return cloud;}
function adoptRemote(local,remote){for(const r of local.revisions){const match=remote.revisions.find(x=>x.id===r.id&&x.revision===r.revision);if(!match||JSON.stringify(match)!==JSON.stringify(r))throw Error('遠端未包含本機完整歷史；已停止覆蓋');}replay(entries(remote.revisions));return remote;}
async function syncWeb(){if(webBusy||!cloud?.state.web||localStorage.getItem('pos-web-dirty')!=='1')return;webBusy=true;let acknowledged=false;try{let base=Number(localStorage.getItem('pos-web-base')||0);const pending=read('pos-web-packet',null)||{base,op:uuid(),data:{revisions:clone(S.revisions),cards:clone(S.cards)}};localStorage.setItem('pos-web-packet',JSON.stringify(pending));await cloud.saveWeb(pending.data,pending.base,pending.op);localStorage.setItem('pos-web-base',String(pending.base+1));if(JSON.stringify(pending.data)===JSON.stringify({revisions:S.revisions,cards:S.cards}))localStorage.setItem('pos-web-dirty','0');localStorage.removeItem('pos-web-packet');localStorage.removeItem('pos-web-conflict');acknowledged=true;toast(localStorage.getItem('pos-web-dirty')==='1'?'上一筆已同步 · 新紀錄等候同步':'現金已獲雲端確認');}catch(e){localStorage.setItem('pos-web-conflict',JSON.stringify(cloud.state.web));toast(e.message);}finally{webBusy=false;if(acknowledged&&localStorage.getItem('pos-web-dirty')==='1')queueMicrotask(syncWeb);}}
window.addEventListener('webdata',async e=>{const r=e.detail;try{const remote=JSON.parse(r.payload),base=Number(localStorage.getItem('pos-web-base')||0);if(localStorage.getItem('pos-web-dirty')==='1'){if(webBusy)return;if(r.version===base)syncWeb();else{localStorage.setItem('pos-web-conflict',JSON.stringify(r));toast('共用資料有更新，請到同步頁合併');}return;}const merged=base>0&&r.version>=base?adoptRemote({revisions:S.revisions,cards:S.cards},remote):mergeWebData({revisions:S.revisions,cards:S.cards},remote);await update(s=>{s.revisions=merged.revisions;s.cards=merged.cards;});localStorage.setItem('pos-web-base',r.version);if(JSON.stringify(merged)!==JSON.stringify(remote)){localStorage.setItem('pos-web-dirty','1');syncWeb();}if(!['loans','memos'].includes(route)&&!$('#sheet').open&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName))render();}catch(err){localStorage.setItem('pos-web-conflict',JSON.stringify(r));toast(err.message);}});
function backup(){S=overlayDrafts(S);const all={...S,loanEvents:readLoans(),rawLocal: Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('pos-')).map(k=>[k,localStorage.getItem(k)])),exportedAt:new Date().toISOString(),cloudOutbox:cloud?.queued()||read('pos-outbox',[]),cloudCache:cloud?.state.docs||[],webConflict:read('pos-web-conflict',null)};download('PersonalOS-backup-'+new Date().toISOString().slice(0,10)+'.json',all);toast('完整本機備份已匯出');}
function importPanel(){showSheet('匯入舊資料',`<p>支援 PersonalOS 網頁備份，以及附帶遷移工具產生嘅 Android 完整匯出 JSON。先預覽再合併；不清空資料。</p><label class="field">選擇 JSON<input type="file" id="import-file" accept=".json,application/json"></label><div id="import-preview"></div>`);$('#import-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>25000000)throw Error('檔案過大，請先檢查備份');const incoming=validateState(JSON.parse(await file.text()));mergeBackup(S,incoming);if(incoming.loanEvents)mergeLoans(readLoans(),incoming.loanEvents);$('#import-preview').innerHTML=`<div class="notice">${incoming.revisions.length} 筆交易修訂<br>${incoming.memos.length} 筆備忘<br>${incoming.cards.length} 筆 SD 卡紀錄<br>${incoming.loanEvents?.length||0} 筆借還款紀錄<br>庫存總額 ${money(replay(entries(incoming.revisions)).total)}</div><button class="primary" id="import-confirm">先下載目前備份，再合併匯入</button>`;$('#import-confirm').onclick=async ev=>{const submitButton=ev.currentTarget;submitButton.disabled=true;try{backup();await update(s=>Object.assign(s,mergeBackup(s,incoming)),true);if(incoming.loanEvents)importLoans(incoming.loanEvents);if(incoming.cloudOutbox?.length)localStorage.setItem('pos-imported-outbox-archive-'+Date.now(),JSON.stringify(incoming.cloudOutbox));sheetExit($('#sheet'));render();toast('匯入完成，原修訂歷史保留');}catch(err){sheetError(err);submitButton.disabled=false;}};}catch(err){sheetError(err);}};}
function searchPanel(){showSheet('搜尋空間',`<input class="filter-input" style="width:100%" id="global-search" aria-label="搜尋工具、備忘、交易" placeholder="工具、備忘、交易…"><div id="search-results"></div>`);const input=$('#global-search');function results(){const q=input.value.trim().toLowerCase();const toolsList=[...navs,['clock','clock','時鐘'],['settings','settings','設定']].filter(x=>x[2].includes(q));let html=([['記支出','WITHDRAW'],['收到現金','DEPOSIT']].filter(x=>x[0].includes(q)).map(x=>`<button class="recent-row" data-act="cash-new" data-type="${x[1]}">${icon('cash')}${x[0]}${icon('arrow')}</button>`).join(''))+'<div class="section-head"><h2>工具</h2></div>'+toolsList.map(x=>`<button class="recent-row" data-route="${x[0]}">${icon(x[1])}${x[2]}${icon('arrow')}</button>`).join('');if(q){const prev=memoScope;memoScope='cloud';const allNotes=[...S.memos.map(m=>({...m,scope:'local'})),...memos().map(m=>({...m,scope:'cloud'}))];memoScope=prev;const ms=allNotes.filter(m=>!m.deleted&&(m.title+' '+m.note).toLowerCase().includes(q));const es=entries(S.revisions).filter(e=>(e.id+TYPES[e.type]+BOXES[e.from]).toLowerCase().includes(q));for(const [label,a,act,key]of[['備忘',ms,'display-memo','title'],['交易',es,'transaction','id']])html+=`<div class="section-head"><h2>${label} · ${a.length}</h2></div>`+a.slice(0,15).map(x=>`<button class="recent-row" data-act="${act}" data-scope="${x.scope||'local'}" data-id="${esc(x.id)}">${esc(x[key])}${icon('arrow')}</button>`).join('');}$('#search-results').innerHTML=html;}input.oninput=results;results();input.focus();}
function updateWeatherButton(){
 const button=$('[data-act="weather"]');
 if(!button)return;
 button.disabled=weatherLoading;
 button.setAttribute('aria-label',weatherLoading?'正在更新天氣':'更新天氣');
 button.toggleAttribute('data-pending',weatherLoading);
}
async function fetchWeather(){if(weatherLoading)return;weatherLoading=true;updateWeatherButton();try{const names=['rhrread','warnsum','fnd'];const r=await Promise.all(names.map(async n=>{const res=await fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType='+n+'&lang=tc',{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('天氣服務未回應');return res.json();}));weather={current:r[0],warnings:r[1],forecast:r[2],at:Date.now()};localStorage.setItem('pos-weather',JSON.stringify(weather));weatherError='';}catch(e){weatherError=e.message;}finally{weatherLoading=false;updateWeatherButton();if(route==='display')renderDisplay();
 else if(route==='home'){const current=$('.home-overview .weather-panel');if(current){const expanded=current.querySelector('details')?.open;const template=document.createElement('template');template.innerHTML=weatherPanel();const panel=template.content.firstElementChild;const details=panel.querySelector('details');if(expanded&&details)details.open=true;current.replaceWith(panel);}}}}
const actions={
 'standby-complete':async b=>{b.disabled=true;try{await completeMemo(displayFeed().find(m=>m.id===b.dataset.id&&m.scope===b.dataset.scope),b.dataset.scope);await closeSheet();}finally{b.disabled=false;}},
 'standby-cash':()=>showSheet('現金管理',['DEPOSIT','WITHDRAW','TRANSFER','AUDIT'].map(t=>button('cash-new',TYPES[t],'cash','secondary',`data-type="${t}"`)).join('')),
 'standby-weather':()=>showSheet('香港天氣',weatherPanel()),
 'standby-options':()=>showSheet('展示選項',fullscreenButton()+button('standby-private',String(U.private)==='true'?'關閉私隱模式':'開啟私隱模式','settings')),
 'standby-private':async()=>{U.private=String(U.private)!=='true';saveUI();await closeSheet();renderDisplay();},
 'standby-memos':()=>showSheet('待辦備忘',button('quick-memo','新增備忘','plus')+displayControls()+displayNotes().map(m=>button('display-memo',esc(m.title),'memo','secondary',`data-id="${esc(m.id)}" data-scope="${esc(m.scope)}"`)).join('')),

 'all-notes':()=>{if(U.private===true||U.private==='true')return;showSheet('全部備忘',displayNotes().map(m=>`<article class="ambient-note"><strong>${esc(m.title)}</strong><p>${esc(m.note)}</p></article>`).join('')||'<p>暫時冇備忘</p>');},
 'home-loan':async()=>{await go('memos');if(route!=='memos')return;selectNotesView('loans');document.querySelector('loan-app')?.editor('lend');},
 'person-detail':b=>{if(U.private===true||U.private==='true')return;showSheet('借款人','<loan-app></loan-app>');const app=$('#sheet loan-app');app.filter='all';app.person=b.dataset.person||'';app.draw();app.querySelector('.borrower-profile-head')?.scrollIntoView({block:'nearest'});},
 'display-privacy':()=>{document.querySelectorAll('.sheet-ghost').forEach(el=>el.remove());$('#toast').classList.remove('show');U.private=!(U.private===true||U.private==='true');saveUI();renderDisplay();},
'notes-view':b=>selectNotesView(b.dataset.value),'quick-loan':()=>{selectNotesView('loans');document.querySelector('loan-app')?.editor('lend');},'jump-loans':()=>{selectNotesView('loans');return document.querySelector('#loan-records')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||U.motion==='off'?'instant':'smooth'});},'quick-start':async b=>{const v=b.dataset.value;if(v==='memo')return quickMemo();cashTab='record';await go('cash');cashEditor(v);},'resume-cash':async()=>{const t=S.drafts['cash-new']?.entry?.type;if(t){await go('cash');cashEditor(t);}},'library':libraryOpen,'sound-test':async()=>{audioContext??=new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();sound();},'home-pin':b=>{const k=b.dataset.scope+':'+b.dataset.id;meta[k]={...meta[k],pin:!meta[k]?.pin};localStorage.setItem('pos-memo-ui',JSON.stringify(meta));render();},'home-complete':b=>completeMemo(displayFeed().find(m=>m.id===b.dataset.id&&m.scope===b.dataset.scope),b.dataset.scope),'undo-memo':async()=>{if(!undoMemo)return;const u=undoMemo;undoMemo=null;const prev=memoScope;memoScope=u.scope;const m=memos().find(m=>m.id===u.id);if(m)await changeMemo(m,{done:u.done});memoScope=prev;render();toast('已復原');},'quick-memo':quickMemo,'display-memo':b=>{memoScope=b.dataset.scope;memoEditor(b.dataset.id);},home:()=>go('home'),settings:async()=>{if($('#sheet').open)await closeSheet();return go('settings');},display:()=>go('display'),'goto-cash':()=>go('cash'),'goto-memos':()=>go('memos'),'goto-cards':()=>go('cards'),search:searchPanel,weather:fetchWeather,'close-sheet':closeSheet,'cash-new':b=>cashEditor(b.dataset.type),'cash-tab':b=>{if(cashTab===b.dataset.value)return;cashTab=b.dataset.value;render();$('.cash-workspace-tabs .selected')?.focus({preventScroll:true});},'cash-history':()=>{cashTab='history';render();},box:b=>{box=+b.dataset.value;render();},transaction:b=>transaction(b.dataset.id),'revise-cash':b=>cashEditor('DEPOSIT',b.dataset.id),'cash-back':()=>cashEditor(cashEdit.type,cashDraftKey==='cash-new'?null:cashEdit.id),'discard-cash':()=>confirmSheet('放棄現金草稿？','只移除未保存輸入，交易歷史不受影響。',()=>update(s=>delete s.drafts[cashDraftKey])),'void-cash':b=>{const e=entries(S.revisions).find(x=>x.id===b.dataset.id);confirmSheet(e.voided?'恢復交易？':'作廢交易？','會追加修訂並核對後續庫存，原交易不會刪除。',()=>update(s=>{
 const current=entries(s.revisions).find(row=>row.id===e.id);
 if(!current||JSON.stringify(current)!==JSON.stringify(e))throw Error('交易已被其他頁面更改，請重新核對。');
 s.revisions=saveEntry(s.revisions,{...current,voided:!current.voided},current.voided?'恢復交易':'作廢交易');
 },true));},'memo-scope':async b=>{memoScope=b.dataset.value;if(memoScope==='cloud')await loadCloud();render();},'memo-filter':b=>{memoFilter=b.dataset.value;render();},'edit-memo':b=>memoEditor(b.dataset.id),'toggle-memo':async b=>{const m=memos().find(x=>x.id===b.dataset.id);await completeMemo(m,memoScope);},'delete-memo':b=>{const m=memos().find(x=>x.id===b.dataset.id);confirmSheet('刪除備忘？','內容會移至已刪除，可隨時還原。雲端備忘會同步刪除狀態。',()=>changeMemo(m,{deleted:true}));},'restore-memo':async b=>{await changeMemo(memos().find(x=>x.id===b.dataset.id),{deleted:false});render();},'discard-memo':b=>confirmSheet('放棄未保存修改？','原備忘內容會保留。',()=>update(s=>delete s.drafts[b.dataset.key])),backup,import:importPanel,raw:()=>download('PersonalOS-raw-storage.json',Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('pos-')||k===KEY).map(k=>[k,localStorage.getItem(k)]))),sync:async()=>{await loadCloud();syncPanel();},connect:async()=>{await loadCloud();await cloud.connect();syncPanel();},'retry-sync':async()=>{await cloud?.retry();await syncWeb();syncPanel();},invite:async()=>{const token=await cloud.invite();showSheet('私人配對碼',`<p>10 分鐘內喺另一部裝置輸入。唔會覆蓋已配對空間。</p><p style="word-break:break-all;font-size:20px;letter-spacing:2px;user-select:all">${token}</p>`,button('sync','返回配對','','secondary'));},join:async()=>{await cloud.join($('[name=pair-code]').value);syncPanel();},unlink:()=>confirmSheet('解除配對？','共享備忘保留於擁有人空間；訪客會失去存取權。先完成所有待送內容。',()=>cloud.unlink()),'private-scope':()=>{cloud.togglePrivate();toast('已切換備忘範圍');syncPanel();},'copy-conflict':b=>{cloud.copyConflict(b.dataset.op);syncPanel();},'enable-web':()=>{cloud.enableWeb();toast('正在讀取共用資料；權限錯誤會明確顯示');},'resolve-web':async()=>{const r=read('pos-web-conflict',null);if(!r)throw Error('目前沒有已記錄衝突');const merged=mergeWebData({revisions:S.revisions,cards:S.cards},JSON.parse(r.payload));await update(s=>{s.revisions=merged.revisions;s.cards=merged.cards;});localStorage.setItem('pos-web-base',r.version);localStorage.setItem('pos-web-dirty','1');localStorage.removeItem('pos-web-conflict');localStorage.removeItem('pos-web-packet');await syncWeb();syncPanel();},push:async()=>{await loadCloud();showSheet('背景通知',`<p>前景備忘更新已由資料監聽處理。背景推送需要原專案 Web Push 公開金鑰，以及部署 ZIP 內嘅通知函式及規則。</p>${field('vapid','Web Push 公開金鑰',localStorage.getItem('pos-vapid')||'')}<div class="notice">只啟用瀏覽器權限，唔代表伺服器已部署或通知已送達。</div>`,`<button class="primary" id="enable-push">啟用通知</button>`);$('#enable-push').onclick=async()=>{try{const v=$('[name=vapid]').value.trim();await cloud.enablePush(v);localStorage.setItem('pos-vapid',v);toast('通知訂閱已保存；仍需驗證伺服器發送');sheetExit($('#sheet'));}catch(e){sheetError(e);}};},'stop-toggle':()=>{if(stopState.start){stopState.elapsed+=Date.now()-stopState.start;stopState.start=0;}else stopState.start=Date.now();localStorage.setItem('pos-stopwatch',JSON.stringify(stopState));render();},'stop-lap':()=>{stopState.laps.push(stopState.elapsed+Date.now()-stopState.start);localStorage.setItem('pos-stopwatch',JSON.stringify(stopState));render();},'stop-reset':()=>confirmSheet('重設秒錶？','目前分段記錄會清除。',()=>{stopState={start:0,elapsed:0,laps:[]};localStorage.setItem('pos-stopwatch',JSON.stringify(stopState));})};
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;lastActive=Date.now();try{if(b.dataset.route){if($('#sheet').open)await closeSheet();await go(b.dataset.route);}else if(b.dataset.act)await actions[b.dataset.act]?.(b);}catch(err){if($('#sheet').open)sheetError(err);else toast(err.message||err);}});
$('#sheet').addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
document.addEventListener('keydown',e=>{lastActive=Date.now();if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();if(!document.querySelector('dialog[open]'))searchPanel();}});document.addEventListener('pointerdown',()=>lastActive=Date.now());document.addEventListener('input',()=>lastActive=Date.now());document.addEventListener('scroll',()=>lastActive=Date.now(),{passive:true});
window.addEventListener('hashchange',()=>go(location.hash.slice(1),false));$('.skip').onclick=e=>{e.preventDefault();$('#main').focus();};window.addEventListener('storage',e=>{if(e.key===KEY){try{S=overlayDrafts(validateState(JSON.parse(e.newValue)));if(!['loans','memos'].includes(route)&&!$('#sheet').open&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName))render();}catch{toast('另一頁資料更新異常，停止自動重載');}}});
let cloudPaintFrame=0,memoRefreshPending=false;
function scheduleCloudPaint(){
 if(cloudPaintFrame)return;
 cloudPaintFrame=requestAnimationFrame(()=>{
  cloudPaintFrame=0;
  setText($('#cloud-status'),cloud?.state.status||'');
  if(route!==document.body.dataset.page)return;
  if(route==='display'&&!document.querySelector('dialog[open]')){renderDisplay();return;}
  if(route!=='memos'||memoScope!=='cloud')return;
  const results=$('#memo-results');
  if(!results)return;
  if(results.contains(document.activeElement)||$('#sheet').open){
   memoRefreshPending=true;return;
  }
  memoRefreshPending=false;
  const template=document.createElement('template');
  template.innerHTML=memoPage();
  const nextResults=template.content.querySelector('#memo-results');
  if(results.innerHTML!==nextResults.innerHTML)results.replaceChildren(...nextResults.childNodes);
  setText($('#memo-cloud-status'),template.content.querySelector('#memo-cloud-status')?.textContent||'');
 });
}
document.addEventListener('focusout',()=>{if(memoRefreshPending)scheduleCloudPaint();});
$('#sheet').addEventListener('close',scheduleCloudPaint);
window.addEventListener('cloudchange',scheduleCloudPaint);
window.addEventListener('remotememo',e=>{
 sound();scheduleCloudPaint();toast(U.private===true||U.private==='true'?'有新備忘同步到此空間':'新備忘：'+e.detail.title);
});
window.addEventListener('online',()=>toast('網絡已恢復；等待同步確認'));window.addEventListener('offline',()=>toast('已離線，輸入會留喺本機'));document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastActive=Date.now();tick();scheduleDisplayFit();if(['home','display'].includes(route))requestWake();cloud?.heartbeat();}});
let clockTimer;
function scheduleClock(){clearTimeout(clockTimer);if(document.hidden)return;tick();clockTimer=setTimeout(scheduleClock,route==='stopwatch'&&stopState.start&&!document.hidden?100:1000-Date.now()%1000);}
document.addEventListener('visibilitychange',scheduleClock);
scheduleClock();setInterval(()=>{if(Number(U.idle)&&!['home','display'].includes(route)&&!document.hidden&&!(route==='memos'&&S.drafts['memo-compose-'+memoScope])&&!$('#sheet').open&&!document.querySelector('loan-app dialog[open]')&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&Date.now()-lastActive>Number(U.idle)*60000)go('display');},10000);
initStudio();render();const refreshWeather=()=>{if(!document.hidden&&S.settings.weather&&(!weather?.at||Date.now()-weather.at>=600000))fetchWeather();};refreshWeather();setInterval(refreshWeather,600000);document.addEventListener('visibilitychange',refreshWeather);if('serviceWorker'in navigator)setupUpdates();loadCloud().catch(()=>toast('同步模組未能載入，本機資料保留'));

window.addEventListener('pagehide',()=>{stashNav();saveUI();});
document.addEventListener('pointerdown',()=>{try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();audioContext.resume().catch(()=>{});}catch{}},{once:true});
setInterval(()=>{if($('#sheet').open||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;applySettings();const t=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()),day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong'}).format(new Date());if($('#night-reminder')&&t>=U.reminder&&night()&&U.reminded!==day){$('#night-reminder').textContent='☾ 夜深喇，記得休息。';U.reminded=day;saveUI();}},30000);

function bindDockOrder(){
 const rail=$('.living-dock');if(!rail)return;
 const buttons=$$('.dock-button[data-route]',rail);let dragged=null;
 const saveOrder=()=>{U.dockOrder=$$('.dock-button[data-route]',rail).map(b=>b.dataset.route);saveUI();};
 const move=(b,target)=>{const before=new Map($$('.dock-button',rail).map(e=>[e,e.getBoundingClientRect()]));const all=[...rail.children];rail.insertBefore(b,all.indexOf(b)<all.indexOf(target)?target.nextSibling:target);saveOrder();if(document.documentElement.dataset.motion==='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)before.forEach((r,e)=>{const n=e.getBoundingClientRect();e.animate([{transform:`translate(${r.x-n.x}px,${r.y-n.y}px)`},{transform:'none'}],{duration:250,easing:'cubic-bezier(.2,.8,.2,1)'});});};
 buttons.forEach(b=>{b.draggable=matchMedia('(pointer:fine)').matches;b.addEventListener('dragstart',e=>{dragged=b;b.classList.add('dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',b.dataset.route);});b.addEventListener('dragover',e=>{if(dragged&&dragged!==b){e.preventDefault();b.classList.add('drop-target');}});b.addEventListener('dragleave',()=>b.classList.remove('drop-target'));b.addEventListener('drop',e=>{e.preventDefault();b.classList.remove('drop-target');if(dragged&&dragged!==b)move(dragged,b);});b.addEventListener('dragend',()=>{buttons.forEach(e=>e.classList.remove('dragging','drop-target'));dragged=null;});});
 const edit=document.createElement('button');edit.className='text-button dock-reorder';edit.textContent='排列常用程式';edit.onclick=()=>{showSheet('排列常用程式',`<p>拖曳適用滑鼠；手機及鍵盤可用以下按鈕。只改此裝置嘅入口次序。</p><div id="dock-order"></div>`);const draw=()=>{$('#dock-order').innerHTML=$$('.dock-button[data-route]',rail).map((b,i,a)=>`<div class="dock-order-actions"><strong>${esc(b.textContent)}</strong><button data-order="${b.dataset.route}" data-dir="-1" ${i===0?'disabled':''}>向前</button><button data-order="${b.dataset.route}" data-dir="1" ${i===a.length-1?'disabled':''}>向後</button></div>`).join('');$$('[data-order]').forEach(b=>b.onclick=()=>{const a=$$('.dock-button[data-route]',rail),el=a.find(e=>e.dataset.route===b.dataset.order),target=a[a.indexOf(el)+Number(b.dataset.dir)];if(target)move(el,target);draw();});};draw();};rail.parentElement.append(edit);
}

let viewportFrame=0;
function scheduleSheetViewport(){if(!viewportFrame)viewportFrame=requestAnimationFrame(()=>{viewportFrame=0;resizeCashViewport();});}
function resizeCashViewport(){const v=window.visualViewport;const z=Number(S.settings.font)||1;document.documentElement.style.setProperty('--cash-vh',((v?.height||innerHeight)/z)+'px');document.documentElement.style.setProperty('--cash-top',((v?.offsetTop||0)/z)+'px');document.documentElement.toggleAttribute('data-keyboard-open',Boolean(v&&v.scale===1&&innerHeight-v.height>110));}window.visualViewport?.addEventListener('resize',scheduleSheetViewport);window.visualViewport?.addEventListener('scroll',scheduleSheetViewport);window.addEventListener('resize',scheduleSheetViewport);resizeCashViewport();

function updateStorageStatus(){const labelEl=$('[data-loan-sync-label]');if(labelEl)setText(labelEl,loanSyncStatus());const el=document.querySelector('[data-storage-status]');if(!el)return;let label='已保存於本機 · 未啟用雲端同步';if(localStorage.getItem('pos-web-sync')==='1'){label=localStorage.getItem('pos-web-conflict')?'已保存於本機 · 同步待處理':localStorage.getItem('pos-web-dirty')==='1'?'已保存於本機 · '+(navigator.onLine?'等待同步':'離線待同步'):cloud?.state.web?'雲端版本已讀取 · 本機沒有待送變更':'已保存於本機 · 等待雲端確認';if(cloud?.state.webStatus)label+=' · '+cloud.state.webStatus.replace('與 SD 卡','');}el.textContent=label;}setInterval(updateStorageStatus,1000);
async function setupUpdates(){try{const reg=await navigator.serviceWorker.register('./sw.js');let approved=false;function offer(){if(!reg.waiting||document.querySelector('#pwa-update'))return;const b=document.createElement('button');b.id='pwa-update';b.className='pwa-update';b.textContent='有新版 · 按此更新';b.onclick=async()=>{if(document.querySelector('#sheet')?.open||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){toast('請先返回列表；草稿會保留，再按更新。');return;}approved=true;b.disabled=true;b.textContent='正在更新…';reg.waiting.postMessage({type:'ACTIVATE_UPDATE'});};document.body.append(b);}offer();reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer();});});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(approved)location.reload();});}catch{toast('離線快取未能啟用，請保持連線');}}

function fullscreenButton(){return `<button type="button" class="fullscreen-toggle" data-fullscreen aria-label="${(document.fullscreenElement||document.webkitFullscreenElement)?'退出全螢幕':'進入全螢幕'}" aria-pressed="${!!(document.fullscreenElement||document.webkitFullscreenElement)}"><span aria-hidden="true">⛶</span><span class="fullscreen-label">${(document.fullscreenElement||document.webkitFullscreenElement)?'退出全螢幕':'全螢幕'}</span></button>`;}
function syncFullscreen(){document.querySelectorAll('[data-fullscreen]').forEach(b=>{const active=!!(document.fullscreenElement||document.webkitFullscreenElement);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',active?'退出全螢幕':'進入全螢幕');b.querySelector('.fullscreen-label').textContent=active?'退出全螢幕':'全螢幕';});resizeCashViewport();}
document.addEventListener('fullscreenchange',syncFullscreen);document.addEventListener('webkitfullscreenchange',syncFullscreen);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-fullscreen]');if(!b)return;try{if(document.fullscreenElement||document.webkitFullscreenElement){const exit=document.exitFullscreen||document.webkitExitFullscreen;await exit.call(document);}else{const root=document.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen;if(enter)await enter.call(root);else toast('此瀏覽器未支援全螢幕；可加入主畫面後開啟。');}syncFullscreen();}catch{toast('瀏覽器未能切換全螢幕。');}});
function fitDisplayViewport(){const v=window.visualViewport;const height=v&&v.scale===1?v.height:innerHeight;document.documentElement.style.setProperty('--display-height',height+'px');scheduleDisplayFit();}
window.visualViewport?.addEventListener('resize',fitDisplayViewport);window.addEventListener('resize',fitDisplayViewport);document.addEventListener('fullscreenchange',fitDisplayViewport);document.addEventListener('webkitfullscreenchange',fitDisplayViewport);fitDisplayViewport();

document.addEventListener('toggle',e=>{if(e.target.matches?.('.weather-outlook'))scheduleDisplayFit();},true);
document.fonts?.ready.then(scheduleDisplayFit);
window.addEventListener('displayrepayment',e=>{
 if(route!=='display')return;
 toast('還款已保存於本機');
 const summary=$('loan-summary');
 if(summary?.hasAttribute('private'))return;
 const card=[...(summary?.querySelectorAll('[data-borrower]')||[])].find(el=>el.dataset.borrower===e.detail.person);
 (card||summary?.querySelector('.display-loan-head'))?.classList.add('display-repay-saved');
});
