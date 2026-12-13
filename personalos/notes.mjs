import {emptyState, validateState, uuid} from '../core.mjs'
export function notes(ctx){
const {go,signal,every}=ctx;
const root = document.querySelector('#notes')
const syncPage = location.pathname.endsWith('/sync.html')
const key = 'personalos2-notes'
const scope='local'
let filter = '待辦'
const get = selector => root.querySelector(selector)
const escape = text => String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const button = (label, action, style='') => '<button type="button" class="btn '+style+'" data-action="'+action+'">'+label+'</button>'

root.innerHTML = '<div class="page-head"><h1>'+(syncPage?'備忘同步':'備忘')+'</h1>'+
  (syncPage?'<a class="btn primary" href="memos.html">備忘列表</a>':button('＋ 新增','new','primary'))+
  '</div><div id="sources"></div><section class="panel" id="connection"></section><p role="status"></p>'+
  (syncPage?'':'<input id="query" placeholder="搜尋內容" aria-label="搜尋備忘"><div id="filters"></div><div id="results"></div>')
const report = message => get('[role=status]').textContent = message
function read() {
  const raw = window.account.getItem(key)
  return raw ? validateState(JSON.parse(raw)) : emptyState()
}
function items() {
  return read().memos
}
function tabs(selector, labels, selected) {
  get(selector).className='tabs'
  get(selector).innerHTML=labels.map(label=>button(label,label,label===selected?'primary':'')).join('')
}
function meta() {
  return JSON.parse(window.account.getItem('personalos2-memo-ui')||'{}')
}
function render() {
  tabs('#filters',['待辦','全部','已完成','已刪除'],filter)
  const query=get('#query').value.trim().toLowerCase()
  const info=meta()
  const pinned = note=>!!info[scope+':'+note.id]?.pin
  const results=get('#results')
  results.replaceChildren()
  for(const note of items().sort((a,b)=>pinned(b)-pinned(a))) {
    if(filter==='已刪除' ? !note.deleted : note.deleted || (filter!=='全部' && !!note.done!==(filter==='已完成'))) continue
    if(!(note.title+' '+note.note).toLowerCase().includes(query)) continue
    const row=document.createElement('article')
    row.className='panel'
    row.dataset.id=note.id
    row.innerHTML=(note.deleted?'':button(note.done?'✓':'○','toggle'))+
      button(escape(content(note)),'edit','body')+
      (note.conflict?button('保留副本','copy'):note.pending?'<small>待同步</small>':note.deleted?button('復原','restore'):
      button(pinned(note)?'取消置頂':'置頂','pin')+button('刪除','delete'))
    results.append(row)
  }
  if(!results.children.length) results.innerHTML='<p class="hint">'+(query?'搵唔到相符備忘':'暫無'+filter+'備忘')+'</p>'
}
async function save(note, changes) {
  {
    const write=async()=>{
      const data=read()
      if(note) {
        const current=data.memos.find(item=>item.id===note.id)
        if(!current || current.updated!==note.updated) throw Error('備忘已更新，請重新開啟')
        Object.assign(current,changes,{updated:Date.now()})
      } else {
        data.memos.unshift({id:uuid(),created:Date.now(),updated:Date.now(),done:false,deleted:false,...changes})
      }
      validateState(data)
      await window.account.write(key,JSON.stringify(data))
    }
    if(navigator.locks) await navigator.locks.request('personalos-write',write)
    else await write()
  }
  report(scope==='cloud'?'已加入待送佇列':'已同步')
}
function content(note) {
  if (!note) return ''
  if (!note.note) return note.title || ''
  return note.note.startsWith(note.title) ? note.note : note.title+'\n'+note.note
}
function editor(note, deleting=false) {
  const draft='personalos2-draft:'+(note?'memo-edit-'+scope+'-'+note.id:'memo-compose-'+scope)
  const saved=JSON.parse(window.account.getItem(draft)||'null')
  const form=document.createElement('form')
  form.className='overlay'
  form.innerHTML='<section class="modal" role="dialog" aria-modal="true"><header><h2>'+
    (deleting?'移至已刪除？':note?'編輯備忘':'新增備忘')+'</h2></header><div class="modal-body">'+
    (deleting?escape(content(note)):'<label>內容<textarea rows="5" maxlength="10000" name="content"></textarea></label>')+
    '<p role="alert"></p></div><footer>'+button('取消','cancel')+'<button class="btn primary">'+(deleting?'確認刪除':'儲存備忘')+'</button></footer></section>'
  document.body.append(form)
  document.querySelector('#private').inert=true
  function close() {
    document.querySelector('#private').inert=false
    form.remove()
    history.replaceState(history.state,'',location.pathname)
  }
  form.querySelector('[data-action=cancel]').onclick=close
  form.onkeydown=e=>{if(e.key==='Escape') close()}
  const fields=form.elements
  // Legacy Firebase rules require a title. Keep the complete text in note.
  const values=()=>{
    const text=fields.content.value.trim()
    return {title:Array.from(text.split('\n')[0]).slice(0,100).join(''),note:text}
  }
  if(!deleting) {
    fields.content.value=typeof saved==='string'?saved:content(saved||note)
    fields.content.focus()
    let timer
    signal.addEventListener("abort",()=>clearTimeout(timer))
    form.oninput=()=>{
      clearTimeout(timer)
      timer=setTimeout(()=>window.account.write(draft,JSON.stringify(note?values():fields.content.value)).catch(e=>report(e.message)),600)
    }
    form.addEventListener('submit',()=>clearTimeout(timer))
  }
  form.noValidate=true
  form.onsubmit=async e=>{
    e.preventDefault()
    const submit=form.querySelector('.primary')
    if(submit.disabled) return
    submit.disabled=true
    try {
      if(!deleting&&!values().title.trim()) throw Error('請輸入內容')
      await save(note,deleting?{deleted:true}:values())
      if(!deleting) window.account.write(draft,'null').catch(()=>report('已儲存，草稿未清除'))
      if(!note) {filter='待辦';get('#query').value=''}
      close()
      render()
    } catch(error) {
      form.querySelector('[role=alert]').textContent=error.message
      submit.disabled=false
    }
  }
}
root.onclick=async event=>{
  const target=event.target.closest('button')
  if(!target) return
  const action=target.dataset.action
  try {
    if(target.closest('#filters')) filter=action
    else if(action==='new') return editor()
    else {
      const note=items().find(item=>item.id===target.closest('article').dataset.id)
      if(action==='edit'||action==='delete') return editor(note,action==='delete')
      if(action==='toggle') await save(note,{done:!note.done})
      if(action==='restore') await save(note,{deleted:false})

      if(action==='pin') {
        const data=meta()
        const id=scope+':'+note.id
        data[id]={...data[id],pin:!data[id]?.pin}
        await window.account.write('personalos2-memo-ui',JSON.stringify(data))
      }
    }
    render()
  } catch(error) {report(error.message)}
}
if(!syncPage) get('#query').oninput=render
window.addEventListener('cloudchange',render,{signal})
window.addEventListener('storage',render,{signal})
render()
if(location.hash==='#new') editor()


}
