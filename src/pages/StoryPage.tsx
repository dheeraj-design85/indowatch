import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import { sb } from '../lib/supabase'
import { COLORS, CAT_LABELS, sc, sl, timeAgo } from '../lib/constants'

export default function StoryPage() {
  const { id } = useParams()
  const nav    = useNavigate()
  const [story,   setStory]   = useState<any>(null)
  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(true)
  const [aiLoading, setAiLoading] = useState(false)
  const [related, setRelated] = useState<any[]>([])

  useEffect(() => {
    async function load() {
      setLoading(true)
      const {data} = await sb.from('news_items').select('*').eq('id', id).single()
      setStory(data)

      if (data) {
        // Load related stories from same region/category
        const {data:rel} = await sb.from('news_items')
          .select('*')
          .eq('category', data.category)
          .neq('id', id)
          .order('published_at', {ascending:false})
          .limit(6)
        setRelated(rel||[])
        // Generate AI summary
        generateSummary(data)
      }
      setLoading(false)
    }
    load()
  }, [id])

  async function generateSummary(story:any) {
    setAiLoading(true)
    setSummary('')
    try {
      const prompt = `You are an expert geopolitical analyst for an India-focused intelligence platform.

Analyze this news story and provide a structured intelligence briefing:

HEADLINE: ${story.headline}
SOURCE: ${story.source_name}
CATEGORY: ${story.category}
REGION: ${story.region}
SUMMARY: ${story.summary || 'No summary available'}

Provide your analysis in this exact format:

**SITUATION OVERVIEW**
[2-3 sentences explaining what happened and the immediate context]

**KEY FACTS**
- [Fact 1]
- [Fact 2]  
- [Fact 3]

**INDIA IMPACT ANALYSIS**
[2-3 sentences on how this specifically affects India — economy, security, energy, trade]

**MARKET IMPLICATIONS**
[1-2 sentences on market/financial impact especially for India]

**WHAT TO WATCH**
[1-2 sentences on what developments to monitor next]

Keep the analysis factual, concise and relevant to India's strategic interests.`

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }]
        })
      })
      const data = await response.json()
      const text = data.content?.[0]?.text || 'Unable to generate summary.'
      setSummary(text)
    } catch(e) {
      setSummary('AI summary unavailable. Please read the original source below.')
    }
    setAiLoading(false)
  }

  if (loading) return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar />
      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:'#475569'}}>Loading story...</div>
    </div>
  )

  if (!story) return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar />
      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:12}}>
        <div style={{fontSize:14,color:'#475569'}}>Story not found</div>
        <button onClick={() => nav('/news')} style={{padding:'8px 16px',background:'#1d4ed8',border:'none',color:'#fff',borderRadius:8,cursor:'pointer'}}>Back to news</button>
      </div>
    </div>
  )

  const catColor = COLORS[story.category] || '#94a3b8'

  // Format AI summary with markdown-like rendering
  const formatSummary = (text:string) => {
    return text.split('\n').map((line, i) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <div key={i} style={{fontWeight:700,fontSize:13,color:'#fff',marginTop:i>0?16:0,marginBottom:4}}>{line.replace(/\*\*/g,'')}</div>
      }
      if (line.startsWith('•')) {
        return <div key={i} style={{display:'flex',gap:8,fontSize:12,color:'#94a3b8',lineHeight:1.6,paddingLeft:8}}>
          <span style={{color:catColor,flexShrink:0}}>•</span>
          <span>{line.slice(1).trim()}</span>
        </div>
      }
      if (line.trim()) {
        return <p key={i} style={{fontSize:12,color:'#94a3b8',lineHeight:1.7,margin:'4px 0'}}>{line}</p>
      }
      return null
    })
  }

  return (
    <div style={{display:'flex',flexDirection:'column',minHeight:'100vh',background:'#0a0f1e',color:'#e2e8f0'}}>
      <NavBar />

      <div style={{maxWidth:900,margin:'0 auto',padding:24,width:'100%'}}>

        {/* Back button */}
        <button onClick={() => nav(-1)}
          style={{display:'flex',alignItems:'center',gap:6,padding:'6px 12px',background:'transparent',border:'0.5px solid #1e2d4a',color:'#64748b',borderRadius:6,cursor:'pointer',fontSize:12,marginBottom:20}}>
          ← Back
        </button>

        {/* Story header */}
        <div style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:14,padding:24,marginBottom:16}}>
          <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap',alignItems:'center'}}>
            <span style={{fontSize:11,fontWeight:600,color:catColor,background:catColor+'22',padding:'2px 10px',borderRadius:10}}>
              {CAT_LABELS[story.category]||story.category}
            </span>
            <span style={{fontSize:11,color:'#475569',background:'#1e293b',padding:'2px 10px',borderRadius:10}}>{story.source_name}</span>
            {story.region && <span style={{fontSize:11,color:'#475569',background:'#1e293b',padding:'2px 10px',borderRadius:10}}>📍 {story.region}</span>}
            {(story.india_relevance||0)>50&&(
              <span style={{fontSize:11,color:'#f59e0b',background:'#f59e0b22',padding:'2px 10px',borderRadius:10,fontWeight:600}}>
                🇮🇳 India relevance: {story.india_relevance}/100
              </span>
            )}
            <span style={{fontSize:11,color:'#334155',marginLeft:'auto'}}>{story.published_at?timeAgo(story.published_at):''}</span>
          </div>

          <h1 style={{fontSize:20,fontWeight:700,color:'#fff',lineHeight:1.4,marginBottom:12}}>{story.headline}</h1>

          {story.summary && (
            <p style={{fontSize:13,color:'#94a3b8',lineHeight:1.7,marginBottom:16,borderLeft:'3px solid '+catColor,paddingLeft:12}}>
              {story.summary}
            </p>
          )}

          {/* Read original source button */}
          {story.url && (
            <a href={story.url} target="_blank" rel="noreferrer"
              style={{display:'inline-flex',alignItems:'center',gap:8,padding:'10px 20px',background:'#1d4ed8',color:'#fff',borderRadius:8,fontSize:13,fontWeight:600,textDecoration:'none',transition:'background 0.1s'}}
              onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='#1e40af'}
              onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='#1d4ed8'}>
              🔗 Read original story on {story.source_name} →
            </a>
          )}
        </div>

        {/* AI Summary */}
        <div style={{background:'#0f1629',border:'0.5px solid #1e3a5f',borderRadius:14,padding:24,marginBottom:16}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:16}}>
            <div style={{width:8,height:8,borderRadius:'50%',background:'#10b981',boxShadow:'0 0 6px #10b981'}}/>
            <span style={{fontSize:13,fontWeight:700,color:'#fff'}}>AI Intelligence Briefing</span>
            <span style={{fontSize:10,color:'#475569',background:'#1e293b',padding:'1px 8px',borderRadius:8}}>Powered by Claude</span>
            {aiLoading && (
              <span style={{fontSize:11,color:'#475569',marginLeft:'auto'}}>Generating analysis...</span>
            )}
          </div>

          {aiLoading ? (
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {[80,100,60,90,70].map((w,i) => (
                <div key={i} style={{height:12,background:'#1e2d4a',borderRadius:4,width:w+'%',opacity:0.5}}/>
              ))}
            </div>
          ) : summary ? (
            <div style={{lineHeight:1.7}}>{formatSummary(summary)}</div>
          ) : (
            <div style={{color:'#475569',fontSize:12}}>No AI summary available</div>
          )}
        </div>

        {/* Scores */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:16}}>
          {[{l:'India exposure',k:'india_relevance'},{l:'Source tier',k:'source_tier'}].map(({l,k})=>(
            <div key={l} style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:10,padding:'12px 16px',textAlign:'center'}}>
              <div style={{fontSize:22,fontWeight:700,color:sc(story[k]||0)}}>{story[k]||0}</div>
              <div style={{fontSize:11,color:'#475569',marginTop:3}}>{l}</div>
            </div>
          ))}
          <div style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:10,padding:'12px 16px',textAlign:'center'}}>
            <div style={{fontSize:13,fontWeight:700,color:catColor}}>{CAT_LABELS[story.category]||story.category}</div>
            <div style={{fontSize:11,color:'#475569',marginTop:3}}>Category</div>
          </div>
        </div>

        {/* Related stories */}
        {related.length > 0 && (
          <div style={{background:'#0f1629',border:'0.5px solid #1e2d4a',borderRadius:14,padding:20}}>
            <h3 style={{fontSize:13,fontWeight:600,color:'#fff',marginBottom:12}}>Related stories</h3>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {related.map((r:any) => (
                <div key={r.id} onClick={() => nav('/story/'+r.id)}
                  style={{display:'flex',gap:10,alignItems:'flex-start',padding:'8px 0',borderBottom:'0.5px solid #1e2d4a',cursor:'pointer'}}
                  onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.7'}
                  onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}>
                  <div style={{flex:1}}>
                    <p style={{fontSize:12,color:'#e2e8f0',margin:'0 0 3px',lineHeight:1.4}}>{r.headline}</p>
                    <p style={{fontSize:10,color:'#475569',margin:0}}>{r.source_name} · {r.published_at?timeAgo(r.published_at):''}</p>
                  </div>
                  <span style={{fontSize:10,color:'#1d4ed8',flexShrink:0}}>→</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}