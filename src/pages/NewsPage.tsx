import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import { sb } from '../lib/supabase'
import { COLORS, CAT_LABELS, sc, timeAgo } from '../lib/constants'

const SOURCE_TIERS: {[k:number]:string} = {
  1: 'Official / Tier 1',
  2: 'Major media',
  3: 'Specialist',
  4: 'Analysis'
}

export default function NewsPage() {
  const nav = useNavigate()
  const [news,    setNews]    = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [catFilter,  setCatFilter]  = useState('All')
  const [tierFilter, setTierFilter] = useState('All')
  const [search,     setSearch]     = useState('')
  const [sort,       setSort]       = useState<'india'|'time'>('india')

  useEffect(() => {
    async function load() {
      setLoading(true)
      let q = sb.from('news_items').select('*').order(sort==='india'?'india_relevance':'published_at',{ascending:false}).limit(300)
      if (catFilter !== 'All') q = q.eq('category', catFilter)
      const {data} = await q
      setNews(data||[])
      setLoading(false)
    }
    load()
  }, [catFilter, sort])

  const filtered = news.filter(n => {
    if (tierFilter !== 'All' && String(n.source_tier) !== tierFilter) return false
    if (search && !n.headline?.toLowerCase().includes(search.toLowerCase()) && !n.source_name?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar newsCount={news.length} />

      {/* Filter bar */}
      <div style={{padding:'8px 16px',background:'#080d1a',borderBottom:'1px solid #1e2d4a',display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search headlines..."
          style={{padding:'5px 12px',background:'#0f1629',border:'0.5px solid #1e2d4a',color:'#e2e8f0',borderRadius:8,fontSize:12,width:220,outline:'none'}}/>

        <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
          {['All','conflict','energy','shipping','markets','geopolitics','disaster','cyber'].map(f=>(
            <button key={f} onClick={()=>setCatFilter(f)}
              style={{padding:'3px 10px',background:catFilter===f?'#1d4ed8':'transparent',border:catFilter===f?'none':'0.5px solid #1e3a5f',color:catFilter===f?'#fff':'#64748b',borderRadius:10,cursor:'pointer',fontSize:11,textTransform:'capitalize'}}>
              {f}
            </button>
          ))}
        </div>

        <div style={{display:'flex',gap:4}}>
          {['All','1','2','3'].map(t=>(
            <button key={t} onClick={()=>setTierFilter(t)}
              style={{padding:'3px 10px',background:tierFilter===t?'#334155':'transparent',border:'0.5px solid #1e3a5f',color:tierFilter===t?'#fff':'#64748b',borderRadius:10,cursor:'pointer',fontSize:11}}>
              {t==='All'?'All tiers':SOURCE_TIERS[Number(t)]}
            </button>
          ))}
        </div>

        <div style={{marginLeft:'auto',display:'flex',gap:4}}>
          <button onClick={()=>setSort('india')} style={{padding:'3px 10px',background:sort==='india'?'#1d4ed8':'transparent',border:'0.5px solid #1e3a5f',color:sort==='india'?'#fff':'#64748b',borderRadius:10,cursor:'pointer',fontSize:11}}>🇮🇳 India first</button>
          <button onClick={()=>setSort('time')}  style={{padding:'3px 10px',background:sort==='time'?'#1d4ed8':'transparent',border:'0.5px solid #1e3a5f',color:sort==='time'?'#fff':'#64748b',borderRadius:10,cursor:'pointer',fontSize:11}}>⏱ Latest first</button>
        </div>
        <span style={{fontSize:11,color:'#334155'}}>{filtered.length} articles</span>
      </div>

      {/* News grid */}
      <div style={{flex:1,overflowY:'auto',padding:16}}>
        {loading ? (
          <div style={{textAlign:'center',padding:60,color:'#334155'}}>Loading news...</div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))',gap:10}}>
            {filtered.map((n:any) => (
              <div key={n.id} onClick={()=>nav('/story/'+n.id)}
                style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:12,padding:'14px 16px',cursor:'pointer',display:'flex',flexDirection:'column',gap:8,transition:'all 0.1s'}}
                onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#1e3a5f';(e.currentTarget as HTMLElement).style.background='#111827'}}
                onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='#1e2d4a';(e.currentTarget as HTMLElement).style.background='#0f1629'}}>

                <div style={{display:'flex',gap:5,flexWrap:'wrap',alignItems:'center'}}>
                  <span style={{fontSize:10,fontWeight:600,color:COLORS[n.category]||'#94a3b8',background:(COLORS[n.category]||'#94a3b8')+'22',padding:'2px 8px',borderRadius:8}}>
                    {CAT_LABELS[n.category]||n.category}
                  </span>
                  <span style={{fontSize:10,color:'#475569',background:'#1e293b',padding:'2px 8px',borderRadius:8}}>{n.source_name}</span>
                  {n.source_tier===1&&<span style={{fontSize:9,color:'#10b981',background:'#10b98122',padding:'1px 6px',borderRadius:6}}>Tier 1</span>}
                  {(n.india_relevance||0)>60&&(
                    <span style={{fontSize:10,color:'#f59e0b',background:'#f59e0b22',padding:'2px 8px',borderRadius:8,fontWeight:600}}>🇮🇳 {n.india_relevance}</span>
                  )}
                  <span style={{fontSize:10,color:'#334155',marginLeft:'auto'}}>{n.published_at?timeAgo(n.published_at):''}</span>
                </div>

                <h3 style={{fontSize:13,fontWeight:600,color:'#e2e8f0',margin:0,lineHeight:1.4}}>{n.headline}</h3>

                {n.summary && (
                  <p style={{fontSize:11,color:'#475569',margin:0,lineHeight:1.5}}>{String(n.summary).slice(0,120)}...</p>
                )}

                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:'auto',paddingTop:4,borderTop:'0.5px solid #1e2d4a'}}>
                  <span style={{fontSize:10,color:'#334155'}}>{n.region||'Global'}</span>
                  <span style={{fontSize:11,color:'#1d4ed8',fontWeight:500}}>AI summary + source →</span>
                </div>
              </div>
            ))}
            {filtered.length===0&&(
              <div style={{textAlign:'center',padding:60,color:'#334155',gridColumn:'1/-1'}}>
                <div style={{fontSize:32,marginBottom:12}}>📰</div>
                <div style={{fontSize:14}}>No articles found</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}