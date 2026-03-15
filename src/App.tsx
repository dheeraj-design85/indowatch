import { useState, useEffect, useCallback, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, useMap } from 'react-leaflet'
import { createClient } from '@supabase/supabase-js'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import 'leaflet/dist/leaflet.css'

const sb = createClient(
  (import.meta.env.VITE_SUPABASE_URL as string) || '',
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || ''
)

const COLORS: {[k:string]:string} = {
  conflict:   '#ef4444',
  energy:     '#f59e0b',
  cyber:      '#3b82f6',
  disaster:   '#ec4899',
  sanctions:  '#8b5cf6',
  shipping:   '#10b981',
  markets:    '#06b6d4',
  geopolitics:'#a78bfa',
  protest:    '#6b7280'
}

const CAT_LABELS: {[k:string]:string} = {
  conflict:   'Conflict',
  energy:     'Energy',
  cyber:      'Cyber',
  disaster:   'Disaster',
  sanctions:  'Sanctions',
  shipping:   'Shipping',
  markets:    'Markets',
  geopolitics:'Geopolitics',
  protest:    'Protest'
}

const ALL_CATS = Object.keys(COLORS)
const REGIONS  = ['All','West Asia','South Asia','East Asia','Europe','Africa','Americas','Indian Ocean']

function sc(v:number){ return v>=70?'#ef4444':v>=50?'#f59e0b':'#10b981' }
function sl(v:number){ return v>=70?'High':v>=50?'Moderate':'Low' }
function cavg(arr:any[], key:string){
  return arr.length ? Math.round(arr.reduce((s,e)=>s+(e[key]||0),0)/arr.length) : 0
}
function timeAgo(ts:string){
  const diff = Date.now() - new Date(ts).getTime()
  const m = Math.floor(diff/60000)
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m/60)
  if (h < 24) return h + 'h ago'
  return Math.floor(h/24) + 'd ago'
}

function MapClickHandler({ onMapClick }:{ onMapClick:()=>void }) {
  const map = useMap()
  useEffect(() => {
    map.on('click', onMapClick)
    return () => { map.off('click', onMapClick) }
  }, [map, onMapClick])
  return null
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
  const [mapReady, setMapReady] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      let q = sb.from('events').select('*').order('timestamp',{ascending:false}).limit(500)
      if (region !== 'All') q = q.eq('region', region)
      const {data:ev} = await q
      setEvents(ev || [])

      let nq = sb.from('news_items').select('*').order('published_at',{ascending:false}).limit(150)
      if (nFilter !== 'All') nq = nq.eq('category', nFilter)
      const {data:nw} = await nq
      setNews(nw || [])

      const {data:pr} = await sb.from('market_prices').select('*').order('fetched_at',{ascending:false}).limit(200)
      setPrices(pr || [])
    } catch(e) {
      console.log('Load error:', e)
    }
    setLoading(false)
  }, [region, nFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const t = setInterval(load, 300000)
    return () => clearInterval(t)
  }, [load])

  const visible = events.filter(e => active.has(e.category))
  const g   = cavg(visible.slice(0,20), 'global_impact') || 50
  const ind = cavg(visible.slice(0,20), 'india_exposure') || 30
  const mkt = cavg(visible.slice(0,20), 'market_risk') || 40

  const uniquePrices = Object.values(
    prices.reduce((acc:any, p:any) => {
      if (!acc[p.symbol]) acc[p.symbol] = p
      return acc
    }, {})
  ) as any[]

  const toggleCat = (cat:string) => setActive(prev => {
    const next = new Set(prev)
    next.has(cat) ? next.delete(cat) : next.add(cat)
    return next
  })

  const handleMarkerClick = useCallback((ev:any, e:any) => {
    e.originalEvent?.stopPropagation()
    setSelected(ev)
  }, [])

  const handleMapClick = useCallback(() => {
    setSelected(null)
  }, [])

  const openSource = (url:string) => {
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0',fontFamily:'system-ui,sans-serif',fontSize:13}}>

      {/* ── Top bar ── */}
      <div style={{display:'flex',alignItems:'center',gap:12,padding:'6px 16px',background:'#0f1629',borderBottom:'1px solid #1e2d4a',flexWrap:'wrap',zIndex:100}}>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <div style={{width:8,height:8,borderRadius:'50%',background:'#10b981',boxShadow:'0 0 6px #10b981'}}/>
          <span style={{fontWeight:700,fontSize:16,color:'#fff',letterSpacing:'0.03em'}}>◈ IndoWatch</span>
          <span style={{fontSize:10,color:'#475569',background:'#1e293b',padding:'1px 8px',borderRadius:10}}>LIVE</span>
        </div>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {[{l:'Global Impact',v:g},{l:'India Exposure',v:ind},{l:'Market Risk',v:mkt}].map(({l,v}) => (
            <div key={l} style={{display:'flex',alignItems:'center',gap:5,background:'#1e293b',padding:'3px 10px',borderRadius:6,border:'0.5px solid #334155'}}>
              <div style={{width:6,height:6,borderRadius:'50%',background:sc(v)}}/>
              <span style={{fontSize:11,color:'#94a3b8'}}>{l}:</span>
              <span style={{fontSize:12,fontWeight:700,color:sc(v)}}>{v}</span>
              <span style={{fontSize:10,color:'#475569'}}>/100</span>
            </div>
          ))}
        </div>
        <div style={{display:'flex',gap:4,marginLeft:'auto'}}>
          {(['map','news','charts'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{padding:'5px 14px',background:tab===t?'#1d4ed8':'transparent',border:tab===t?'none':'0.5px solid #334155',color:tab===t?'#fff':'#94a3b8',borderRadius:6,cursor:'pointer',fontSize:12,fontWeight:tab===t?600:400,textTransform:'capitalize',transition:'all 0.15s'}}>
              {t === 'map' ? '🗺 Map' : t === 'news' ? '📰 News' : '📊 Charts'}
            </button>
          ))}
        </div>
        <button onClick={load}
          style={{padding:'5px 12px',background:'transparent',border:'0.5px solid #334155',color:loading?'#475569':'#94a3b8',borderRadius:6,cursor:'pointer',fontSize:11}}>
          {loading ? '⟳ Loading...' : '↻ Refresh'}
        </button>
      </div>

      {/* ── Market ticker ── */}
      <div style={{display:'flex',background:'#080d1a',borderBottom:'1px solid #1e2d4a',overflowX:'auto',flexShrink:0}}>
        {uniquePrices.map((p:any) => (
          <div key={p.symbol}
            style={{display:'flex',alignItems:'center',gap:8,padding:'5px 16px',borderRight:'1px solid #1e2d4a',whiteSpace:'nowrap',cursor:'pointer'}}
            onClick={() => setTab('charts')}>
            <span style={{fontSize:11,color:'#64748b'}}>{p.name||p.symbol}</span>
            <span style={{fontSize:13,fontWeight:700,color:'#fff'}}>{p.price?.toLocaleString()}</span>
            <span style={{fontSize:11,fontWeight:500,color:p.change_pct>=0?'#10b981':'#ef4444'}}>
              {p.change_pct>=0?'▲':'▼'} {Math.abs(p.change_pct)}%
            </span>
          </div>
        ))}
        {uniquePrices.length === 0 && (
          <div style={{padding:'5px 16px',fontSize:11,color:'#334155',fontStyle:'italic'}}>
            Market prices loading... run Pipedream workflow 3
          </div>
        )}
      </div>

      <div style={{display:'flex',flex:1,overflow:'hidden'}}>

        {/* ── Left sidebar ── */}
        <div style={{width:180,background:'#0f1629',borderRight:'1px solid #1e2d4a',overflowY:'auto',padding:12,display:'flex',flexDirection:'column',gap:16,flexShrink:0}}>

          {/* Layers */}
          <div>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.12em',margin:'0 0 8px',fontWeight:600}}>Event layers</p>
            {ALL_CATS.map(cat => (
              <div key={cat} onClick={() => toggleCat(cat)}
                style={{display:'flex',alignItems:'center',gap:8,padding:'5px 8px',borderRadius:6,marginBottom:2,cursor:'pointer',opacity:active.has(cat)?1:0.3,background:active.has(cat)?'rgba(255,255,255,0.05)':'transparent',transition:'all 0.1s',border:active.has(cat)?'0.5px solid #1e3a5f':'0.5px solid transparent'}}>
                <span style={{width:8,height:8,borderRadius:'50%',background:COLORS[cat],flexShrink:0,boxShadow:active.has(cat)?`0 0 4px ${COLORS[cat]}`:'none'}}/>
                <span style={{fontSize:11,color:active.has(cat)?'#cbd5e1':'#475569'}}>{CAT_LABELS[cat]}</span>
                <span style={{marginLeft:'auto',fontSize:10,color:'#334155'}}>{events.filter(e=>e.category===cat).length}</span>
              </div>
            ))}
          </div>

          {/* Region */}
          <div>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.12em',margin:'0 0 8px',fontWeight:600}}>Region filter</p>
            {REGIONS.map(r => (
              <div key={r} onClick={() => setRegion(r)}
                style={{fontSize:11,padding:'4px 8px',borderRadius:5,marginBottom:2,cursor:'pointer',background:region===r?'#1d4ed8':'transparent',color:region===r?'#fff':'#64748b',fontWeight:region===r?600:400,transition:'all 0.1s'}}>
                {r}
              </div>
            ))}
          </div>

          {/* India monitor */}
          <div>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.12em',margin:'0 0 8px',fontWeight:600}}>India monitor</p>
            {[
              {label:'Crude oil',   cat:'energy'},
              {label:'Shipping',    cat:'shipping'},
              {label:'Conflicts',   cat:'conflict'},
              {label:'Cyber',       cat:'cyber'},
              {label:'Markets',     cat:'markets'},
            ].map(({label,cat}) => {
              const a = cavg(events.filter(e=>e.category===cat), 'india_exposure')
              return (
                <div key={label} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'4px 0',borderBottom:'1px solid #0f172a'}}>
                  <span style={{fontSize:11,color:'#64748b'}}>{label}</span>
                  <span style={{fontSize:10,fontWeight:600,color:sc(a),background:sc(a)+'22',padding:'1px 7px',borderRadius:10}}>{sl(a)}</span>
                </div>
              )
            })}
          </div>

          <div style={{fontSize:10,color:'#1e3a5f',borderTop:'1px solid #1e2d4a',paddingTop:8,lineHeight:1.8}}>
            <div style={{color:'#475569'}}>{events.length} events</div>
            <div style={{color:'#475569'}}>{news.length} news items</div>
            <div style={{color:'#1d4ed8',fontWeight:500}}>1000+ sources</div>
            <div style={{color:'#334155',marginTop:4,fontSize:9}}>Updates every 5 min</div>
          </div>
        </div>

        {/* ── Main content ── */}
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',position:'relative'}}>

          {/* ══ MAP TAB ══ */}
          {tab === 'map' && (
            <div style={{flex:1,position:'relative'}}>
              <MapContainer
                center={[20, 60]}
                zoom={3}
                style={{width:'100%',height:'100%'}}
                zoomControl={false}
                whenReady={() => setMapReady(true)}>
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  attribution="© CARTO"
                  subdomains="abcd"
                  maxZoom={19}
                />
                <MapClickHandler onMapClick={handleMapClick} />
                {mapReady && visible.map((ev:any) => {
                  if (!ev.latitude || !ev.longitude) return null
                  const color  = COLORS[ev.category] || '#6b7280'
                  const impact = ev.global_impact || 50
                  const radius = 4 + (impact / 100) * 10
                  const isHigh = (ev.india_exposure || 0) >= 70

                  return (
                    <CircleMarker
                      key={ev.event_id}
                      center={[Number(ev.latitude), Number(ev.longitude)]}
                      radius={radius}
                      pathOptions={{
                        fillColor: color,
                        color: isHigh ? '#fff' : color,
                        weight: isHigh ? 2 : 0.5,
                        opacity: 1,
                        fillOpacity: 0.85
                      }}
                      eventHandlers={{
                        click: (e) => handleMarkerClick(ev, e),
                        mouseover: (e) => { e.target.setStyle({ fillOpacity: 1, weight: 2 }) },
                        mouseout:  (e) => { e.target.setStyle({ fillOpacity: 0.85, weight: isHigh ? 2 : 0.5 }) }
                      }}>
                    </CircleMarker>
                  )
                })}
              </MapContainer>

              {/* Event count badge */}
              <div style={{position:'absolute',top:12,right:12,zIndex:1000,background:'rgba(10,15,30,0.9)',border:'0.5px solid #1e2d4a',borderRadius:8,padding:'6px 12px',display:'flex',gap:12}}>
                {ALL_CATS.filter(c => active.has(c)).slice(0,4).map(cat => (
                  <div key={cat} style={{display:'flex',alignItems:'center',gap:4}}>
                    <span style={{width:6,height:6,borderRadius:'50%',background:COLORS[cat],display:'inline-block'}}/>
                    <span style={{fontSize:10,color:'#64748b'}}>{events.filter(e=>e.category===cat).length}</span>
                  </div>
                ))}
                <span style={{fontSize:10,color:'#475569'}}>{visible.length} visible</span>
              </div>

              {/* ── Event detail panel ── */}
              {selected !== null && (
                <div style={{position:'absolute',bottom:20,right:20,width:300,background:'#0f1629',border:'1px solid #1e3a5f',borderRadius:14,padding:0,zIndex:2000,boxShadow:'0 8px 32px rgba(0,0,0,0.6)',overflow:'hidden'}}>

                  {/* Header */}
                  <div style={{background:COLORS[selected.category]+'22',borderBottom:'0.5px solid '+COLORS[selected.category]+'44',padding:'10px 14px',display:'flex',alignItems:'flex-start',gap:8}}>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>
                        <span style={{fontSize:10,fontWeight:600,color:COLORS[selected.category],background:COLORS[selected.category]+'33',padding:'2px 8px',borderRadius:10}}>
                          {CAT_LABELS[selected.category]||selected.category}
                        </span>
                        <span style={{fontSize:10,color:'#475569'}}>{selected.region||'Unknown'}</span>
                        <span style={{fontSize:10,color:'#334155',marginLeft:'auto'}}>{selected.timestamp ? timeAgo(selected.timestamp) : ''}</span>
                      </div>
                      <p style={{fontWeight:600,fontSize:13,color:'#fff',margin:0,lineHeight:1.4}}>{selected.title||'Unknown event'}</p>
                    </div>
                    <button onClick={() => setSelected(null)}
                      style={{background:'rgba(255,255,255,0.1)',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:14,borderRadius:6,width:24,height:24,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                      ✕
                    </button>
                  </div>

                  {/* Summary */}
                  {selected.summary && (
                    <div style={{padding:'10px 14px',borderBottom:'0.5px solid #1e2d4a'}}>
                      <p style={{fontSize:11,color:'#94a3b8',margin:0,lineHeight:1.6}}>{String(selected.summary).slice(0,180)}{selected.summary?.length > 180 ? '...' : ''}</p>
                    </div>
                  )}

                  {/* Scores */}
                  <div style={{padding:'10px 14px',display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,borderBottom:'0.5px solid #1e2d4a'}}>
                    {[
                      {l:'Global impact',  k:'global_impact'},
                      {l:'India exposure', k:'india_exposure'},
                      {l:'Market risk',    k:'market_risk'},
                    ].map(({l,k}) => {
                      const v = selected[k] || 0
                      return (
                        <div key={l} style={{background:'#080d1a',borderRadius:8,padding:'8px',textAlign:'center',border:'0.5px solid #1e2d4a'}}>
                          <div style={{fontSize:20,fontWeight:700,color:sc(v)}}>{v}</div>
                          <div style={{fontSize:9,color:'#475569',marginTop:2,lineHeight:1.3}}>{l}</div>
                          <div style={{fontSize:9,fontWeight:600,color:sc(v)}}>{sl(v)}</div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Source + country */}
                  <div style={{padding:'8px 14px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                    <div>
                      <span style={{fontSize:10,color:'#475569'}}>Source: </span>
                      <span style={{fontSize:10,color:'#64748b',fontWeight:500}}>{selected.source||'Unknown'}</span>
                      {selected.country && selected.country !== 'Unknown' && (
                        <span style={{fontSize:10,color:'#334155'}}> · {selected.country}</span>
                      )}
                    </div>
                    {selected.source_url && selected.source_url.startsWith('http') && (
                      <button
                        onClick={() => openSource(selected.source_url)}
                        style={{padding:'5px 12px',background:'#1d4ed8',border:'none',color:'#fff',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:500}}>
                        Read source →
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Click hint */}
              {visible.length > 0 && selected === null && (
                <div style={{position:'absolute',bottom:20,left:'50%',transform:'translateX(-50%)',zIndex:1000,background:'rgba(10,15,30,0.85)',border:'0.5px solid #1e2d4a',borderRadius:20,padding:'5px 14px',fontSize:11,color:'#475569',pointerEvents:'none'}}>
                  Click any dot to see event details
                </div>
              )}
            </div>
          )}

          {/* ══ NEWS TAB ══ */}
          {tab === 'news' && (
            <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
              <div style={{display:'flex',gap:6,padding:'8px 14px',background:'#0f1629',borderBottom:'1px solid #1e2d4a',flexWrap:'wrap'}}>
                {['All','conflict','energy','shipping','markets','geopolitics','disaster','cyber'].map(f => (
                  <button key={f} onClick={() => setNFilter(f)}
                    style={{padding:'3px 12px',background:nFilter===f?'#1d4ed8':'transparent',border:nFilter===f?'none':'0.5px solid #1e3a5f',color:nFilter===f?'#fff':'#64748b',borderRadius:12,cursor:'pointer',fontSize:11,textTransform:'capitalize',transition:'all 0.1s'}}>
                    {f}
                  </button>
                ))}
                <span style={{marginLeft:'auto',fontSize:11,color:'#334155',alignSelf:'center'}}>{news.length} articles</span>
              </div>
              <div style={{flex:1,overflowY:'auto',padding:12,display:'flex',flexDirection:'column',gap:6}}>
                {news.map((n:any) => (
                  <div key={n.id}
                    onClick={() => { if(n.url) openSource(String(n.url)) }}
                    style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:10,padding:'10px 14px',cursor:n.url?'pointer':'default',transition:'all 0.1s'}}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1e3a5f'; (e.currentTarget as HTMLElement).style.background = '#111827' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1e2d4a'; (e.currentTarget as HTMLElement).style.background = '#0f1629' }}>
                    <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:5,flexWrap:'wrap'}}>
                      <span style={{fontSize:10,fontWeight:600,color:COLORS[n.category]||'#94a3b8',padding:'1px 7px',borderRadius:10,background:(COLORS[n.category]||'#94a3b8')+'22'}}>
                        {CAT_LABELS[n.category]||n.category||'General'}
                      </span>
                      <span style={{fontSize:10,color:'#475569',background:'#1e293b',padding:'1px 7px',borderRadius:10}}>{n.source_name}</span>
                      {(n.india_relevance||0) > 50 && (
                        <span style={{fontSize:10,color:'#f59e0b',background:'#f59e0b22',padding:'1px 7px',borderRadius:10,fontWeight:600}}>
                          🇮🇳 India: {n.india_relevance}
                        </span>
                      )}
                      <span style={{fontSize:10,color:'#334155',marginLeft:'auto'}}>{n.published_at ? timeAgo(n.published_at) : ''}</span>
                    </div>
                    <p style={{fontWeight:500,fontSize:13,color:'#e2e8f0',margin:'0 0 4px',lineHeight:1.4}}>{n.headline}</p>
                    {n.summary && (
                      <p style={{fontSize:11,color:'#475569',margin:0,lineHeight:1.5}}>{String(n.summary).slice(0,160)}...</p>
                    )}
                    {n.url && (
                      <div style={{marginTop:6,fontSize:10,color:'#1d4ed8'}}>Click to read full article →</div>
                    )}
                  </div>
                ))}
                {news.length === 0 && (
                  <div style={{textAlign:'center',padding:60,color:'#334155'}}>
                    <div style={{fontSize:32,marginBottom:12}}>📰</div>
                    <div style={{fontSize:14,fontWeight:500}}>No news items yet</div>
                    <div style={{fontSize:12,marginTop:4}}>Run Pipedream Workflow 1 to populate this feed</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ CHARTS TAB ══ */}
          {tab === 'charts' && (
            <div style={{flex:1,overflowY:'auto',padding:16,display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:12,alignContent:'start'}}>
              {uniquePrices.map((p:any) => {
                const history = prices
                  .filter((x:any) => x.symbol === p.symbol)
                  .slice(0,24).reverse()
                  .map((x:any) => ({t: new Date(x.fetched_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), v: x.price}))
                const isUp = p.change_pct >= 0
                return (
                  <div key={p.symbol} style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:12,padding:16,transition:'border-color 0.1s'}}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = '#1e3a5f'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = '#1e2d4a'}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                      <div>
                        <p style={{fontWeight:700,fontSize:14,color:'#fff',margin:'0 0 2px'}}>{p.name||p.symbol}</p>
                        <p style={{fontSize:11,color:'#475569',margin:0,fontFamily:'monospace'}}>{p.symbol}</p>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <p style={{fontWeight:700,fontSize:18,color:'#fff',margin:'0 0 2px'}}>
                          {p.price?.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}
                          <span style={{fontSize:11,color:'#475569',marginLeft:4}}>{p.currency}</span>
                        </p>
                        <p style={{fontSize:12,fontWeight:600,color:isUp?'#10b981':'#ef4444',margin:0}}>
                          {isUp?'▲':'▼'} {Math.abs(p.change_pct)}%
                        </p>
                      </div>
                    </div>
                    {history.length > 1 ? (
                      <ResponsiveContainer width="100%" height={70}>
                        <LineChart data={history}>
                          <Line type="monotone" dataKey="v" stroke={isUp?'#10b981':'#ef4444'} dot={false} strokeWidth={1.5}/>
                          <XAxis dataKey="t" hide />
                          <YAxis domain={['auto','auto']} hide />
                          <Tooltip
                            contentStyle={{background:'#080d1a',border:'0.5px solid #1e2d4a',borderRadius:6,fontSize:11}}
                            labelStyle={{color:'#64748b'}}
                            itemStyle={{color:isUp?'#10b981':'#ef4444'}}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div style={{height:70,display:'flex',alignItems:'center',justifyContent:'center',color:'#334155',fontSize:11}}>Collecting price history...</div>
                    )}
                  </div>
                )
              })}

              {/* Event intensity bar chart */}
              <div style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:12,padding:16}}>
                <p style={{fontWeight:600,fontSize:13,color:'#fff',margin:'0 0 12px'}}>Event intensity</p>
                {ALL_CATS.map(cat => {
                  const count = events.filter(e => e.category===cat).length
                  const pct   = events.length ? Math.round((count/events.length)*100) : 0
                  return (
                    <div key={cat} style={{display:'flex',alignItems:'center',gap:8,marginBottom:7}}>
                      <span style={{width:72,fontSize:11,color:'#64748b',textTransform:'capitalize',flexShrink:0}}>{cat}</span>
                      <div style={{flex:1,background:'#080d1a',borderRadius:4,height:6,overflow:'hidden'}}>
                        <div style={{width:pct+'%',background:COLORS[cat],height:'100%',borderRadius:4,transition:'width 0.8s ease'}}/>
                      </div>
                      <span style={{fontSize:11,color:'#475569',width:28,textAlign:'right',flexShrink:0}}>{count}</span>
                    </div>
                  )
                })}
              </div>

              {uniquePrices.length === 0 && (
                <div style={{textAlign:'center',padding:60,color:'#334155',gridColumn:'1/-1'}}>
                  <div style={{fontSize:32,marginBottom:12}}>📊</div>
                  <div style={{fontSize:14,fontWeight:500,color:'#475569'}}>No market data yet</div>
                  <div style={{fontSize:12,marginTop:4}}>Run Pipedream Workflow 3 to populate charts</div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}