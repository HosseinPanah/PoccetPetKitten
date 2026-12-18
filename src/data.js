export const DAY=86400000, HOUR=3600000;
export const COATS=['tortoiseshell','calico','british','sphynx'];
export const COAT_NAMES={tortoiseshell:'Street · Tortoiseshell',calico:'Street · Calico',british:'British Shorthair',sphynx:'Sphynx'};
export const FOOD=[
 {id:'dry',name:'Dry food',hunger:25,happy:3,energy:1,portion:1,cooldown:15,quantity:12},
 {id:'wet',name:'Wet food',hunger:34,happy:5,energy:2,portion:1,cooldown:25,quantity:8},
 {id:'tuna',name:'Tuna',hunger:29,happy:7,energy:1,portion:1,cooldown:20,quantity:6},
 {id:'treat',name:'Special treat',hunger:12,happy:8,energy:3,portion:1,cooldown:30,quantity:8}
];
export const TOYS=['Yarn ball','Toy mouse','Feather wand','Bell ball','Scratching post'];
export const POSES=['idle','blink','walk','run','sit','sleep','wake','eat','drink','groom','play','meow','purr','seek','happy','sad','sick','rest','toy','age'];
export const BALANCE={hunger:1.75,thirst:2.25,happiness:.65,hygiene:.8,energy:.55,critical:24,healthLoss:2.6,healthRecovery:.4,litterDirt:1.1,step:15*60000};
export const clamp=n=>Math.max(0,Math.min(100,n));
export function stage(days){return days<=30?'Newborn':days<=180?'Kitten':days<=365?'Juvenile':days<3650?'Adult':'Senior'}
export function ageLabel(days){return days<365?'Day '+days:'Year '+Math.floor(days/365)+' · Day '+(days%365)}


