import views from './views.mjs?v=spa1'
import {ui} from './ui.js?v=spa1'
import {book} from './book.mjs?v=spa1'
import {notes} from './notes.mjs?v=spa1'
const base=new URL('.',location.href)
let listening=false
let active
const positions=new Map()
let current
const view=document.querySelector('#view')
function path(url){
  const file=url.pathname.split('/').pop()
  return url.origin===base.origin && url.pathname===base.pathname+file && Object.hasOwn(views,file) ? file : null
}
export function dispose(){
  active?.abort()
  active=null
  document.querySelectorAll('body > .overlay').forEach(el=>el.remove())
  document.querySelector('#private').inert=false
  view.replaceChildren()
}
function mount(top=0){
  const file=path(location)
  if(!file)return
  dispose()
  window.dispatchEvent(new Event("osroute"))
  current=history.state?.os
  active=new AbortController()
  const {signal}=active
  const scope={signal,go:(...args)=>!signal.aborted&&go(...args),every(fn,time){
    const id=setInterval(fn,time)
    signal.addEventListener('abort',()=>clearInterval(id))
  }}
  const [title,markup]=views[file]
  document.title=title
  view.innerHTML=markup
  ui(scope)
  if(view.querySelector('#book'))book(scope)
  if(view.querySelector('#notes'))notes(scope)
  window.scrollTo({top,behavior:'instant'})
}
function go(target,replace=false){
  const url=new URL(target,location.href)
  if(!active||!path(url))return
  positions.set(current,scrollY)
  history[replace?'replaceState':'pushState']({os:crypto.randomUUID()},'',url)
  mount()
}
export function startRouter(){
  history.scrollRestoration='manual'
  history.replaceState({os:crypto.randomUUID()},'',location.href)
  if(listening){mount();return}
  listening=true
  window.navigateOS=go
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]')
    if(!active||!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download')||!path(new URL(a.href)))return
    e.preventDefault()
    if(a.hash==='#main'){document.querySelector('main')?.focus();return}
    go(a.href)
  })
  window.addEventListener('popstate',()=>{
    if(!active)return
    positions.set(current,scrollY)
    mount(positions.get(history.state?.os)||0)
  })
  mount()
}
export function refresh(){
  if(!active)return
  if(view.querySelector('#notes'))window.dispatchEvent(new Event('cloudchange'))
  else if(!document.querySelector('#operation,#lending,body > .overlay')&&!location.pathname.endsWith('/stopwatch.html'))mount(scrollY)
}
