import {ledger,mergeLoans} from '../loans-core.mjs'
import {editor} from './lend.js'
import {draw} from './report.mjs'

const root=document.querySelector('#book')
const status=document.querySelector('#book-status')
const page=location.pathname.split('/').pop().replace('.html','')
const person=new URLSearchParams(location.search).get('person')||''
const report=page==='loan-analysis'
const personal=page.startsWith('borrower')||page.startsWith('repay')
const key='personalos2-loan-ledger'
let events=[]
let connected=false
let cloud
let refreshEditor
const money=n=>'HK$ '+(n/100).toLocaleString('en-HK',{minimumFractionDigits:2})
const date=at=>new Date(at).toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong',dateStyle:'medium',timeStyle:'short'})
function node(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  parent.append(el)
  return el
}
function link(parent,label,dest,cls='section-link'){
  const a=node(parent,'a',label,cls)
  a.href=dest+'.html'+(person&&['repay','lend'].includes(dest)?'?person='+encodeURIComponent(person):'')
  return a
}
function localEvents(){
  const saved=JSON.parse(localStorage.getItem(key)||'[]')
  const ops=Object.keys(localStorage).filter(k=>k.startsWith('personalos2-loan-event:')).map(k=>JSON.parse(localStorage.getItem(k)))
  return mergeLoans(saved,ops)
}
function render(){
  const data=ledger(events)
  root.replaceChildren()
  const head=node(root,'div','','page-head')
  const title=node(head,'div','')
  if(personal) link(title,'‹ 借還款總覽','loans')
  node(title,'h1',personal&&person?person:'借還款')
  link(head,'＋ 新增借出','lend','btn expense')
  const nav=node(root,'nav','','currency-tabs')
  for(const [id,label] of [['loans','總覽'],['loan-analysis','圖表分析']]){
    const a=link(nav,label,id,'currency-tab')
    if(page===id)a.setAttribute('aria-current','page')
  }
  if(report){
    draw(node(root,'section','','report'),data.loans)
    return
  }
  const people=new Map()
  for(const loan of data.loans){
    const current=people.get(loan.person)||{amount:0,paid:0,balance:0}
    current.amount+=loan.amount
    current.paid+=loan.paid
    current.balance+=loan.balance
    people.set(loan.person,current)
  }
  const individual=personal&&people.has(person)
  const totals=individual?people.get(person):data
  node(root,'small',individual?'對方尚欠':'尚待收回')
  node(root,'div',money(totals.balance),'stat')
  node(root,'p','借出 '+money(totals.amount??totals.total)+'　已收回 '+money(totals.paid),'hint')
  if(individual){
    if(totals.balance) link(root,'記錄還款','repay','btn income')
    else node(root,'p','已結清')
    node(root,'h2','往來紀錄')
    for(const e of [...events].sort((a,b)=>b.at-a.at)){
      if(e.person!==person||data.voids.has(e.id)) continue
      const line=node(root,'div','','row')
      const label=node(line,'span',e.type==='lend'?'借出':'已收回')
      node(label,'small',[date(e.at),e.due?'到期 '+e.due:'',e.note].filter(Boolean).join(' · '))
      node(line,'strong',money(e.amount),'money '+(e.type==='lend'?'expense':'income'))
    }
  }else{
    node(root,'h2','往來對象 · '+people.size+' 人')
    if(!people.size) node(root,'p',connected?'暫無借出紀錄':'等待帳簿連線')
    for(const [name,amounts] of [...people].sort((a,b)=>b[1].balance-a[1].balance)){
      const row=node(root,'a','','row')
      row.href='borrower.html?person='+encodeURIComponent(name)
      node(row,'span',name)
      node(row,'strong',amounts.balance?money(amounts.balance)+' ›':'已結清 ›')
    }
  }
  if(document.querySelector('#lending')&&!refreshEditor){
    if(page.startsWith('repay')&&!person){
      document.querySelector('#lending').textContent='請先喺總覽揀還款人'
      document.querySelector('#advance').onclick=()=>location.assign('loans.html')
      document.querySelector('#advance').textContent='選擇對象'
    }else refreshEditor=editor({events:()=>events,person,repay:page.startsWith('repay'),commit,ready:()=>connected})
  }
  refreshEditor?.()
}
function updateStatus(text){
  status.textContent=text
  const stamp=document.querySelector('#stamp')
  if(stamp)stamp.textContent=text+' · '+date(Date.now())
}
function reload(){
  events=localEvents()
  connected=true
  render()
  updateStatus('本機儲存')
}
async function commit(event){
  const write=()=>{
    const all=mergeLoans(localEvents(),[event])
    localStorage.setItem(key,JSON.stringify(all))
  }
  if(navigator.locks) await navigator.locks.request(key,write)
  else write()
  reload()
}
window.addEventListener('storage',reload)
window.addEventListener('pageshow',e=>{if(e.persisted)reload()})
reload()
