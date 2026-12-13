import {weather} from "./weather.mjs?v=spa1"
export function ui(scope){
const {go,signal,every}=scope;
(() => {
const html=document.documentElement
const $=selector=>document.querySelector(selector)
const page=location.pathname.split('/').pop().replace('.html','')
const pref=(name,fallback=false)=>JSON.parse(window.account.getItem('ui:'+name)??JSON.stringify(fallback))
const put=(name,value)=>window.account.write('ui:'+name,JSON.stringify(value))
const system=matchMedia('(prefers-color-scheme: light)')
function theme(){
  const mode=pref('theme','深色')
  html.dataset.light=mode==='淺色'||(mode==='跟隨系統'&&system.matches)
  html.dataset.still=pref('減少動態效果')
}
theme()
system.addEventListener('change',theme,{signal})
window.addEventListener('storage',theme,{signal})
window.addEventListener('pageshow',theme,{signal})
const today=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
function btn(label,fn,cls='btn'){
  const b=document.createElement('button')
  b.type='button'
  b.className=cls
  b.textContent=label
  b.onclick=fn
  return b
}
function pop(title){
  const layer=document.createElement('div')
  layer.className='overlay picker'
  layer.innerHTML='<section role="dialog" aria-modal="true" class="modal"><header><h2></h2></header><div class="modal-body"></div></section>'
  const prev=document.activeElement
  const close=()=>{layer.remove();prev?.focus()}
  layer.querySelector('h2').textContent=title
  layer.querySelector('header').append(btn('關閉',close))
  layer.onkeydown=e=>{if(e.key==='Escape') close()}
  layer.onclick=e=>{if(e.target===layer) close()}
  document.body.append(layer)
  layer.querySelector('button').focus()
  return {body:layer.querySelector('.modal-body'),close}
}
function list(parent,options,current,choose){
  for(const option of options) parent.append(btn(option+(current===option?'　✓':''),()=>choose(option),'row choice'))
}
function menu(title,options,current,choose){
  const {body,close}=pop(title)
  list(body,options,current,v=>{choose(v);close()})
}
function calendar(parent,value,choose){
  const date=new Date((value||today())+'T12:00:00')
  date.setDate(1)
  function draw(){
    const month=date.getMonth(),year=date.getFullYear()
    parent.innerHTML='<div class="row"></div><div class="calendar"></div>'
    const move=n=>{date.setMonth(month+n);draw()}
    parent.firstChild.append(btn('‹',()=>move(-1)),year+' 年 '+(month+1)+' 月',btn('›',()=>move(1)))
    const grid=parent.lastChild
    for(const d of '日一二三四五六') grid.append(Object.assign(document.createElement('small'),{textContent:d}))
    for(let i=0;i<date.getDay();i++) grid.append(document.createElement('span'))
    for(let i=1;i<=new Date(year,month+1,0).getDate();i++){
      const iso=[year,String(month+1).padStart(2,'0'),String(i).padStart(2,'0')].join('-')
      grid.append(btn(i,()=>choose(iso),iso===(value||today())?'btn primary':'btn'))
    }
    parent.append(btn('今日',()=>choose(today())))
  }
  draw()
}
window.pickDate=(value,choose)=>{
  const {body,close}=pop('選擇日期')
  calendar(body,value,v=>{choose(v);close()})
}
function toggle(label,initial=false,change=()=>{}){
  const b=btn('',null,'toggle')
  b.setAttribute('role','switch')
  b.setAttribute('aria-label',label)
  const paint=()=>b.setAttribute('aria-checked',label==='深色模式'?html.dataset.light!=='true':pref(label,initial))
  paint()
  b.onclick=async()=>{
    const on=b.getAttribute("aria-checked")!=="true"
    await put(label,on)
    await change(on)
    theme()
    paint()
  }
  return b
}
function row(root,label,control){
  const el=document.createElement('div')
  el.className='row'
  el.append(label,control)
  root.append(el)
}
const modes=['深色','淺色','跟隨系統']
function settings(root){
  root.innerHTML='<h1>設定</h1><h2>外觀與操作</h2>'
  row(root,'深色模式',toggle('深色模式',html.dataset.light!=='true',async on=>{
    await put('theme',on?'深色':'淺色');theme();settings(root)
  }))
  row(root,'減少動態效果',toggle('減少動態效果'))
  row(root,'展示私隱模式',toggle('展示私隱模式'))
  root.insertAdjacentHTML('beforeend','<a class="row" href="appearance.html">外觀　›</a><h2>資料儲存</h2><p>使用 Google 帳戶同步。</p>')
  root.append(btn('匯出雲端資料',()=>{
    const data=Object.entries(window.account.export())
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(data))],{type:'application/json'}))
    a.download='PersonalOS-'+today()+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }))

}
async function setMode(v){
  await put('theme',v);theme();await put('深色模式',html.dataset.light!=='true')
}
const cashKey='personalos2-cash'
const boxes=['主要保管箱','臨時保管箱']
const cents=[100000,50000,10000,5000,2000,1000,1000,500,200,100,50,20,10]
const denom=i=>i>9?['五毫','兩毫','一毫'][i-10]:'$'+cents[i]/100+(i<6?' 紙幣':' 硬幣')
const total=counts=>counts.reduce((sum,n,i)=>sum+n*cents[i],0)
const money=n=>'HK$ '+(n/100).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2})
const load=()=>JSON.parse(window.account.getItem(cashKey))||{
  stock:boxes.map(()=>cents.map(()=>0)),log:[]}
const actions={deposit:'存入',withdraw:'提取',transfer:'轉移',audit:'盤點'}
const sumAll=data=>data.stock.reduce((s,a)=>s+total(a),0)
function chart(root,data){
  const sum=sumAll(data)
  const notes=data.stock.reduce((s,a)=>s+total(a.slice(0,6)),0)
  root.insertAdjacentHTML('beforeend','<h2>庫存分布</h2>')
  function bar(name,n,max){
    row(root,name,money(n))
    const line=document.createElement('div')
    line.className='meter'
    line.style.setProperty('--share',(max?n/max*100:0)+'%')
    root.append(line)
  }
  bar('紙幣',notes,sum)
  bar('硬幣',sum-notes,sum)
  const period=btn('近 7 日',()=>menu('統計期間',['近 7 日','近 30 日','全部'],period.textContent,v=>{period.textContent=v;draw()}))
  row(root,'存提分析',period)
  const plot=document.createElement('div')
  root.append(plot)
  function draw(){
    const days=parseInt(period.textContent.slice(2))
    const since=days?Date.parse(today())-(days-1)*86400000:0
    const sumFor=kind=>data.log.filter(t=>t.kind===kind&&Date.parse(t.date)>=since&&t.date<=today()).reduce((s,t)=>s+t.amount,0)
    const income=sumFor('deposit'),expense=sumFor('withdraw')
    plot.replaceChildren()
    for(const [label,n,color] of [['存入',income,'--in'],['提取',expense,'--out']]){
      row(plot,label,money(n))
      const line=document.createElement('div')
      line.className='meter'
      line.style.setProperty('--share',100*n/Math.max(1,income,expense)+'%')
      line.style.setProperty('--bar','var('+color+')')
      plot.append(line)
    }
    row(plot,'淨流入',money(income-expense))
  }
  draw()
}
const categories=['紙幣','硬幣','毫子']
const category=i=>i<6?0:i<10?1:2
const palette=['#f6c55f','#d59a70','#ff8588','#75dbac','#7cbfff','#c7a2ff']
// Outside diameters in mm, ordered like the coin entries in cents.
const diameters=[24,27,28,25.5,22.5,19,17.5]
function coinSample(i){
  const holder=document.createElement('span')
  holder.className='coin-slot'
  holder.setAttribute('aria-hidden','true')
  const coin=document.createElement('b')
  coin.className='hk-coin'
  const diameter=diameters[i-6]
  coin.style.setProperty('--ratio',diameter/28)
  if(i>=10) coin.classList.add('brass')
  if(i===6) coin.classList.add('two-tone')
  if(i===7) coin.classList.add('thick')
  if(i===8||i===11){
    const inner=i===8?26.3:18
    const outline=Array.from({length:144},(_,point)=>{
      const angle=point*Math.PI/72
      const radius=50*(1-(1-inner/diameter)*(1+Math.cos(12*angle))/2)
      return (50+radius*Math.cos(angle))+'% '+(50+radius*Math.sin(angle))+'%'
    })
    coin.style.clipPath='polygon('+outline.join(',')+')'
  }
  coin.dataset.unit=i>=10?'CENTS':i===9?'DOLLAR':'DOLLARS'
  coin.textContent=i>=10?cents[i]:cents[i]/100
  holder.append(coin)
  return holder
}
function denominationRow(root,i,detail,control){
  const label=document.createElement('span')
  label.className='denomination'
  if(i<6){
    const sample=document.createElement('b')
    sample.className='banknote'
    sample.style.setProperty('--paper',palette[i])
    sample.textContent=(cents[i]/100).toLocaleString('en-HK')
    sample.setAttribute('aria-hidden','true')
    label.append(sample)
  } else label.append(coinSample(i))
  const text=document.createElement('span')
  text.textContent=denom(i)
  const hint=document.createElement('small')
  hint.textContent=detail
  text.append(hint)
  label.append(text)
  row(root,label,control)
}
function categoryNav(root,indices,selected,change){
  const tabs=document.createElement('div')
  tabs.className='currency-tabs'
  categories.forEach((name,id)=>{
    if(!indices.some(i=>category(i)===id)) return
    const tab=btn(name,()=>change(id),'currency-tab')
    tab.setAttribute('aria-pressed',selected===id)
    tabs.append(tab)
  })
  root.append(tabs)
}
function dashboard(root){
  const data=load()
  root.innerHTML='<h1>現金管理</h1><nav class="currency-tabs"></nav>'
  const sections={cash:'總覽',transactions:'交易紀錄',analytics:'圖表分析'}
  for(const [id,label] of Object.entries(sections)){
    const a=document.createElement('a')
    a.href=id+'.html'
    a.textContent=label
    a.className='currency-tab'
    if(page===id || (page==='vault'&&id==='cash')) a.setAttribute('aria-current','page')
    root.querySelector('nav').append(a)
  }
  if(page==='analytics') return chart(root,data)
  if(page==='vault'){
    const index=location.search==='?box=1'?1:0
    row(root,boxes[index],money(total(data.stock[index])))
    const indices=cents.map((_,i)=>i).filter(i=>data.stock[index][i])
    const inventory=document.createElement('section')
    root.append(inventory)
    function show(group){
      inventory.replaceChildren()
      categoryNav(inventory,indices,group,show)
      for(const i of indices.filter(i=>category(i)===group)){
        const n=data.stock[index][i]
        denominationRow(inventory,i,n+(i<6?' 張':' 枚'),money(n*cents[i]))
      }
    }
    if(indices.length) show(category(indices[0]))
    else inventory.textContent='暫無庫存'
    return
  }
  if(page==='cash'){
    root.insertAdjacentHTML('beforeend','<small>現金結餘</small><div class="stat">'+money(sumAll(data))+'</div><div class="actions"></div>')
    for(const [id,label] of Object.entries(actions)) $('.actions').insertAdjacentHTML('beforeend','<a href="'+id+'.html" class="btn '+(id==='deposit'?'income':id==='withdraw'?'expense':'')+'">'+label+'</a> ')
    root.insertAdjacentHTML('beforeend','<h2>保管箱</h2>')
    boxes.forEach((name,i)=>root.insertAdjacentHTML('beforeend','<a class="row" href="vault.html?box='+i+'">'+name+'<strong>'+money(total(data.stock[i]))+'　›</strong></a>'))
    return
  }
  for(const t of data.log.slice(0,page==='cash'?5:undefined)){
    const detail=btn(money(t.amount),()=>{
      const {body}=pop((actions[t.kind]||'期初庫存')+' · '+t.date)
      row(body,'保管箱',boxes[t.box]+(t.kind==='transfer'?' → '+boxes[1-t.box]:''))
      t.counts.forEach((n,i)=>{if(n) denominationRow(body,i,'× '+n,money(n*cents[i]))})
    })
    row(root,t.date+' · '+(actions[t.kind]||'期初庫存'),detail)
  }
  if(!data.log.length) row(root,'暫無交易','')
}
function cashForm(root){
  const data=load()
  const params=new URLSearchParams(location.search)
  let box=params.get('box')==='1'?1:0,date=params.get('date')||today(),counts,review=false
  const apply=$('#apply')
  const audit=page==='audit'
  const limited=page==='withdraw'||page==='transfer'
  let group=Number(params.get('category'))||0
  function reset(){
    counts=audit?[...data.stock[box]]:cents.map(()=>0)
    draw()
  }
  function draw(){
    root.replaceChildren()
    const pick=btn(boxes[box]+'　⌄',()=>menu('保管箱',boxes,boxes[box],v=>{
      if(box!==boxes.indexOf(v)){box=boxes.indexOf(v);reset()}
    }))
    row(root,'保管箱',review?boxes[box]:pick)
    if(page==='transfer') row(root,'轉入',boxes[1-box])
    row(root,'交易日期',review?date:btn(date+'　⌄',()=>window.pickDate(date,v=>{date=v;draw()})))
    const stock=data.stock[box]
    const available=cents.map((_,i)=>i).filter(i=>review?counts[i]:!limited||stock[i]>0)
    if(!review && available.length){
      if(!available.some(i=>category(i)===group)) group=category(available[0])
      categoryNav(root,available,group,id=>{group=id;draw()})
    }
    if(!available.length) row(root,audit?'全部清零':'此箱暫無現金','')
    for(const i of available){
      if(review){denominationRow(root,i,'× '+counts[i],money(cents[i]*counts[i]));continue}
      if(category(i)!==group) continue
      const tools=document.createElement('div')
      tools.className='counter'
      const quantity=document.createElement('input')
      quantity.inputMode='numeric'
      quantity.setAttribute('aria-label',denom(i)+'數量')
      quantity.value=counts[i]
      const max=limited?stock[i]:999999
      const set=n=>{
        counts[i]=Math.min(max,Math.max(0,n))
        quantity.value=counts[i]
        minus.disabled=!counts[i]
        plus.disabled=counts[i]>=max
        update()
      }
      const minus=btn('−',()=>set(counts[i]-1))
      const plus=btn('＋',()=>set(counts[i]+1))
      quantity.oninput=()=>{if(quantity.value)set(Number(quantity.value.replace(/\D/g,'').slice(0,6)))}
      quantity.onblur=()=>set(Number(quantity.value))
      tools.append(minus,quantity,plus)
      denominationRow(root,i,'庫存 '+stock[i]+(i<6?' 張':' 枚'),tools)
      set(counts[i])
    }
    if(!review && available.length){
      const summary=document.createElement('small')
      summary.id='count-summary'
      root.append(summary)
    }
    if(review) root.append(btn('返回修改',()=>{review=false;draw()}))
    update()
  }
  function update(){
    const summary=$('#count-summary')
    if(summary) summary.textContent=categories.map((name,id)=>{
      const count=counts.reduce((sum,n,i)=>sum+(category(i)===id?n:0),0)
      return count?name+' × '+count:''
    }).filter(Boolean).join('　·　') || '未選取面額'
    apply.disabled=!audit&&!total(counts)
    apply.textContent=(review?'確認儲存 ':'核對 ')+money(total(counts))
  }
  apply.onclick=async()=>{
    if(!review){review=true;draw();root.parentNode.scrollTop=0;return}
    apply.disabled=true
    const commit=async()=>{
      if(JSON.stringify(load())!==JSON.stringify(data)) throw Error('庫存已更新，請重新開啟')
      const next=structuredClone(data)
      counts.forEach((n,i)=>{
        next.stock[box][i]=audit?n:data.stock[box][i]+(limited?-n:n)
        if(page==='transfer') next.stock[1-box][i]+=n
      })
      next.log.unshift({kind:page,box,date,amount:total(counts),counts})
      await window.account.write(cashKey,JSON.stringify(next))
    }
    try{
      if(navigator.locks) await navigator.locks.request(cashKey,commit)
      else await commit()
      go('cash.html',true)
    } catch(error){row(root,error.message,'');apply.disabled=false}
  }
  reset()
}
function display(root){
  const privateMode=page==='display-private'||pref('展示私隱模式')
  root.innerHTML='<div class="standby-top"><a href="home.html">‹ 中控台</a><a href="settings.html">設定　›</a></div><div class="standby-grid"><div><time></time><p></p><a href="weather.html">香港天文台 · 載入中</a></div><section><h2>尚未還款</h2></section></div>'
  function tick(){
    const now=new Date()
    const format=options=>now.toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong',...options})
    $('time').textContent=format({hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
    $('.standby-grid p').textContent=format({month:'long',day:'numeric',weekday:'long'})
  }
  tick()
  every(tick,10000)
  const panel=root.querySelector('section')
  if(pref('保持螢幕常亮') && navigator.wakeLock){
    const keepAwake=()=>navigator.wakeLock.request('screen').then(lock=>signal.aborted?lock.release():signal.addEventListener('abort',()=>lock.release())).catch(()=>{})
    keepAwake()
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)keepAwake()},{signal})
  }
  $('.standby-top').append(btn('全螢幕',()=>document.fullscreenElement?document.exitFullscreen():html.requestFullscreen?.()))
  if(privateMode){panel.textContent='私隱模式 · 姓名及金額已隱藏';return}
  const balances=document.createElement('div')
  panel.append(balances)
  async function refresh(remote=[]){
    try {
      const {ledger,mergeLoans}=await import('../loans-core.mjs')
      const local=JSON.parse(window.account.getItem('personalos2-loan-ledger')||'[]')
      const ops=[]
      const account=ledger(mergeLoans(mergeLoans(local,ops),remote))
      const unpaid=new Map()
      for(const loan of account.loans) {
        if(loan.balance>0) unpaid.set(loan.person,(unpaid.get(loan.person)||0)+loan.balance)
      }
      balances.replaceChildren()
      for(const [person,n] of unpaid) row(balances,person,money(n))
      if(!unpaid.size) balances.textContent='目前帳簿暫無未還款項'
    }catch {balances.textContent='未能讀取帳簿'}
  }
  if(location.protocol==='file:') balances.textContent='請用本機網站讀取帳簿'
  else {
    refresh()
    window.addEventListener('storage',()=>refresh(),{signal})
  }
  panel.insertAdjacentHTML('beforeend','<a class="row" href="loans.html">借還款明細　›</a><a class="row" href="cash.html">現金　'+money(sumAll(load()))+'</a><a class="row" href="memos.html">今日待辦　›</a>')
}
;(()=>{
  const root=$('#workspace')
  if(page==='display'||page==='display-private') $('.standby-exit')?.remove()
  if(page==='display-options'&&pref('展示私隱模式')){
    const background=$('.standby-shell')
    background.replaceChildren()
  }
  const op=$('#operation')
  const apply=$('#apply')
  html.dataset.page=page
  if(root){
    if(page==='settings') settings(root)
    else if(page==='appearance'){
      root.innerHTML='<a href="settings.html">‹ 設定</a><h1>外觀</h1>'
      list(root,modes,pref('theme','深色'),async v=>{await setMode(v);go(location.href,true)})
    } else if(page==='stopwatch'){
      root.innerHTML='<h1>秒錶</h1><div class="stat"></div>'
      let elapsed=0,start=null
      const toggleTimer=btn('開始',()=>{
        if(start===null){start=performance.now();toggleTimer.textContent='暫停'}
        else{elapsed+=performance.now()-start;start=null;toggleTimer.textContent='繼續'}
      },'btn primary')
      root.append(toggleTimer,btn('重設',()=>{start=null;elapsed=0;toggleTimer.textContent='開始'}))
      every(()=>$('.stat').textContent=((elapsed+(start===null?0:performance.now()-start))/1000).toFixed(2)+' 秒',40)
    } else if(page.startsWith('display')||page==='weather') display(root)
    else if(op) root.textContent='現金管理'
    else dashboard(root)
  }
  const weatherLink=$('a[href="weather.html"]')
  if(weatherLink || page==='weather'){
    if(weatherLink) weatherLink.href='weather.html?from='+page
    if(page==='weather'){
      const origin=new URLSearchParams(location.search).get('from')
      if(['clock','display','display-private','home'].includes(origin)){
        for(const a of document.querySelectorAll('.modal a')) a.href=origin+'.html'
      }
    }
    try{weather(scope)}catch{
      const target=$('#hko-detail')||weatherLink
      target.textContent='香港天文台 · 暫未能取得資料'
    }
  }
  if(op){
    if(page==='calendar'){
      let selected=today()
      const draw=()=>calendar(op,selected,v=>{selected=v;draw()})
      draw()
      apply.textContent='選擇日期'
      apply.onclick=()=>go('deposit.html?date='+selected)
    } else if(page==='theme-menu'||page==='vault-menu'){
      const options=page==='theme-menu'?modes:boxes
      let selected=page==='theme-menu'?pref('theme','深色'):boxes[0]
      function draw(){
        op.replaceChildren()
        list(op,options,selected,v=>{selected=v;draw()})
      }
      draw()
      apply.textContent='套用'
      apply.onclick=()=>{
        if(page==='theme-menu'){setMode(selected);go('appearance.html')}
        else go('deposit.html?box='+boxes.indexOf(selected))
      }
    } else cashForm(op)
  }
  for(const sw of document.querySelectorAll('.switch')){
    const name=sw.closest('.row').firstElementChild.firstElementChild.textContent.trim()
    const label=name.split('隱藏')[0].trim()
    const control=toggle(label,false,on=>{
      if(label==='全螢幕'){
        if(on) html.requestFullscreen?.().catch(()=>put(label,false))
        else if(document.fullscreenElement) document.exitFullscreen()
      }
    })
    ;(sw.closest('a')||sw).replaceWith(control)
  }
  if(page==='display-options'){
    const full=document.querySelector('[aria-label="全螢幕"]')
    if(full) full.closest('.row').remove()
  }
  const choices={'主題':modes,'視覺品質':['自動','高','省電'],'動畫風格':['細緻流動','簡約','關閉'],'還款分配':['自動分配','最早借款優先'],'加入另一個姓名':['借款人 A','借款人 B']}
  if(['repay-review','pay-b-review'].includes(page)){
    const parent=page.replace('-review','')
    row($('.modal-body'),'還款日期',sessionStorage.getItem('preview-date:'+parent+'還款日期')||today())
  }
  for(const field of document.querySelectorAll('.field-view')){
    const label=field.previousElementSibling.textContent
    if(label==='還款分配') field.replaceChildren()
    if(label.includes('日期')||label==='到期日'){
      const dateKey='preview-date:'+page+label
      const pick=btn((sessionStorage.getItem(dateKey)||today())+'　⌄',()=>window.pickDate(pick.textContent.slice(0,10),v=>{
        sessionStorage.setItem(dateKey,v)
        pick.textContent=v+'　⌄'
      }))
      field.replaceWith(pick)
    } else if(choices[label]&&!field.querySelector('a')){
      const key=label==='主題'?'theme':label
      const pick=btn(pref(key,choices[label][0])+'　⌄',()=>menu(label,choices[label],pref(key,choices[label][0]),v=>{
        if(key==='theme')setMode(v)
        else put(key,v)
        pick.textContent=v+'　⌄'
      }))
      field.replaceWith(pick)
    }
  }
})()
})()

;(()=>{
  const clock=document.querySelector('.hero-time')
  if(!clock)return
  function tick(){
    const now=new Date()
    clock.textContent=now.toLocaleTimeString('en-GB',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit'})
    clock.nextElementSibling.textContent=now.toLocaleDateString('zh-HK',{timeZone:'Asia/Hong_Kong',month:'long',day:'numeric',weekday:'long'})
  }
  tick()
  every(tick,5000)
})()

}
