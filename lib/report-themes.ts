export const themes={
 ocean:{name:'Đại dương',ink:'0D2B52',main:'225ED4',accent:'008877',pop:'57E5C5',warm:'FFBF68',alert:'BF374C',pale:'ECF3FF'},
 orchid:{name:'Diên vĩ',ink:'322152',main:'6747BE',accent:'007F82',pop:'BEA8FF',warm:'FFAD88',alert:'BE375C',pale:'F3EFFF'},
 forest:{name:'Ngọc bích',ink:'063C42',main:'00776D',accent:'2368BA',pop:'66E5CB',warm:'F8CE72',alert:'C13A47',pale:'E7F7F3'},
 sunset:{name:'Hoàng hôn',ink:'502238',main:'B23C57',accent:'096D81',pop:'FF9C81',warm:'FFDA7C',alert:'B12639',pale:'FCEEF0'}
} as const
export type ThemeKey=keyof typeof themes
export type Palette=Record<keyof typeof themes.ocean,string>
export const themeKeys=Object.keys(themes) as ThemeKey[]
export function getTheme(id:unknown):Palette{
 return typeof id==='string'&&Object.hasOwn(themes,id)?themes[id as ThemeKey]:themes.ocean
}
export function shortDate(s:string){
 return s.replace(/(\d{4})-(\d\d)-(\d\d)/g,(_,y,m,d)=>d+'/'+m+'/'+y)
}
