import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, useMap } from 'react-leaflet'
import NavBar from '../components/NavBar'
import { sb } from '../lib/supabase'
import { COLORS, CAT_LABELS, ALL_CATS, REGIONS, sc, sl, cavg, timeAgo } from '../lib/constants'
import 'leaflet/dist/leaflet.css'

function MapClickHandler({ onClick }:{ onClick:()=>void }) {
  const map = useMap()
  useEffect(() => { map.on('click', onClick); return () => { map.off('click', onClick) } }, [map, onClick])
  return null
}

export default function MapPage() {
  const nav = useNavigate()
  const [events,   setEvents]   = useState<any[]>([])
  const [active,   setActive]   = useState<Set<string>>(new Set(ALL_CATS))
  const [region,   setRegion]   = useState('All')
  const [selected, setSelected] = useState<any>(null)
  const [loading,  setLoading]  = useState(true)
  const [minIndia, setMinIndia] = useState(0)

  useEffect(() => {
    async function load() {
      setLoading(true)
      let q = sb.from('events').select('*').order('timestamp',{ascending:false}).limit(500)
      if (region !== 'All') q = q.eq('region', region)
      const {data} = await q
      setEvents(data||[])
      setLoading(false)
    }
    load()
  }, [region])

  const visible = events.filter(e =>
    active.has(e.category) &&
    e.latitude && e.longitude &&
    (e.india_exposure||0) >= minIndia
  )

  const handleClose = useCallback(() => setSelected(null), [])

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar eventCount={events.length} />

      <div style={{display:'flex',flex:1,overflow:'hidden'}}>

        {/* Sidebar */}
        <div style={{width:200,background:'#0f1629',borderRight:'1px solid #1e2d4a',overflowY:'auto',padding:12,display:'flex',flexDirection:'column',gap:14,flexShrink:0}}>
          <div>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.12em',margin:'0 0 8px',fontWeight:600}}>Event layers</p>
            {ALL_CATS.map(cat=>(
              <div key={cat} onClick={()=>setActive(p=>{const n=new Set(p);n.has(cat)?n.delete(cat):n.add(cat);return n})}
                style={{display:'flex',alignItems:'center',gap:8,padding:'5px 8px',borderRadius:6,marginBottom:2,cursor:'pointer',opacity:active.has(cat)?1:0.3,background:active.has(cat)?'rgba(255,255,255,0.04)':'transparent',border:active.has(cat)?'0.5px solid #1e3a5f':'0.5px solid transparent'}}>
                <span style={{width:8,height:8,borderRadius:'50%',background:COLORS[cat],flexShrink:0}}/>
                <span style={{fontSize:11,color:active.has(cat)?'#cbd5e1':'#475569'}}>{CAT_LABELS[cat]}</span>
                <span style={{marginLeft:'auto',fontSize:10,color:'#334155'}}>{events.filter(e=>e.category===cat).length}</span>
              </div>
            ))}
          </div>

          <div>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.12em',margin:'0 0 8px',fontWeight:600}}>Region</p>
            {REGIONS.map(r=>(
              <div key={r} onClick={()=>setRegion(r)}
                style={{fontSize:11,padding:'4px 8px',borderRadius:5,marginBottom:2,cursor:'pointer',background:region===r?'#1d4ed8':'transparent',color:region===r?'#fff':'#64748b',fontWeight:region===r?600:400}}>
                {r}
              </div>
            ))}
          </div>

          <div>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.12em',margin:'0 0 6px',fontWeight:600}}>Min India exposure: {minIndia}</p>
            <input type="range" min={0} max={80} step={10} value={minIndia} onChange={e=>setMinIndia(Number(e.target.value))} style={{width:'100%'}}/>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:9,color:'#334155',marginTop:2}}>
              <span>All</span><span>India critical</span>
            </div>
          </div>

          <div style={{fontSize:10,color:'#334155',borderTop:'1px solid #1e2d4a',paddingTop:8}}>
            <div style={{color:'#475569'}}>{visible.length} visible</div>
            <div style={{color:'#475569'}}>{events.length} total events</div>
            {loading && <div style={{color:'#1d4ed8',marginTop:4}}>Updating...</div>}
          </div>
        </div>

        {/* Map */}
        <div style={{flex:1,position:'relative'}}>
          <MapContainer center={[20,50]} zoom={3} style={{width:'100%',height:'100%'}} zoomControl={true}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="© CARTO" subdomains="abcd" maxZoom={18}/>
            <MapClickHandler onClick={handleClose} />
            {visible.map((ev:any) => {
              const color  = COLORS[ev.category] || '#6b7280'
              const impact = ev.global_impact || 50
              const radius = 4 + (impact/100)*10
              const isHigh = (ev.india_exposure||0) >= 70
              return (
                <CircleMarker key={ev.event_id} center={[Number(ev.latitude),Number(ev.longitude)]} radius={radius}
                  pathOptions={{fillColor:color, color:isHigh?'#fff':color, weight:isHigh?2:0.5, fillOpacity:0.85, opacity:1}}
                  eventHandlers={{
                    click: (e) => { e.originalEvent?.stopPropagation(); setSelected(ev) },
                    mouseover: (e) => e.target.setStyle({fillOpacity:1,weight:2}),
                    mouseout:  (e) => e.target.setStyle({fillOpacity:0.85,weight:isHigh?2:0.5})
                  }}
                />
              )
            })}
          </MapContainer>

          {/* Legend */}
          <div style={{position:'absolute',top:12,left:12,zIndex:1000,background:'rgba(8,13,26,0.92)',border:'0.5px solid #1e2d4a',borderRadius:10,padding:'8px 12px'}}>
            <p style={{fontSize:9,color:'#334155',textTransform:'uppercase',letterSpacing:'0.1em',margin:'0 0 6px'}}>Legend</p>
            {ALL_CATS.filter(c=>active.has(c)&&events.some(e=>e.category===c)).map(cat=>(
              <div key={cat} style={{display:'flex',alignItems:'center',gap:6,marginBottom:3}}>
                <span style={{width:7,height:7,borderRadius:'50%',background:COLORS[cat],display:'inline-block'}}/>
                <span style={{fontSize:10,color:'#64748b'}}>{CAT_LABELS[cat]} ({events.filter(e=>e.category===cat).length})</span>
              </div>
            ))}
          </div>

          {/* Click hint */}
          {!selected && visible.length > 0 && (
            <div style={{position:'absolute',bottom:20,left:'50%',transform:'translateX(-50%)',zIndex:1000,background:'rgba(8,13,26,0.85)',border:'0.5px solid #1e2d4a',borderRadius:20,padding:'5px 16px',fontSize:11,color:'#475569',pointerEvents:'none'}}>
              Click any dot for full event details
            </div>
          )}

          {/* Event detail panel */}
          {selected && (
            <div style={{position:'absolute',bottom:20,right:20,width:320,background:'#0f1629',border:'1px solid #1e3a5f',borderRadius:14,zIndex:2000,boxShadow:'0 8px 32px rgba(0,0,0,0.7)',overflow:'hidden'}}>
              <div style={{background:COLORS[selected.category]+'22',borderBottom:'0.5px solid '+(COLORS[selected.category]||'#1e2d4a')+'44',padding:'12px 16px'}}>
                <div style={{display:'flex',alignItems:'flex-start',gap:8}}>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',gap:6,marginBottom:6,flexWrap:'wrap',alignItems:'center'}}>
                      <span style={{fontSize:10,fontWeight:600,color:COLORS[selected.category],background:COLORS[selected.category]+'33',padding:'2px 8px',borderRadius:8}}>{CAT_LABELS[selected.category]}</span>
                      {selected.region&&<span style={{fontSize:10,color:'#475569'}}>📍 {selected.region}</span>}
                      <span style={{fontSize:10,color:'#334155',marginLeft:'auto'}}>{selected.timestamp?timeAgo(selected.timestamp):''}</span>
                    </div>
                    <p style={{fontWeight:600,fontSize:13,color:'#fff',margin:0,lineHeight:1.4}}>{selected.title}</p>
                  </div>
                  <button onClick={()=>setSelected(null)} style={{background:'rgba(255,255,255,0.1)',border:'none',color:'#94a3b8',cursor:'pointer',borderRadius:6,width:24,height:24,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,fontSize:12}}>✕</button>
                </div>
              </div>

              {selected.summary && (
                <div style={{padding:'10px 16px',borderBottom:'0.5px solid #1e2d4a'}}>
                  <p style={{fontSize:11,color:'#94a3b8',margin:0,lineHeight:1.6}}>{String(selected.summary).slice(0,200)}...</p>
                </div>
              )}

              <div style={{padding:'10px 16px',display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,borderBottom:'0.5px solid #1e2d4a'}}>
                {[{l:'Global',k:'global_impact'},{l:'India',k:'india_exposure'},{l:'Markets',k:'market_risk'}].map(({l,k})=>{
                  const v = selected[k]||0
                  return(
                    <div key={l} style={{background:'#080d1a',borderRadius:6,padding:'6px',textAlign:'center'}}>
                      <div style={{fontSize:18,fontWeight:700,color:sc(v)}}>{v}</div>
                      <div style={{fontSize:9,color:'#475569'}}>{l} impact</div>
                    </div>
                  )
                })}
              </div>

              <div style={{padding:'10px 16px',display:'flex',gap:8,flexWrap:'wrap'}}>
                {selected.source_url && selected.source_url.startsWith('http') && (
                  <a href={selected.source_url} target="_blank" rel="noreferrer"
                    style={{flex:1,padding:'7px 12px',background:'transparent',border:'0.5px solid #1e3a5f',color:'#64748b',borderRadius:7,cursor:'pointer',fontSize:11,textAlign:'center',textDecoration:'none'}}>
                    Original source →
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}