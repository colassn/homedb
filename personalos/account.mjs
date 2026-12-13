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
  const previous=values.get(key)
  if(previous===value)return
  pending++
  message('同步中…')
  try{
    await runTransaction(db,async tx=>{
      const current=(await tx.get(ref(key))).data()?.value
      if(current===value)return
      if(current!==previous)throw Error('另一裝置已更新，請重新載入後再修改')
      tx.set(ref(key),{value})
    })
    values.set(key,value)
    message('已同步')
  }catch(error){
    message('未儲存 · 請重新載入')
    throw error
  }finally{pending--}
}
window.account={getItem:k=>values.get(k)??null,write,export:()=>Object.fromEntries(values)}
async function start(){
  if(!(await getDocFromServer(ref('initialized'))).exists())await seed()
  const data=await getDocsFromServer(store)
  for(const item of data.docs) values.set(decodeURIComponent(item.id),item.data().value)
  if(![cash,notes,loans,'initialized'].every(k=>values.has(k)))throw Error('初始化未完成')
  started=true
  login.disabled=true
  gate.hidden=true
  document.querySelector('#private').hidden=false
  document.querySelector('#logout').onclick=async()=>{if(!pending)await signOut(auth)}
  message('載入中…')
  await import('./ui.js?v=owner2')
  if(document.querySelector('#book'))await import('./book.mjs?v=owner2')
  if(document.querySelector('#notes'))await import('./notes.mjs?v=owner2')
  message('已同步')
  onSnapshot(store,{includeMetadataChanges:true},snapshot=>{
    if(snapshot.metadata.hasPendingWrites||snapshot.metadata.fromCache)return
    const different=snapshot.docs.some(d=>values.get(decodeURIComponent(d.id))!==d.data().value)
    if(pending)return
    if(!different){message('已同步');return}
    if(document.querySelector('form, #operation, #lending')){
      message('資料已更新 · 請重新載入')
    }else location.reload()
  },()=>location.reload())
}
login.disabled=false
login.onclick=async()=>{
  try{await signInWithPopup(auth,new GoogleAuthProvider())}
  catch(error){notice.textContent='登入未完成 · '+error.code}
}
onAuthStateChanged(auth,async user=>{
  if(started){document.querySelector('#private').hidden=true;location.reload();return}
  if(!user){notice.textContent='使用獲授權嘅 Google 帳戶登入';return}
  notice.textContent='正在核對帳戶及同步資料…'
  try{await start()}catch(error){
    if(started) {document.querySelector('#private').hidden=true;gate.hidden=false}
    notice.textContent=error.code==='permission-denied'?'此帳戶未獲授權':'載入失敗 · '+error.message
    login.disabled=false
  }
})
