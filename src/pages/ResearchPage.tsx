import { useState, useEffect } from 'react'
import NavBar from '../components/NavBar'
import { sb } from '../lib/supabase'
import { timeAgo } from '../lib/constants'

const STATIC_RESEARCH = [
  { title:'India-China LAC disengagement: strategic implications for 2026', source:'IDSA', type:'Think tank', topic:'Security', date:'Mar 2026', url:'https://idsa.in', tier:1 },
  { title:'Red Sea crisis and India crude oil import cost surge', source:'ORF', type:'Think tank', topic:'Energy', date:'Mar 2026', url:'https://orfonline.org', tier:1 },
  { title:'Indo-Pacific energy security: a multilateral framework', source:'Carnegie', type:'Think tank', topic:'Energy', date:'Feb 2026', url:'https://carnegieendowment.org', tier:2 },
  { title:'India trade deficit and West Asia geopolitical risk', source:'Brookings', type:'Think tank', topic:'Economy', date:'Feb 2026', url:'https://brookings.edu', tier:2 },
  { title:'Nuclear developments in South Asia: threat assessment 2026', source:'SIPRI', type:'Research', topic:'Security', date:'Jan 2026', url:'https://sipri.org', tier:2 },
  { title:'Global sanctions regimes and India strategic autonomy', source:'Chatham House', type:'Think tank', topic:'Geopolitics', date:'Jan 2026', url:'https://chathamhouse.org', tier:2 },
  { title:'RBI annual report: external sector risks', source:'RBI India', type:'Official', topic:'Economy', date:'Mar 2026', url:'https://rbi.org.in', tier:1 },
  { title:'India external affairs annual report 2025-26', source:'MEA India', type:'Official', topic:'Geopolitics', date:'Mar 2026', url:'https://mea.gov.in', tier:1 },
  { title:'World Economic Outlook: Asia emerging risks', source:'IMF', type:'Official', topic:'Economy', date:'Apr 2026', url:'https://imf.org', tier:1 },
  { title:'Global oil market report: Q1 2026', source:'IEA', type:'Official', topic:'Energy', date:'Mar 2026', url:'https://iea.org', tier:1 },
  { title:'Conflict escalation in West Asia: scenario analysis', source:'Crisis Group', type:'Research', topic:'Security', date:'Mar 2026', url:'https://crisisgroup.org', tier:2 },
  { title:'Strait of Hormuz chokepoint risk assessment', source:'RAND Corp', type:'Research', topic:'Security', date:'Feb 2026', url:'https://rand.org', tier:2 },
  { title:'India semiconductor supply chain: China exposure', source:'VIF India', type:'Think tank', topic:'Technology', date:'Feb 2026', url:'https://vifindia.org', tier:1 },
  { title:'Belt and Road Initiative and India strategic concerns', source:'IPCS', type:'Think tank', topic:'Geopolitics', date:'Jan 2026', url:'https://ipcs.org', tier:1 },
  { title:'Fertilizer import dependency: India food security risk', source:'ORF', type:'Think tank', topic:'Economy', date:'Jan 2026', url:'https://orfonline.org', tier:1 },
  { title:'Pakistan economic crisis: spillover risks for India', source:'IDSA', type:'Think tank', topic:'Security', date:'Mar 2026', url:'https://idsa.in', tier:1 },
]

export default function ResearchPage() {
  const [topicFilter, setTopicFilter] = useState('All')
  const [typeFilter,  setTypeFilter]  = useState('All')
  const [search,      setSearch]      = useState('')
  const [liveResearch, setLiveResearch] = useState<any[]>([])

  useEffect(() => {
    // Pull think tank articles from news_items
    sb.from('news_items')
      .select('*')
      .in('source_name', ['IDSA India','ORF India','VIF India','Carnegie','Brookings','RAND Corp','Chatham House','Crisis Group','SIPRI','War on Rocks','Bellingcat','Foreign Policy','Foreign Affairs','PIB India','MEA India','RBI India'])
      .order('published_at',{ascending:false})
      .limit(50)
      .then(({data}) => setLiveResearch(data||[]))
  }, [])

  const topics = ['All','Security','Energy','Economy','Geopolitics','Technology']
  const types  = ['All','Official','Think tank','Research']

  const filtered = STATIC_RESEARCH.filter(r => {
    if (topicFilter !== 'All' && r.topic !== topicFilter) return false
    if (typeFilter  !== 'All' && r.type  !== typeFilter)  return false
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !r.source.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const tierColor = (t:number) => t===1 ? '#10b981' : '#94a3b8'
  const tierLabel = (t:number) => t===1 ? 'Tier 1 — Official/India' : 'Tier 2 — Global analysis'

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar />

      <div style={{padding:'10px 16px',background:'#080d1a',borderBottom:'1px solid #1e2d4a',display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search research..."
          style={{padding:'5px 12px',background:'#0f1629',border:'0.5px solid #1e2d4a',color:'#e2e8f0',borderRadius:8,fontSize:12,width:220,outline:'none'}}/>
        <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
          {topics.map(t=>(
            <button key={t} onClick={()=>setTopicFilter(t)}
              style={{padding:'3px 10px',background:topicFilter===t?'#1d4ed8':'transparent',border:topicFilter===t?'none':'0.5px solid #1e3a5f',color:topicFilter===t?'#fff':'#64748b',borderRadius:10,cursor:'pointer',fontSize:11}}>
              {t}
            </button>
          ))}
        </div>
        <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
          {types.map(t=>(
            <button key={t} onClick={()=>setTypeFilter(t)}
              style={{padding:'3px 10px',background:typeFilter===t?'#334155':'transparent',border:'0.5px solid #1e3a5f',color:typeFilter===t?'#fff':'#64748b',borderRadius:10,cursor:'pointer',fontSize:11}}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div style={{flex:1,overflowY:'auto',padding:16}}>

        {/* Live research from think tanks */}
        {liveResearch.length > 0 && (
          <div style={{marginBottom:24}}>
            <h3 style={{fontSize:13,fontWeight:600,color:'#fff',marginBottom:12,display:'flex',alignItems:'center',gap:8}}>
              <span style={{width:7,height:7,borderRadius:'50%',background:'#10b981',display:'inline-block',boxShadow:'0 0 5px #10b981'}}/>
              Live research and analysis — updated automatically
            </h3>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))',gap:10}}>
              {liveResearch.map((r:any)=>(
                <div key={r.id}
                  onClick={()=>{ if(r.url) window.open(r.url,'_blank','noopener,noreferrer') }}
                  style={{background:'#0f1629',border:'0.5px solid #1e3a5f',borderRadius:12,padding:'14px 16px',cursor:'pointer',transition:'all 0.1s'}}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='#111827'}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='#0f1629'}}>
                  <div style={{display:'flex',gap:6,marginBottom:8,flexWrap:'wrap',alignItems:'center'}}>
                    <span style={{fontSize:10,color:'#10b981',background:'#10b98122',padding:'1px 7px',borderRadius:8,fontWeight:600}}>{r.source_name}</span>
                    <span style={{fontSize:10,color:'#475569'}}>{r.published_at?timeAgo(r.published_at):''}</span>
                    {(r.india_relevance||0)>50&&<span style={{fontSize:9,color:'#f59e0b'}}>🇮🇳 {r.india_relevance}</span>}
                  </div>
                  <h3 style={{fontSize:12,fontWeight:600,color:'#e2e8f0',margin:'0 0 6px',lineHeight:1.4}}>{r.headline}</h3>
                  {r.summary&&<p style={{fontSize:11,color:'#475569',margin:'0 0 8px',lineHeight:1.5}}>{String(r.summary).slice(0,120)}...</p>}
                  <span style={{fontSize:10,color:'#1d4ed8'}}>Read full paper →</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Curated research library */}
        <h3 style={{fontSize:13,fontWeight:600,color:'#94a3b8',marginBottom:12}}>Curated intelligence research library ({filtered.length} papers)</h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))',gap:10}}>
          {filtered.map((r,i)=>(
            <div key={i}
              onClick={()=>window.open(r.url,'_blank','noopener,noreferrer')}
              style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:12,padding:'14px 16px',cursor:'pointer',transition:'all 0.1s'}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#1e3a5f';(e.currentTarget as HTMLElement).style.background='#111827'}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='#1e2d4a';(e.currentTarget as HTMLElement).style.background='#0f1629'}}>
              <div style={{display:'flex',gap:5,marginBottom:8,flexWrap:'wrap',alignItems:'center'}}>
                <span style={{fontSize:9,fontWeight:600,color:tierColor(r.tier),background:tierColor(r.tier)+'22',padding:'1px 7px',borderRadius:8}}>{r.source}</span>
                <span style={{fontSize:9,color:'#475569',background:'#1e293b',padding:'1px 7px',borderRadius:8}}>{r.type}</span>
                <span style={{fontSize:9,color:'#8b5cf6',background:'#8b5cf622',padding:'1px 7px',borderRadius:8}}>{r.topic}</span>
                <span style={{fontSize:9,color:'#334155',marginLeft:'auto'}}>{r.date}</span>
              </div>
              <h3 style={{fontSize:12,fontWeight:600,color:'#e2e8f0',margin:'0 0 10px',lineHeight:1.4}}>{r.title}</h3>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <span style={{fontSize:9,color:'#334155'}}>{tierLabel(r.tier)}</span>
                <span style={{fontSize:10,color:'#1d4ed8',fontWeight:500}}>Open source →</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
