import { Link, useLocation } from 'react-router-dom'

export default function NavBar({ eventCount=0, newsCount=0 }: { eventCount?:number, newsCount?:number }) {
  const loc = useLocation()
  const links = [
    { path: '/',          label: '⊞ Dashboard' },
    { path: '/map',       label: '🗺 Map'       },
    { path: '/news',      label: '📰 News'      },
    { path: '/markets',   label: '📊 Markets'   },
    { path: '/research',  label: '🔬 Research'  },
  ]
  return (
    <nav style={{display:'flex',alignItems:'center',gap:0,padding:'0 16px',background:'#080d1a',borderBottom:'1px solid #1e2d4a',height:44,flexShrink:0,overflowX:'auto'}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginRight:24,flexShrink:0}}>
        <div style={{width:7,height:7,borderRadius:'50%',background:'#10b981',boxShadow:'0 0 6px #10b981'}}/>
        <span style={{fontWeight:800,fontSize:15,color:'#fff',letterSpacing:'0.04em'}}>◈ IndoWatch</span>
        <span style={{fontSize:9,color:'#10b981',background:'#10b98122',padding:'1px 6px',borderRadius:8,fontWeight:600}}>LIVE</span>
      </div>
      {links.map(l => (
        <Link key={l.path} to={l.path}
          style={{padding:'0 14px',height:44,display:'flex',alignItems:'center',fontSize:12,color:loc.pathname===l.path?'#fff':'#64748b',fontWeight:loc.pathname===l.path?600:400,borderBottom:loc.pathname===l.path?'2px solid #1d4ed8':'2px solid transparent',whiteSpace:'nowrap',transition:'color 0.1s'}}>
          {l.label}
        </Link>
      ))}
      <div style={{marginLeft:'auto',display:'flex',gap:12,alignItems:'center',flexShrink:0}}>
        <span style={{fontSize:11,color:'#334155'}}>{eventCount} events</span>
        <span style={{fontSize:11,color:'#334155'}}>{newsCount} articles</span>
      </div>
    </nav>
  )
}