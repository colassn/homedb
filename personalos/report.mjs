

const money=n=>'HK$ '+(n/100).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2})
const percent=n=>Number((100*n).toFixed(1))+'%'
let person=''
function element(parent,tag,label='',cls=''){
  const node=document.createElement(tag)
  node.className=cls
  node.textContent=label
  parent.append(node)
  return node
}
export function draw(root,loans){
  root.replaceChildren()
  if(!loans.length){element(root,'p','暫無借出紀錄');return}
  const balances=new Map()
  for(const item of loans) balances.set(item.person,(balances.get(item.person)||0)+item.balance)
  if(!balances.has(person)) person=''
  const shown=loans.filter(item=>!person||item.person===person)
  const total=shown.reduce((s,l)=>s+l.amount,0)
  const paid=shown.reduce((s,l)=>s+l.paid,0)
  const heading=element(root,'div','','row')
  element(heading,'h2',person||'全部借出')
  if(person) element(heading,'button','查看全部','btn').onclick=()=>{person='';draw()}
  const overview=element(root,'div','','repayment')
  const ring=element(overview,'div','','recovery-ring')
  ring.style.setProperty('--paid',percent(paid/total))
  element(ring,'strong',percent(paid/total))
  element(ring,'small','收回率')
  const stats=element(overview,'div')
  for(const [name,value,color] of [['借出總額',total,''],['已收回',paid,'income'],['未收回',total-paid,'expense']]){
    const line=element(stats,'div','','row')
    element(line,'span',name)
    element(line,'strong',money(value),'money '+color)
  }
  element(root,'h2','未收回金額分布')
  const outstanding=[...balances.values()].reduce((a,b)=>a+b,0)
  if(!outstanding) element(root,'p','所有款項已收回')
  for(const [name,value] of [...balances].sort((a,b)=>b[1]-a[1])){
    if(!value) continue
    const b=element(root,'button','','debt-bar')
    const line=element(b,'span','','row')
    element(line,'span',name+'　'+percent(value/outstanding))
    element(line,'strong',money(value))
    element(b,'span','','meter').style.setProperty('--share',percent(value/outstanding))
    b.onclick=()=>{person=person===name?'':name;draw()}
  }
  const settled=[...balances].filter(([,n])=>!n)
  if(settled.length){
    element(root,'h2','已結清')
    for(const [name] of settled) element(root,'button',name,'btn').onclick=()=>{person=name;draw()}
  }
}
