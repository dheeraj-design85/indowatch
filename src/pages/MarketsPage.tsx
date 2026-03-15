import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import NavBar from '../components/NavBar'
import { sb } from '../lib/supabase'
import { sc, sl, cavg } from '../lib/constants'

export default function MarketsPage() {
  const [prices, setPrices] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])

  useEffect(() => {
    async function load() {
      const {data:pr} = await sb.from('market_prices').select('*').order('fetched_at',{ascending:false}).limit(500)
      setPrices(pr||[])
      const {data:ev} = await sb.from('events').select('category,india_exposure,global_impact,market_risk,region').limit(300)
      setEvents(ev||[])
    }
    load()
    const t = setInterval(load, 300000)
    return () => clearInterval(t)
  }, [])

  const uniquePrices = Object.values(
    prices.reduce((acc:any,p:any)=>{ if(!acc[p.symbol])acc[p.symbol]=p; return acc },{})
  ) as any[]

  const INDIA_IMPORTANT = ['BZ=F','CL=F','USDINR=X','^NSEI','^BSESN','GC=F','NG=F']

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar />
      <div style={{flex:1,overflowY:'auto',padding:16}}>

        <h2 style={{fontSize:16,fontWeight:700,color:'#fff',marginBottom:4}}>Markets and commodities</h2>
        <p style={{fontSize:12,color:'#475569',marginBottom:20}}>Live prices updated every 5 minutes via Yahoo Finance. Most critical for India highlighted.</p>

        {/* Key India metrics row */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:8,marginBottom:24}}>
          {uniquePrices.filter(p=>INDIA_IMPORTANT.includes(p.symbol)).map((p:any)=>(
            <div key={p.symbol} style={{background:'#0f1629',border:'0.5px solid '+(p.symbol==='BZ=F'||p.symbol==='USDINR=X'?'#f59e0b44':'#1e2d4a'),borderRadius:10,padding:'12px 14px'}}>
              <p style={{fontSize:11,color:'#64748b',margin:'0 0 4px'}}>{p.name||p.symbol}</p>
              <p style={{fontSize:18,fontWeight:700,color:'#fff',margin:'0 0 2px'}}>{p.price?.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</p>
              <p style={{fontSize:12,fontWeight:600,color:p.change_pct>=0?'#10b981':'#ef4444',margin:0}}>{p.change_pct>=0?'▲':'▼'} {Math.abs(p.change_pct)}% <span style={{fontSize:10,color:'#334155'}}>{p.currency}</span></p>
            </div>
          ))}
        </div>

        {/* Full price charts */}
        <h3 style={{fontSize:13,fontWeight:600,color:'#94a3b8',marginBottom:12}}>Price history charts</h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))',gap:12,marginBottom:24}}>
          {uniquePrices.map((p:any) => {
            const history = prices.filter((x:any)=>x.symbol===p.symbol).slice(0,48).reverse().map((x:any)=>({
              t: new Date(x.fetched_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),
              v: x.price
            }))
            const isUp = p.change_pct >= 0
            return (
              <div key={p.symbol} style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:12,padding:16}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                  <div>
                    <p style={{fontWeight:700,fontSize:13,color:'#fff',margin:'0 0 2px'}}>{p.name||p.symbol}</p>
                    <p style={{fontSize:10,color:'#475569',margin:0,fontFamily:'monospace'}}>{p.symbol}</p>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <p style={{fontWeight:700,fontSize:17,color:'#fff',margin:'0 0 2px'}}>{p.price?.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})} <span style={{fontSize:10,color:'#475569'}}>{p.currency}</span></p>
                    <p style={{fontSize:12,fontWeight:600,color:isUp?'#10b981':'#ef4444',margin:0}}>{isUp?'▲':'▼'} {Math.abs(p.change_pct)}%</p>
                  </div>
                </div>
                {history.length > 2 ? (
                  <ResponsiveContainer width="100%" height={90}>
                    <AreaChart data={history}>
                      <defs>
                        <linearGradient id={'g'+p.symbol.replace(/[^a-zA-Z]/g,'')} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={isUp?'#10b981':'#ef4444'} stopOpacity={0.2}/>
                          <stop offset="95%" stopColor={isUp?'#10b981':'#ef4444'} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="v" stroke={isUp?'#10b981':'#ef4444'} fill={'url(#g'+p.symbol.replace(/[^a-zA-Z]/g,'')+')'} strokeWidth={1.5} dot={false}/>
                      <XAxis dataKey="t" hide/>
                      <YAxis domain={['auto','auto']} hide/>
                      <Tooltip contentStyle={{background:'#080d1a',border:'0.5px solid #1e2d4a',borderRadius:6,fontSize:11}} labelStyle={{color:'#64748b'}} itemStyle={{color:isUp?'#10b981':'#ef4444'}}/>
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{height:90,display:'flex',alignItems:'center',justifyContent:'center',color:'#334155',fontSize:11}}>Collecting history...</div>
                )}
              </div>
            )
          })}
        </div>

        {/* India risk heatmap */}
        <h3 style={{fontSize:13,fontWeight:600,color:'#94a3b8',marginBottom:12}}>India strategic risk by sector</h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:8,marginBottom:24}}>
          {[
            {label:'Crude oil supply',    cat:'energy',    icon:'🛢️'},
            {label:'Shipping routes',     cat:'shipping',  icon:'🚢'},
            {label:'Border conflicts',    cat:'conflict',  icon:'⚔️'},
            {label:'Cyber threats',       cat:'cyber',     icon:'💻'},
            {label:'Financial markets',   cat:'markets',   icon:'📊'},
            {label:'Sanctions exposure',  cat:'sanctions', icon:'🚫'},
          ].map(({label,cat,icon})=>{
            const rel = events.filter(e=>e.category===cat)
            const avg = cavg(rel,'india_exposure')
            return (
              <div key={cat} style={{background:'#0f1629',border:'0.5px solid '+sc(avg)+'44',borderRadius:10,padding:'14px 16px'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
                  <span style={{fontSize:18}}>{icon}</span>
                  <span style={{fontSize:12,color:'#94a3b8'}}>{label}</span>
                </div>
                <div style={{display:'flex',alignItems:'baseline',gap:8}}>
                  <span style={{fontSize:24,fontWeight:700,color:sc(avg)}}>{avg}</span>
                  <span style={{fontSize:12,color:sc(avg),fontWeight:600}}>{sl(avg)}</span>
                </div>
                <div style={{marginTop:8,background:'#080d1a',borderRadius:4,height:4,overflow:'hidden'}}>
                  <div style={{width:avg+'%',background:sc(avg),height:'100%',borderRadius:4,transition:'width 1s ease'}}/>
                </div>
                <p style={{fontSize:10,color:'#334155',margin:'6px 0 0'}}>{rel.length} active events</p>
              </div>
            )
          })}
        </div>

      </div>
    </div>
  )
}