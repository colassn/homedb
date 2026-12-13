import {cents,allocate,resolvePerson,ledger} from '../loans-core.mjs'
export function editor({events,person,repay,commit,ready}){
  const $=s=>document.querySelector(s)
  const next=$('#advance')
  const root=$('#lending')
  const entry={at:Date.now(),amount:'',due:'',note:''}
  const date=at=>new Date(at).toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong'})
  const money=n=>'HK$ '+(n/100).toLocaleString('en-HK',{minimumFractionDigits:2})
  const cancel=$('.modal footer a')
  const close=$('.modal header a')
  const heading=$('#dialog-title')
  const name=repay?'收款':'借出'
  const back=person?'borrower.html?person='+encodeURIComponent(person):'loans.html'
  close.href=cancel.href=back
  heading.textContent=repay?'記錄還款':'新增借出'
  next.textContent='核對'+name
  root.innerHTML = `
    <small id="stamp"></small>
    <label>借出給<input id="person" maxlength="100" placeholder="輸入姓名或選擇最近對象"></label>
    <div id="people"></div>
    <div class="row"><span>借出金額</span><output class="expense"></output></div>
    <div id="presets"></div><div id="digits"></div>
    <div class="extras"><label>到期日（選填）<input id="due" placeholder="YYYY-MM-DD" maxlength="10"></label>
    <label>備註（選填）<input id="note" maxlength="140" placeholder="用途"></label></div>
    <small role="alert"></small>`
  $('#stamp').textContent = date(entry.at)+' · 香港時間'
  $('#due').readOnly=true
  $('#due').onclick=()=>window.pickDate($('#due').value,value=>$('#due').value=value)
  for (const id of ['person','due','note']) $('#'+id).value=entry[id]
  function choice(parent,label,fn) {
    const b=document.createElement('button')
    b.type='button'
    b.textContent=label
    b.onclick=fn
    $(parent).append(b)
    return b
  }
  const picker=$('#people')
  $('#person').value=person
  const allocation=document.createElement('div')
  let loanId=''
  if(repay){
    $('#person').readOnly=true
    $('#person').parentNode.firstChild.textContent='收款對象'
    $('#due').parentNode.hidden=true
    $('output').previousElementSibling.textContent='收回金額'
    picker.after(allocation)
  }
  function refresh(){
    picker.replaceChildren()
    const loans=ledger(events()).loans
    if(repay){
      const open=loans.filter(l=>l.person===person&&l.balance)
      const balance=open.reduce((n,l)=>n+l.balance,0)
      picker.append('尚欠 '+money(balance))
      if(balance) choice('#people','全部收回',()=>{loanId='';entry.amount=(balance/100).toFixed(2);update()})
      allocation.replaceChildren()
      const select=document.createElement('div')
      select.id='allocations'
      allocation.append(select)
      for(const l of [null,...open]){
        const id=l?.id||''
        const label=l?date(l.at)+' · '+money(l.balance):'最早借款優先'
        const option=choice('#allocations',label,()=>{loanId=id;refresh()})
        option.setAttribute('aria-pressed',String(id===loanId))
      }
    }else{
      const names=[...new Set(loans.sort((a,b)=>b.at-a.at).map(l=>l.person))].slice(0,6)
      if(names.length) picker.append('最近')
      for(const n of names) choice('#people',n,()=>{$('#person').value=n;update()})
    }
    update()
  }
  function update() {
    for(const b of document.querySelectorAll('#people button')) b.setAttribute('aria-pressed',b.textContent===$('#person').value.trim())
    $('output').textContent='HK$ '+(entry.amount||'0.00')
    next.disabled=!ready() || !$('#person').value.trim() || !(Number(entry.amount)>0)
  }
  $('#person').oninput=update
  for(const value of [100,200,500,1000]) choice('#presets','$'+value,()=>{entry.amount=String(value);update()})
  choice('#presets','清除',()=>{entry.amount='';update()})
  for(const key of '123456789.0⌫') {
    choice('#digits',key,()=>{
      let value=key==='⌫'?entry.amount.slice(0,-1):entry.amount+key
      if(value==='.') value='0.'
      value=value.replace(/^0(?=\d)/,'')
      if(/^\d{0,9}(\.\d{0,2})?$/.test(value)) entry.amount=value
      update()
    })
  }

  const fields=document.createElement('div')
  while(root.firstChild) fields.append(root.firstChild)
  fields.className='entry-fields'
  root.append(fields)
  const review=document.createElement('div')
  root.append(review)
  let pending
  let saving=false
  const error=$('[role=alert]')
  root.append(error)
  function edit(){
    if(saving) return
    pending=null
    review.replaceChildren()
    fields.hidden=false
    heading.textContent=repay?'記錄還款':'新增借出'
    next.textContent='核對'+name
    cancel.textContent='返回'
    cancel.onclick=null
    error.textContent=''
    refresh()
  }
  function check(){
    const at=repay?Date.now():entry.at
    const event={id:crypto.randomUUID(),type:repay?'repay':'lend',at,recorded:Date.now(),
      amount:cents(entry.amount),person:resolvePerson($('#person').value,events()),note:$('#note').value.trim()}
    if(!event.person) throw Error('請輸入姓名')
    if(repay){
      event.parts=allocate(events(),event.person,event.amount,at,loanId)
      event.method='未指定'
    }else event.due=$('#due').value
    const lines=[['對象',event.person],[name,money(event.amount)],['時間',date(at)]]
    if(event.due)lines.push(['到期日',event.due])
    if(event.note)lines.push(['備註',event.note])
    const loans=ledger(events()).loans
    for(const part of event.parts||[]){
      lines.push([date(loans.find(l=>l.id===part.loan).at),money(part.amount)])
    }
    const balance=loans.filter(l=>l.person===event.person).reduce((s,l)=>s+l.balance,0)
    lines.push(['完成後尚欠',money(balance+(repay?-event.amount:event.amount))])
    for(const [label,value] of lines){
      const row=document.createElement('div')
      row.className='row'
      const strong=document.createElement('strong')
      strong.textContent=value
      row.append(label,strong)
      review.append(row)
    }
    pending=event
    fields.hidden=true
    heading.textContent='核對'+name
    next.textContent='確認'+name+'並儲存'
    cancel.textContent='返回修改'
    cancel.onclick=e=>{e.preventDefault();edit()}
  }
  next.onclick=async()=>{
    if(saving)return
    error.textContent=''
    try{
      if(!pending)return check()
      saving=true
      next.disabled=true
      next.textContent='同步中…'
      await commit(pending)
      window.navigateOS('borrower.html?person='+encodeURIComponent(pending.person),true)
    }catch(e){
      saving=false
      error.textContent=e.message
      next.disabled=false
      if(pending)next.textContent='重試同步'
    }
  }
  refresh()
  return ()=>{if(!pending)refresh()}
}
