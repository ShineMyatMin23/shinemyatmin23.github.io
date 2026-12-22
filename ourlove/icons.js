export const apps={photo:'Photos',letter:'Letters',map:'Memory map',timeline:'Timeline',note:'Notes',voice:'Voice memos',music:'Our songs',plans:'Date ideas',game:'Play together',calendar:'Memory calendar',search:'Search memories',cinema:'Memory cinema',chat:'Messages'}
// One transparent sheet keeps the illustrations aligned in the grid and the windows.
const keys=Object.keys(apps)
export function icon(k){
 if(k==='chat')return '<i class="illustration chat-icon" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M15 32C-2 27-1 5 20 4s25 24 5 28l-14 6Z" fill="#fdf4db" stroke="#916b40"/><path d="M20 26C1 13 16 7 20 15c4-8 19-2 0 11Z" fill="#c9614c" stroke="#a34935"/></svg></i>'
 if(k==='cinema')return '<i class="illustration reel-icon" aria-hidden="true"><svg viewBox="0 0 40 40"><path fill="#637852" stroke="#384b31" d="M17 36h20v-5H23"/><circle cx="18" cy="18" r="16" fill="#eac78d" stroke="#87663f"/><circle cx="18" cy="18" r="13.5" stroke="#fff4ce"/><path fill="#555e46" stroke="none" d="M14 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 27a4 4 0 1 0 8 0 4 4 0 1 0-8 0M5 18a4 4 0 1 0 8 0 4 4 0 1 0-8 0M23 18a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/><path d="M18 22c-9-6-3-10 0-7 3-3 9 1 0 7Z" fill="#a1492e" stroke="#fff6d9" stroke-width="1"/></svg></i>'
 if(k==='search')return '<i class="illustration find-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="m20 20 8 8"/><circle cx="13" cy="13" r="10"/><path d="M13 18c-9-6-3-11 0-7 3-4 9 1 0 7Z"/></svg></i>'
 if(k==='calendar')return '<i class="illustration date-icon" aria-hidden="true"><b></b><em>♥</em></i>'
 const index=keys.indexOf(k)
 if(index<0)return ''
 const x=[1,50,99][index%3],y=[1.7,50.8,99][Math.floor(index/3)]
 return '<i aria-hidden="true" class="illustration" style="background-position:'+x+'% '+y+'%"></i>'
}
