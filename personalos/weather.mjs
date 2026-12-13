import {weatherSymbol} from '../weather-icons.mjs'
export function weather(scope){
const {go,signal,every}=scope;

const detail=document.querySelector('#hko-detail')
const link=document.querySelector('a[href^="weather.html"]')
const interval=600000
const stamp=iso=>new Date(iso).toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.textContent=text
  el.className=cls
  parent.append(el)
  return el
}
function symbol(parent,code){
  const icon=weatherSymbol(code)
  if(!icon)return
  const img=add(parent,'img','','hko-icon')
  img.alt=icon.name
  img.src=new URL('../'+icon.src,import.meta.url)
}
function current(data){
  const temp=data.temperature.data.find(d=>d.place==='香港天文台')
  if(!Number.isFinite(temp?.value)||!Date.parse(data.temperature.recordTime)) throw Error()
  return {temp:temp.value,humidity:data.humidity?.data?.find(d=>d.place==='香港天文台')?.value,
    code:data.icon?.[0],time:data.temperature.recordTime}
}
function forecast(data){
  const days=data.weatherForecast.slice(0,3)
  if(!days.length)throw Error()
  return {days,time:data.updateTime}
}
async function get(type,parse,force){
  const key='hko:'+type
  let cache
  try{cache=JSON.parse(localStorage.getItem(key))}catch{}
  const age=Date.now()-cache?.at
  if(!force&&age>=0&&age<interval)return cache.value
  try{
    const response=await fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType='+type+'&lang=tc',
      {cache:'no-store',signal:AbortSignal.timeout(10000)})
    if(!response.ok)throw Error()
    const value=parse(await response.json())
    try{localStorage.setItem(key,JSON.stringify({at:Date.now(),value}))}catch{}
    return value
  }catch{
    if(age>=0&&age<86400000)return {...cache.value,stale:true}
  }
}
function show(parent,value){
  parent.replaceChildren()
  parent.classList.add('hko-now')
  if(!value){
    add(parent,'small','香港天文台 · 暫未能取得資料')
    return
  }
  symbol(parent,value.code)
  const text=add(parent,'span','')
  add(text,'strong',value.temp+'°C')
  const name=weatherSymbol(value.code)?.name
  if(name)add(text,'small',name)
  const outdated=Math.abs(Date.now()-Date.parse(value.time))>3600000
  add(text,'small','香港天文台 · '+(value.stale?'快取 ':outdated?'舊資料 ':'')+stamp(value.time))
  if(detail&&parent!==link&&Number.isFinite(value.humidity))add(text,'small','相對濕度 '+value.humidity+'%')
}
let loading=false
async function refresh(force=false){
  if(loading)return
  loading=true
  try{
    const now=get('rhrread',current,force)
    if(link)show(link,await now)
    if(!detail)return
    detail.replaceChildren()
    const summary=add(detail,'div','讀取香港天文台資料中…')
    const days=add(detail,'section','')
    const retry=add(detail,'button','更新中…','btn')
    retry.disabled=true
    retry.onclick=()=>refresh(true)
    const prediction=get('fnd',forecast,force)
    show(summary,await now)
    const outlook=await prediction
    if(outlook){
      add(days,'small','天文台預報 · '+(outlook.stale?'快取 ':'')+stamp(outlook.time))
      for(const day of outlook.days){
        const row=add(days,'div','','row')
        symbol(row,day.ForecastIcon)
        add(row,'span',day.forecastDate.slice(4,6)+'/'+day.forecastDate.slice(6)+' '+day.week)
        add(row,'strong',day.forecastMintemp.value+'–'+day.forecastMaxtemp.value+'°C')
      }
    }else add(days,'p','暫未能取得預報')
    retry.disabled=false
    retry.textContent='重新整理'
  }finally{loading=false}
}
refresh()
every(()=>{if(!document.hidden)refresh()},interval)
window.addEventListener('online',()=>refresh(true),{signal})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()},{signal})

}
