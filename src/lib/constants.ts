export const COLORS: {[k:string]:string} = {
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

export const CAT_LABELS: {[k:string]:string} = {
  conflict:    'Conflict',
  energy:      'Energy',
  cyber:       'Cyber',
  disaster:    'Disaster',
  sanctions:   'Sanctions',
  shipping:    'Shipping',
  markets:     'Markets',
  geopolitics: 'Geopolitics',
  protest:     'Protest'
}

export const ALL_CATS = Object.keys(COLORS)
export const REGIONS  = ['All','West Asia','South Asia','East Asia','Europe','Africa','Americas','Indian Ocean']

export function sc(v:number){ return v>=70?'#ef4444':v>=50?'#f59e0b':'#10b981' }
export function sl(v:number){ return v>=70?'High':v>=50?'Moderate':'Low' }
export function cavg(arr:any[], key:string){
  return arr.length ? Math.round(arr.reduce((s,e)=>s+(e[key]||0),0)/arr.length) : 0
}
export function timeAgo(ts:string){
  const diff = Date.now() - new Date(ts).getTime()
  const m = Math.floor(diff/60000)
  if (m < 1) return 'just now'
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m/60)
  if (h < 24) return h + 'h ago'
  return Math.floor(h/24) + 'd ago'
}