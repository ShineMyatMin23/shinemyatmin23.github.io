export const apps={photo:'Photos',letter:'Letters',map:'Memory map',timeline:'Timeline',note:'Notes',voice:'Voice memos',music:'Our songs',plans:'Date ideas',game:'Play together',calendar:'Memory calendar'}
// One transparent sheet keeps the illustrations aligned in the grid and the windows.
const keys=Object.keys(apps)
export function icon(k){
 if(k==='calendar')return '<i class="illustration date-icon" aria-hidden="true"><b></b><em>♥</em></i>'
 const index=keys.indexOf(k)
 if(index<0)return ''
 const x=[1,50,99][index%3],y=[1.7,50.8,99][Math.floor(index/3)]
 return '<i aria-hidden="true" class="illustration" style="background-position:'+x+'% '+y+'%"></i>'
}
