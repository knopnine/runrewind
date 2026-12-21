export function sampleData(){
  let state=39;
  const rand=()=>((state=state*16807%2147483647)/2147483647);
  const year=new Date().getFullYear();
  const records=Array.from({length:91},(_,i)=>{
    const city=i%11===0?'Yogyakarta':i%5===0?'Bandung':'Jakarta';
    const km=+(3+rand()*7+(i%9?0:11)).toFixed(2);
    const x=rand()*.025,y=rand()*.027;
    const points=[[x,y]];
    for(let k=0;k<16;k++){
      const [a,b]=points.at(-1);
      points.push([a+(k%2?rand()*.022-.01:0),b+(k%2?0:rand()*.026-.009)]);
    }
    return {id:String(i),utc:Date.UTC(year,0,2+4*i,i%3?23:10,Math.floor(rand()*90)),km,
      moving:Math.round(km*(320+rand()*116)),gain:Math.round(rand()*65),points,city,
      title:i%9?'Easy Run':'Sunday Long Run',format:'GPX',gear:['Tempo 2','Pace Pro','Daily Trainer'][i%3]};
  });
  return {records,skipped:0};
}
