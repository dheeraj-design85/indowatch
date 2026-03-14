import { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet'
import { createClient } from '@supabase/supabase-js'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import 'leaflet/dist/leaflet.css'

const sb = createClient(
  (import.meta.env.VITE_SUPABASE_URL as string) || '',
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || ''
)

const COLORS: {[k:string]:string} = {
  conflict:'#ef4444', energy:'#f59e0b', cyber:'#3b82f6',
  disaster:'#ec4899', sanctions:'#8b5cf6', shipping:'#10b981',
  markets:'#06b6d4', geopolitics:'#a78bfa', protest:'#6b7280'
}
const ALL_CATS = Object.keys(COLORS)
const REGIONS = ['All','West Asia','South Asia','East Asia','Europe','Africa','Americas','Indian Ocean']

function sc(v:number){ return v>=70 ? '#ef4444' : v>=50 ? '#f59e0b' : '#10b981' }
function cavg(arr:any[], key:string){
  return arr.length ? Math.round(arr.reduce((s,e)=>s+(e[key]||0),0)/arr.length) : 0
}

export default function App(){
  const [events,   setEvents]   = useState<any[]>([])
  const [news,     setNews]     = useState<any[]>([])
  const [prices,   setPrices]   = useState<any[]>([])
  const [active,   setActive]   = useState<Set<string>>(new Set(ALL_CATS))
  const [region,   setRegion]   = useState('All')
  const [selected, setSelected] = useState<any>(null)
  const [nFilter,  setNFilter]  = useState('All')
  const [tab,      setTab]      = useState<'map'|'news'|'charts'>('map')
  const [loading,  setLoading]  = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    let q = sb.from('events').select('*').order('timestamp',{ascending:false}).limit(500)
    if (region !== 'All') q = q.eq('region', region)
    const {data:ev} = await q
    setEvents(ev || [])
    let nq = sb.from('news_items').select('*').order('published_at',{ascending:false}).limit(100)
    if (nFilter !== 'All') nq = nq.eq('category', nFilter)
    const {data:nw} = await nq
    setNews(nw || [])
    const {data:pr} = await sb.from('market_prices').select('*').order('fetched_at',{ascending:false}).limit(100)
    setPrices(pr || [])
    setLoading(false)
  }, [region, nFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => { const t = setInterval(load, 300000); return () => clearInterval(t) }, [load])

  const visible = events.filter(e => active.has(e.category))
  const g   = cavg(visible.slice(0,20), 'global_impact') || 50
  const ind = cavg(visible.slice(0,20), 'india_exposure') || 30
  const mkt = cavg(visible.slice(0,20), 'market_risk') || 40

  const uniquePrices = Object.values(
    prices.reduce((acc:any, p:any) => { if(!acc[p.symbol]) acc[p.symbol]=p; return acc }, {})
  ) as any[]

  const toggleCat = (cat:string) => setActive(prev => {
    const next = new Set(prev)
    next.has(cat) ? next.delete(cat) : next.add(cat)
    return next
  })

  const S = {
    wrap:    { display:'flex', flexDirection:'column' as const, height:'100vh', background:'#0f172a', color:'#e2e8f0', fontFamily:'sans-serif', fontSize:13 },
    topbar:  { display:'flex', alignItems:'center', gap:12, padding:'6px 16px', background:'#1e293b', borderBottom:'1px solid #334155', flexWrap:'wrap' as const },
    ticker:  { display:'flex', background:'#0f1f35', borderBottom:'1px solid #1e3a5f', overflowX:'auto' as const },
    body:    { display:'flex', flex:1, overflow:'hidden' },
    sidebar: { width:165, background:'#1e293b', borderRight:'1px solid #334155', overflowY:'auto' as const, padding:10, display:'flex', flexDirection:'column' as const, gap:14, flexShrink:0 },
    slabel:  { fontSize:9, color:'#475569', textTransform:'uppercase' as const, letterSpacing:'0.1em', margin:'0 0 6px' },
    main:    { flex:1, display:'flex', flexDirection:'column' as const, overflow:'hidden' },
  }

  return (
    <div style={S.wrap}>

      <div style={S.topbar}>
        <span style={{fontWeight:700, fontSize:16, color:'#fff'}}>◈ IndoWatch</span>
        <span style={{fontSize:11, color:'#64748b'}}>India Strategic Intelligence</span>
        {[{l:'Global',v:g},{l:'India',v:ind},{l:'Markets',v:mkt}].map(({l,v}) => (
          <span key={l} style={{fontSize:12, background:'#0f172a', padding:'3px 10px', borderRadius:6}}>
            {l}: <b style={{color:sc(v)}}>{v}/100</b>
          </span>
        ))}
        <div style={{display:'flex', gap:4, marginLeft:'auto'}}>
          {(['map','news','charts'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{padding:'4px 12px', background:tab===t?'#3b82f6':'#334155', border:'none', color:'#fff', borderRadius:6, cursor:'pointer', fontSize:12, textTransform:'capitalize'}}>
              {t}
            </button>
          ))}
        </div>
        <button onClick={load}
          style={{padding:'4px 10px', background:'#334155', border:'none', color:'#94a3b8', borderRadius:6, cursor:'pointer', fontSize:11}}>
          {loading ? 'Loading...' : '↻ Refresh'}
        </button>
      </div>

      <div style={S.ticker}>
        {uniquePrices.map((p:any) => (
          <div key={p.symbol} style={{display:'flex', alignItems:'center', gap:6, padding:'4px 14px', borderRight:'1px solid #1e3a5f', whiteSpace:'nowrap'}}>
            <span style={{fontSize:11, color:'#94a3b8'}}>{p.name || p.symbol}</span>
            <span style={{fontSize:12, fontWeight:600, color:'#fff'}}>{p.price}</span>
            <span style={{fontSize:11, color:p.change_pct>=0?'#10b981':'#ef4444'}}>{p.change_pct>=0?'+':''}{p.change_pct}%</span>
          </div>
        ))}
        {uniquePrices.length === 0 && (
          <div style={{padding:'4px 14px', fontSize:11, color:'#475569'}}>Market data loading — run Pipedream workflow 3</div>
        )}
      </div>

      <div style={S.body}>

        <div style={S.sidebar}>
          <div>
            <p style={S.slabel}>Layers</p>
            {ALL_CATS.map(cat => (
              <div key={cat} onClick={() => toggleCat(cat)}
                style={{display:'flex', alignItems:'center', gap:7, padding:'4px 5px', borderRadius:5, marginBottom:1, cursor:'pointer', opacity:active.has(cat)?1:0.3, background:active.has(cat)?'#334155':'transparent'}}>
                <span style={{width:8, height:8, borderRadius:'50%', background:COLORS[cat], flexShrink:0}} />
                <span style={{fontSize:11, textTransform:'capitalize'}}>{cat}</span>
              </div>
            ))}
          </div>

          <div>
            <p style={S.slabel}>Region</p>
            {REGIONS.map(r => (
              <div key={r} onClick={() => setRegion(r)}
                style={{fontSize:11, padding:'3px 7px', borderRadius:5, marginBottom:1, cursor:'pointer', background:region===r?'#1d4ed8':'transparent', color:region===r?'#fff':'#94a3b8'}}>
                {r}
              </div>
            ))}
          </div>

          <div>
            <p style={S.slabel}>India monitor</p>
            {[{label:'Oil/Energy',cat:'energy'},{label:'Shipping',cat:'shipping'},{label:'Conflicts',cat:'conflict'},{label:'Markets',cat:'markets'}].map(({label,cat}) => {
              const a = cavg(events.filter(e => e.category===cat), 'india_exposure')
              return (
                <div key={label} style={{display:'flex', justifyContent:'space-between', fontSize:10, padding:'3px 0', borderBottom:'1px solid #0f172a'}}>
                  <span style={{color:'#94a3b8'}}>{label}</span>
                  <span style={{fontWeight:600, color:sc(a)}}>{a>=70?'High':a>=45?'Mod':'Low'}</span>
                </div>
              )
            })}
          </div>

          <div style={{fontSize:10, color:'#475569', borderTop:'1px solid #334155', paddingTop:8}}>
            <div>{events.length} events</div>
            <div>{news.length} news items</div>
            <div style={{color:'#3b82f6', marginTop:4}}>1000+ sources</div>
          </div>
        </div>

        <div style={S.main}>

          {tab === 'map' && (
            <div style={{flex:1, position:'relative'}}>
              <MapContainer center={[20,60]} zoom={3} style={{width:'100%', height:'100%'}} zoomControl={false}>
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  attribution="© CARTO"
                  subdomains="abcd"
                />
                {visible.map((ev:any) => {
                  if (!ev.latitude || !ev.longitude) return null
                  const clr = COLORS[ev.category] || '#6b7280'
                  const rad = 5 + ((ev.global_impact||50)/100)*9
                  return (
                    <CircleMarker key={ev.event_id} center={[ev.latitude, ev.longitude]} radius={rad}
                      pathOptions={{fillColor:clr, color:'rgba(255,255,255,0.2)', weight:1, fillOpacity:0.85}}
                      eventHandlers={{click: () => setSelected(ev)}}
                    />
                  )
                })}
              </MapContainer>

              {selected !== null && (
                <div style={{position:'absolute', bottom:16, right:16, width:270, background:'#1e293b', border:'1px solid #475569', borderRadius:12, padding:14, zIndex:1000}}>
                  <button onClick={() => setSelected(null)}
                    style={{float:'right', background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:15}}>✕</button>
                  <p style={{fontWeight:600, fontSize:13, color:'#fff', marginBottom:3, paddingRight:18}}>
                    {selected.title || 'Unknown'}
                  </p>
                  <p style={{fontSize:11, color:'#94a3b8', marginBottom:10}}>
                    {String(selected.summary || '').slice(0,120)}...
                  </p>
                  <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:5}}>
                    {[{l:'Global impact',k:'global_impact'},{l:'India exposure',k:'india_exposure'},{l:'Market risk',k:'market_risk'}].map(({l,k}) => (
                      <div key={l} style={{background:'#0f172a', borderRadius:5, padding:'5px 7px'}}>
                        <p style={{color:'#475569', margin:'0 0 1px', fontSize:9}}>{l}</p>
                        <p style={{fontWeight:600, color:sc(selected[k]||0), margin:0, fontSize:13}}>{selected[k]||0}/100</p>
                      </div>
                    ))}
                    <div style={{background:'#0f172a', borderRadius:5, padding:'5px 7px'}}>
                      <p style={{color:'#475569', margin:'0 0 1px', fontSize:9}}>Region</p>
                      <p style={{fontWeight:600, color:'#e2e8f0', margin:0, fontSize:11}}>{selected.region||'Unknown'}</p>
                    </div>
                  </div>
                  {selected.source_url && (
                    <div style={{marginTop:8}}>
                      <a href={String(selected.source_url)} target="_blank" rel="noreferrer"
                        style={{fontSize:11, color:'#3b82f6'}}>View source →</a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'news' && (
            <div style={{flex:1, display:'flex', flexDirection:'column', overflow:'hidden'}}>
              <div style={{display:'flex', gap:6, padding:'8px 12px', background:'#1e293b', borderBottom:'1px solid #334155', flexWrap:'wrap'}}>
                {['All','conflict','energy','shipping','markets','geopolitics','disaster','cyber'].map(f => (
                  <button key={f} onClick={() => setNFilter(f)}
                    style={{padding:'3px 10px', background:nFilter===f?'#3b82f6':'#334155', border:'none', color:'#fff', borderRadius:5, cursor:'pointer', fontSize:11, textTransform:'capitalize'}}>
                    {f}
                  </button>
                ))}
              </div>
              <div style={{flex:1, overflowY:'auto', padding:12, display:'flex', flexDirection:'column', gap:8}}>
                {news.map((n:any) => (
                  <div key={n.id}
                    style={{background:'#1e293b', border:'1px solid #334155', borderRadius:8, padding:'10px 12px', cursor:'pointer'}}
                    onClick={() => { if(n.url) window.open(String(n.url), '_blank') }}>
                    <div style={{display:'flex', alignItems:'center', gap:6, marginBottom:4, flexWrap:'wrap'}}>
                      <span style={{fontSize:10, fontWeight:600, color:COLORS[n.category]||'#94a3b8', background:'#0f172a', padding:'1px 6px', borderRadius:4, textTransform:'capitalize'}}>{n.category}</span>
                      <span style={{fontSize:10, color:'#475569', background:'#0f172a', padding:'1px 6px', borderRadius:4}}>{n.source_name}</span>
                      {n.india_relevance > 50 && (
                        <span style={{fontSize:10, color:'#f59e0b', background:'#0f172a', padding:'1px 6px', borderRadius:4}}>India: {n.india_relevance}</span>
                      )}
                      <span style={{fontSize:10, color:'#475569', marginLeft:'auto'}}>{new Date(n.published_at).toLocaleTimeString()}</span>
                    </div>
                    <p style={{fontWeight:500, fontSize:13, color:'#e2e8f0', margin:'0 0 4px', lineHeight:1.4}}>{n.headline}</p>
                    <p style={{fontSize:11, color:'#64748b', margin:0, lineHeight:1.4}}>{String(n.summary||'').slice(0,150)}...</p>
                  </div>
                ))}
                {news.length === 0 && (
                  <div style={{color:'#475569', textAlign:'center', padding:40}}>
                    No news yet. Run your Pipedream workflows to populate this feed.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'charts' && (
            <div style={{flex:1, overflowY:'auto', padding:16, display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:12, alignContent:'start'}}>
              {uniquePrices.map((p:any) => {
                const history = prices
                  .filter((x:any) => x.symbol===p.symbol)
                  .slice(0,20).reverse()
                  .map((x:any) => ({t: new Date(x.fetched_at).toLocaleTimeString(), v: x.price}))
                return (
                  <div key={p.symbol} style={{background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:14}}>
                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:10}}>
                      <div>
                        <p style={{fontWeight:600, fontSize:13, color:'#fff', margin:'0 0 2px'}}>{p.name||p.symbol}</p>
                        <p style={{fontSize:11, color:'#64748b', margin:0}}>{p.symbol}</p>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <p style={{fontWeight:700, fontSize:16, color:'#fff', margin:'0 0 2px'}}>{p.price}</p>
                        <p style={{fontSize:12, color:p.change_pct>=0?'#10b981':'#ef4444', margin:0}}>{p.change_pct>=0?'+':''}{p.change_pct}%</p>
                      </div>
                    </div>
                    {history.length > 1 ? (
                      <ResponsiveContainer width="100%" height={80}>
                        <LineChart data={history}>
                          <Line type="monotone" dataKey="v" stroke={p.change_pct>=0?'#10b981':'#ef4444'} dot={false} strokeWidth={1.5}/>
                          <XAxis dataKey="t" hide />
                          <YAxis domain={['auto','auto']} hide />
                          <Tooltip contentStyle={{background:'#0f172a', border:'1px solid #334155', fontSize:11}}/>
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div style={{height:80, display:'flex', alignItems:'center', justifyContent:'center', color:'#475569', fontSize:11}}>Collecting data...</div>
                    )}
                  </div>
                )
              })}

              <div style={{background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:14}}>
                <p style={{fontWeight:600, fontSize:13, color:'#fff', margin:'0 0 10px'}}>Events by category</p>
                {ALL_CATS.map(cat => {
                  const count = events.filter(e => e.category===cat).length
                  const pct   = events.length ? Math.round((count/events.length)*100) : 0
                  return (
                    <div key={cat} style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
                      <span style={{width:80, fontSize:11, color:'#94a3b8', textTransform:'capitalize', flexShrink:0}}>{cat}</span>
                      <div style={{flex:1, background:'#0f172a', borderRadius:4, height:8, overflow:'hidden'}}>
                        <div style={{width:pct+'%', background:COLORS[cat], height:'100%', borderRadius:4}}/>
                      </div>
                      <span style={{fontSize:11, color:'#64748b', width:30, textAlign:'right'}}>{count}</span>
                    </div>
                  )
                })}
              </div>

              {uniquePrices.length === 0 && (
                <div style={{color:'#475569', textAlign:'center', padding:40, gridColumn:'1/-1'}}>
                  No market data yet. Run Pipedream workflow 3 to populate charts.
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}