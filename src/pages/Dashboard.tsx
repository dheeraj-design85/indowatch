import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import NavBar from '../components/NavBar'
import { sb } from '../lib/supabase'
import { COLORS, CAT_LABELS, ALL_CATS, sc, sl, cavg, timeAgo } from '../lib/constants'
import 'leaflet/dist/leaflet.css'

export default function Dashboard() {
  const nav = useNavigate()
  const [events,  setEvents]  = useState<any[]>([])
  const [news,    setNews]    = useState<any[]>([])
  const [prices,  setPrices]  = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const {data:ev} = await sb.from('events').select('*').order('timestamp',{ascending:false}).limit(200)
      setEvents(ev||[])
      const {data:nw} = await sb.from('news_items').select('*').order('india_relevance',{ascending:false}).limit(20)
      setNews(nw||[])
      const {data:pr} = await sb.from('market_prices').select('*').order('fetched_at',{ascending:false}).limit(100)
      setPrices(pr||[])
      setLoading(false)
    }
    load()
    const t = setInterval(load, 300000)
    return () => clearInterval(t)
  }, [])

  const g   = cavg(events.slice(0,20), 'global_impact') || 50
  const ind = cavg(events.slice(0,20), 'india_exposure') || 30
  const mkt = cavg(events.slice(0,20), 'market_risk') || 40

  const uniquePrices = Object.values(
    prices.reduce((acc:any,p:any) => { if(!acc[p.symbol]) acc[p.symbol]=p; return acc }, {})
  ) as any[]

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar eventCount={events.length} newsCount={news.length} />

      {/* Score bar */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'5px 16px',background:'#080d1a',borderBottom:'1px solid #1e2d4a',flexWrap:'wrap'}}>
        {[{l:'Global Impact',v:g},{l:'India Exposure',v:ind},{l:'Market Risk',v:mkt}].map(({l,v}) => (
          <div key={l} style={{display:'flex',alignItems:'center',gap:5,background:'#0f1629',padding:'3px 10px',borderRadius:6,border:'0.5px solid #1e2d4a'}}>
            <div style={{width:6,height:6,borderRadius:'50%',background:sc(v)}}/>
            <span style={{fontSize:11,color:'#94a3b8'}}>{l}:</span>
            <span style={{fontSize:12,fontWeight:700,color:sc(v)}}>{v}/100</span>
            <span style={{fontSize:10,color:'#334155'}}>— {sl(v)}</span>
          </div>
        ))}

        {/* Ticker */}
        <div style={{marginLeft:'auto',display:'flex',gap:0,overflowX:'auto'}}>
          {uniquePrices.slice(0,6).map((p:any) => (
            <div key={p.symbol} onClick={() => nav('/markets')}
              style={{display:'flex',alignItems:'center',gap:6,padding:'2px 12px',borderLeft:'1px solid #1e2d4a',cursor:'pointer',whiteSpace:'nowrap'}}>
              <span style={{fontSize:10,color:'#475569'}}>{p.name||p.symbol}</span>
              <span style={{fontSize:11,fontWeight:700,color:'#fff'}}>{p.price?.toLocaleString()}</span>
              <span style={{fontSize:10,color:p.change_pct>=0?'#10b981':'#ef4444'}}>{p.change_pct>=0?'▲':'▼'}{Math.abs(p.change_pct)}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3-column layout */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',flex:1,overflow:'hidden',gap:0}}>

        {/* ── Column 1: Map ── */}
        <div style={{display:'flex',flexDirection:'column',borderRight:'1px solid #1e2d4a',overflow:'hidden'}}>
          <div style={{padding:'8px 12px',background:'#0f1629',borderBottom:'1px solid #1e2d4a',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontSize:12,fontWeight:600,color:'#fff'}}>🗺 Live Map</span>
            <button onClick={() => nav('/map')}
              style={{fontSize:11,color:'#1d4ed8',background:'transparent',border:'none',cursor:'pointer'}}>View full map →</button>
          </div>
          <div style={{flex:1,position:'relative'}}>
            <MapContainer center={[20,40]} zoom={2} style={{width:'100%',height:'100%'}} zoomControl={false}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="© CARTO" subdomains="abcd"/>
              {events.filter(e=>e.latitude&&e.longitude).map((ev:any) => (
                <CircleMarker key={ev.event_id} center={[ev.latitude,ev.longitude]}
                  radius={4+((ev.global_impact||50)/100)*8}
                  pathOptions={{fillColor:COLORS[ev.category]||'#6b7280',color:'rgba(255,255,255,0.2)',weight:0.5,fillOpacity:0.85}}
                  eventHandlers={{click:()=>nav('/map')}}
                />
              ))}
            </MapContainer>
            <div style={{position:'absolute',bottom:8,left:8,zIndex:1000,display:'flex',gap:6,flexWrap:'wrap'}}>
              {ALL_CATS.filter(c=>events.some(e=>e.category===c)).map(cat=>(
                <span key={cat} style={{fontSize:9,color:COLORS[cat],background:'rgba(10,15,30,0.85)',padding:'1px 6px',borderRadius:8,display:'flex',alignItems:'center',gap:3}}>
                  <span style={{width:5,height:5,borderRadius:'50%',background:COLORS[cat],display:'inline-block'}}/>
                  {CAT_LABELS[cat]}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── Column 2: News ── */}
        <div style={{display:'flex',flexDirection:'column',borderRight:'1px solid #1e2d4a',overflow:'hidden'}}>
          <div style={{padding:'8px 12px',background:'#0f1629',borderBottom:'1px solid #1e2d4a',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontSize:12,fontWeight:600,color:'#fff'}}>📰 Top Stories</span>
            <button onClick={() => nav('/news')}
              style={{fontSize:11,color:'#1d4ed8',background:'transparent',border:'none',cursor:'pointer'}}>All news →</button>
          </div>
          <div style={{flex:1,overflowY:'auto',padding:8,display:'flex',flexDirection:'column',gap:6}}>
            {news.map((n:any) => (
              <div key={n.id}
                onClick={() => nav('/story/'+n.id)}
                style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:8,padding:'8px 10px',cursor:'pointer',transition:'all 0.1s'}}
                onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor='#1e3a5f'}
                onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor='#1e2d4a'}>
                <div style={{display:'flex',gap:4,marginBottom:4,flexWrap:'wrap',alignItems:'center'}}>
                  <span style={{fontSize:9,color:COLORS[n.category]||'#94a3b8',background:(COLORS[n.category]||'#94a3b8')+'22',padding:'1px 6px',borderRadius:8,fontWeight:600}}>
                    {CAT_LABELS[n.category]||n.category}
                  </span>
                  <span style={{fontSize:9,color:'#475569'}}>{n.source_name}</span>
                  {(n.india_relevance||0)>50&&<span style={{fontSize:9,color:'#f59e0b'}}>🇮🇳 {n.india_relevance}</span>}
                  <span style={{fontSize:9,color:'#334155',marginLeft:'auto'}}>{n.published_at?timeAgo(n.published_at):''}</span>
                </div>
                <p style={{fontSize:12,fontWeight:500,color:'#e2e8f0',margin:'0 0 3px',lineHeight:1.35}}>{n.headline}</p>
                <p style={{fontSize:10,color:'#334155',margin:0}}>Click for AI summary + source →</p>
              </div>
            ))}
            {news.length===0&&<div style={{textAlign:'center',padding:40,color:'#334155',fontSize:12}}>Run Pipedream Workflow 1 to load news</div>}
          </div>
        </div>

        {/* ── Column 3: Charts + Research ── */}
        <div style={{display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'8px 12px',background:'#0f1629',borderBottom:'1px solid #1e2d4a',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontSize:12,fontWeight:600,color:'#fff'}}>📊 Markets</span>
            <button onClick={() => nav('/markets')}
              style={{fontSize:11,color:'#1d4ed8',background:'transparent',border:'none',cursor:'pointer'}}>Full charts →</button>
          </div>
          <div style={{flex:1,overflowY:'auto',padding:8,display:'flex',flexDirection:'column',gap:6}}>
            {uniquePrices.slice(0,6).map((p:any) => {
              const history = prices.filter((x:any)=>x.symbol===p.symbol).slice(0,12).reverse().map((x:any)=>({v:x.price}))
              return (
                <div key={p.symbol} onClick={() => nav('/markets')}
                  style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:8,padding:'8px 10px',cursor:'pointer',display:'flex',alignItems:'center',gap:8}}
                  onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor='#1e3a5f'}
                  onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor='#1e2d4a'}>
                  <div style={{flex:1}}>
                    <p style={{fontSize:11,fontWeight:600,color:'#e2e8f0',margin:'0 0 1px'}}>{p.name||p.symbol}</p>
                    <p style={{fontSize:13,fontWeight:700,color:'#fff',margin:0}}>{p.price?.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}<span style={{fontSize:9,color:'#475569',marginLeft:3}}>{p.currency}</span></p>
                  </div>
                  <div style={{textAlign:'right',minWidth:50}}>
                    <p style={{fontSize:12,fontWeight:600,color:p.change_pct>=0?'#10b981':'#ef4444',margin:0}}>{p.change_pct>=0?'▲':'▼'}{Math.abs(p.change_pct)}%</p>
                  </div>
                  {history.length>2&&(
                    <div style={{width:60,height:30}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={history}>
                          <Line type="monotone" dataKey="v" stroke={p.change_pct>=0?'#10b981':'#ef4444'} dot={false} strokeWidth={1.5}/>
                          <YAxis domain={['auto','auto']} hide/>
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )
            })}
            {uniquePrices.length===0&&<div style={{textAlign:'center',padding:20,color:'#334155',fontSize:11}}>Run Pipedream Workflow 3 for prices</div>}

            {/* India risk summary */}
            <div style={{background:'#0f1629',border:'0.5px solid #1e3a5f',borderRadius:8,padding:'8px 10px',marginTop:4}}>
              <p style={{fontSize:11,fontWeight:600,color:'#fff',margin:'0 0 8px'}}>🇮🇳 India risk monitor</p>
              {[{l:'Crude oil',c:'energy'},{l:'Shipping',c:'shipping'},{l:'Conflicts',c:'conflict'},{l:'Markets',c:'markets'}].map(({l,c})=>{
                const a = cavg(events.filter(e=>e.category===c),'india_exposure')
                return(
                  <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'3px 0',borderBottom:'0.5px solid #0f172a',fontSize:11}}>
                    <span style={{color:'#64748b'}}>{l}</span>
                    <span style={{color:sc(a),fontWeight:600,fontSize:10,background:sc(a)+'22',padding:'0 6px',borderRadius:8}}>{sl(a)}</span>
                  </div>
                )
              })}
            </div>

            {/* Research preview */}
            <div style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:8,padding:'8px 10px'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <p style={{fontSize:11,fontWeight:600,color:'#fff',margin:0}}>🔬 Latest research</p>
                <button onClick={()=>nav('/research')} style={{fontSize:10,color:'#1d4ed8',background:'none',border:'none',cursor:'pointer'}}>View all →</button>
              </div>
              {[
                {title:'India-China LAC disengagement — strategic implications',source:'IDSA',date:'Mar 2026'},
                {title:'Red Sea crisis and India oil import costs',source:'ORF',date:'Mar 2026'},
                {title:'Indo-Pacific energy security framework',source:'Carnegie',date:'Feb 2026'},
              ].map((r,i)=>(
                <div key={i} style={{padding:'4px 0',borderBottom:i<2?'0.5px solid #0f172a':'none'}}>
                  <p style={{fontSize:11,color:'#94a3b8',margin:'0 0 1px',lineHeight:1.3}}>{r.title}</p>
                  <p style={{fontSize:9,color:'#334155',margin:0}}>{r.source} · {r.date}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}