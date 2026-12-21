export const apps={photo:'Photos',letter:'Letters',map:'Memory map',timeline:'Timeline',note:'Notes',voice:'Voice memos',music:'Our songs',plans:'Date ideas',game:'Play together'}
const apricot='#f19d6e',mauve='#b7b4e8',mint='#9ed4a5',cream='#fff5d8',blue='#9dd7f8',yellow='#ffdb75',ink='#343f35'
function path(d,c,stroke=ink){return '<path stroke="'+stroke+'" stroke-width="1.35" stroke-linejoin="round" fill="'+c+'" d="'+d+'"/>'}
function rect(x,y,w,h,c,r=1){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" stroke="'+ink+'" stroke-width="1.4" fill="'+c+'"/>'}
const heart=path('M10 14v-3h4l2 2 2-2h4v5l-6 6-6-6Z',apricot)
const icons={
 photo:rect(3,6,26,21,yellow,2)+rect(6,3,20,24,cream)+rect(8,5,16,17,blue)+path('M8 19l5-6 4 5 3-4 4 4v4H8Z',mint)+rect(18,8,3,3,yellow),
 letter:rect(2,6,28,21,cream,2)+path('M2 8l14 12L30 8M2 26l10-10M30 26l-10-10','none')+heart,
 map:'<circle cx="16" cy="16" r="13.7" fill="'+blue+'" stroke="'+ink+'" stroke-width="1.5"/>'+path('M4 11l6-6 4-1 2 4-3 3 1 4-5-1 2 4-2 2-5-4ZM13 20l5-2 4 3-4 6-4-2ZM21 6l5 3 2 5-5 1-4-4Z',mint,'#4187a3')+'<g transform="translate(6 -5)">'+heart+'</g>',
 timeline:rect(3,6,26,22,'#fffefa',3)+rect(3,6,26,7,apricot,2)+rect(8,3,3,7,cream)+rect(21,3,3,7,cream)+'<g transform="translate(3 7) scale(.8)">'+heart+'</g>',
 note:rect(6,3,21,26,yellow,2)+rect(9,3,18,26,cream)+path('M4 8h6M4 14h6M4 20h6M4 25h6M13 10h10M13 15h10M13 20h7','none'),
 voice:rect(10,2,12,19,mauve,6)+path('M7 14v3a9 9 0 0 0 18 0v-3M16 26v4M10 30h12M10 9h5M10 13h5M17 6h2','none'),
 music:path('M11 4l17-2v21l-4 4h-5l-2-3v-4l4-3h3V9l-10 2v15l-4 3H5l-2-3v-4l4-3h4Z',apricot)+path('M13 7l12-2M6 23h4M20 21h3','none','#fff'),
 plans:path('M16 2l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z',yellow)+path('M12 14v3M20 14v3M14 18l2 2 2-2','none'),
 game:path('M8 8h16l4 4 3 13-3 3h-3l-6-6h-6l-6 6H4l-3-3 3-13Z',mint)+path('M7 15h2v-2h2v2h2v2h-2v2H9v-2H7Z',ink)+rect(20,16,3,3,apricot)+rect(24,12,3,3,yellow)
}
export function icon(k){return '<svg aria-hidden="true" viewBox="0 0 32 32">'+icons[k]+'</svg>'}
