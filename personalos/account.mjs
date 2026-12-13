import {startRouter,refresh,dispose} from './router.mjs?v=spa1'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./os-sw.js',{scope:'./'}).catch(console.warn)
let stop, generation=0
const conflicts=new Set()
function lock(){
  generation++
  stop?.()
  dispose()
  values.clear()
  conflicts.clear()
  document.title='PersonalOS'
  document.querySelector('#private').hidden=true
  gate.hidden=false
  started=false
}
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import {getAuth,GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,runTransaction,onSnapshot} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'
import {entries,replay,emptyState,amount} from '../core.mjs'
import {mergeLoans} from '../loans-core.mjs'
const config={apiKey:'AIzaSyCf3OtbxyCzqDlfnifGXq8I_4Qa-ILf8g4',projectId:'app1-bd629',appId:'1:866743012302:web:f8709687fe0bc12cac399f',messagingSenderId:'866743012302',authDomain:'app1-bd629.firebaseapp.com'};
const app=initializeApp(config,'personalos-private')
const auth=getAuth(app)
const db=getFirestore(app)
const gate=document.querySelector('#gate')
const notice=gate.querySelector('p')
const login=gate.querySelector('button')
const store=collection(db,'personalosV2')
const cash='personalos2-cash',notes='personalos2-notes',loans='personalos2-loan-ledger'
const values=new Map()
const ref=key=>doc(store,encodeURIComponent(key))
const status=document.querySelector('#status')
let started=false
let pending=0
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('pagehide',()=>{document.querySelector('#private').hidden=true})
window.addEventListener('offline',()=>message('離線 · 請重新連線後儲存'))
window.addEventListener('online',()=>message('重新連線中…'))
window.addEventListener('beforeunload',e=>{if(pending)e.preventDefault()})
function message(text){
  status.textContent=text
}
async function seed(){
  const link=await getDocFromServer(doc(db,'siteSync','personalos'))
  const space=link.data()?.space
  if(!space) throw Error('搵唔到原有共用空間')
  const base=doc(db,'spaces',space)
  const [main,debt,memos]=await Promise.all([
    getDocFromServer(doc(base,'webStates','main')),
    getDocFromServer(doc(base,'webStates','loans')),
    getDocsFromServer(collection(base,'memos'))
  ])
  const legacy=JSON.parse(main.data()?.payload||'{}')
  const rows=entries(legacy.revisions||[])
  const log=rows.filter(e=>!e.voided).reverse().map(e=>({
    kind:e.type.toLowerCase(),box:e.from,counts:e.counts,amount:amount(e.counts),
    date:new Date(e.timestamp+28800000).toISOString().slice(0,10)
  }))
  const state=emptyState()
  state.memos=memos.docs.map(item=>{
    const data=item.data()
    return {...data,id:item.id,updated:data.updatedAt?.toMillis()||0}
  })
  const initial={
    [cash]:{stock:replay(rows).q,log},
    [notes]:state,
    [loans]:mergeLoans([],JSON.parse(debt.data()?.payload||'[]')),
    initialized:true
  }
  await runTransaction(db,async tx=>{
    const keys=Object.keys(initial)
    const existing=await Promise.all(keys.map(k=>tx.get(ref(k))))
    if(existing.some(s=>s.exists()))return
    for(const k of keys) tx.set(ref(k),{value:JSON.stringify(initial[k])})
  })
}
async function write(key,value){
  if(!navigator.onLine)throw Error('請先重新連線')
  if(!started||conflicts.has(key))throw Error("資料已更新，請返回總覽再試")
  const session=generation
  const previous=values.get(key)
  if(previous===value)return
  writing.add(key)
  pending++
  message('同步中…')
  try{
    await runTransaction(db,async tx=>{
      const current=(await tx.get(ref(key))).data()?.value
      if(current===value)return
      if(current!==previous)throw Error('另一裝置已更新，請重新載入後再修改')
      tx.set(ref(key),{value})
    })
    if(session!==generation)return
    values.set(key,value)
    message('已同步')
  }catch(error){
    message('未儲存 · 請重新載入')
    throw error
  }finally{writing.delete(key);pending--}
}
window.account={getItem:k=>values.get(k)??null,write,export:()=>Object.fromEntries(values)}
async function start(session){
  if(!(await getDocFromServer(ref('initialized'))).exists())await seed()
  const data=await getDocsFromServer(store)
  if(session!==generation)return
  for(const item of data.docs) values.set(decodeURIComponent(item.id),item.data().value)
  if(![cash,notes,loans,'initialized'].every(k=>values.has(k)))throw Error('初始化未完成')
  started=true
  login.disabled=true
  gate.hidden=true
  document.querySelector('#private').hidden=false
  document.querySelector('#logout').onclick=async()=>{
    if(pending){message('儲存中，請稍後登出');return}
    lock()
    notice.textContent='正在登出…'
    await signOut(auth)
    location.reload()
  }
  message('載入中…')
  startRouter()
  message('已同步')
  stop=onSnapshot(store,{includeMetadataChanges:true},snapshot=>{
    if(session!==generation||snapshot.metadata.hasPendingWrites)return
    if(snapshot.metadata.fromCache){message('等待雲端連線…');return}
    const dirty=document.querySelector('#operation,#lending,body > .overlay')
    let changed=false
    for(const d of snapshot.docs){
      const k=decodeURIComponent(d.id), v=d.data().value
      if(values.get(k)===v)continue
      if(writing.has(k))continue
      if(dirty&&[notes,cash,loans].includes(k))conflicts.add(k)
      values.set(k,v)
      changed=true
    }
    if(changed&&!dirty)refresh()
    if(!pending)message(conflicts.size?'資料已更新 · 請返回總覽再操作':'已同步')
  },()=>{
    lock()
    notice.textContent='雲端權限失效，請重新登入'
    login.disabled=false
  })
}
const writing=new Set()
window.addEventListener('osroute',()=>{if(conflicts.size){conflicts.clear();message('已同步')}})
login.disabled=false
login.onclick=async()=>{
  try{await signInWithPopup(auth,new GoogleAuthProvider())}
  catch(error){notice.textContent='登入未完成 · '+error.code}
}
onAuthStateChanged(auth,async user=>{
  if(started){lock();location.reload();return}
  const session=++generation
  if(!user){notice.textContent='使用獲授權嘅 Google 帳戶登入';return}
  notice.textContent='正在核對帳戶及同步資料…'
  try{await start(session)}catch(error){
    if(session!==generation)return
    lock()
    notice.textContent=error.code==='permission-denied'?'此帳戶未獲授權':'載入失敗 · '+error.message
    login.disabled=false
  }
})
