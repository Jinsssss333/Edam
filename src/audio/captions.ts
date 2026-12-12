import { story } from "../content/approved-copy.json";

export type Cue = { start: number; end: number; text: string };

// In seconds on the bundled mono recording, independent of the spatial sweep.
const phrases = story.excerpt.flatMap(line => line.split(/(?<=,)\s+/));
const windows = [
  [0, 3.57], [4.62, 9.03], [9.54, 12.53], [13.57, 14.37], [14.87, 16.42],
  [17.49, 18.39], [18.89, 22.04], [23.09, 24.37], [24.90, 27.57]
];
export const storyCues = windows.map(([start,end],i)=>({start,end,text:phrases[i]}));

export function captionAt(cues:Cue[], seconds:number) {
  return cues.find(c=>seconds>=c.start && seconds<c.end)?.text ?? "";
}

function seconds(value:string) {
  if (!/^(?:\d+:)?\d{2}:\d{2}[.,]\d{3}$/.test(value)) throw Error("Invalid caption time");
  return value.replace(",",".").split(":").reduce((total,part)=>total*60+Number(part),0);
}

export function parseCaptions(filename:string, contents:string, duration:number):Cue[] {
  const text=contents.replace(/\r\n?/g,"\n").trim();
  if (!text || duration<=0) throw Error("Empty captions or recording");
  if (/\.txt$/i.test(filename)) {
    // Plain transcripts have no timestamps. Pace short phrases by word count.
    const chunks:string[][]=[];
    for (const line of text.split(/\n+|(?<=[.!?])\s+/)) {
      const words=line.trim().split(/\s+/).filter(Boolean);
      while (words.length) chunks.push(words.splice(0,10));
    }
    const total=chunks.reduce((n,words)=>n+words.length,0);
    let offset=0;
    return chunks.map(words=>{
      const start=duration*offset/total;
      offset+=words.length;
      return {start,end:duration*offset/total,text:words.join(" ")};
    });
  }
  const cues:Cue[]=[];
  for(const block of text.split(/\n[ \t]*\n+/)){
    const lines=block.split("\n");
    if (/^(WEBVTT|NOTE|STYLE|REGION)\b/.test(lines[0])) continue;
    const index=lines.findIndex(line=>line.includes("-->"));
    if(index<0) throw Error("Missing caption time");
    const [from,to]=lines[index].trim().split(/\s+-->\s+/);
    const start=seconds(from),end=seconds(to.split(/\s/)[0]);
    const phrase=lines.slice(index+1).join(" ").replace(/<[^>]*>/g,"").trim();
    if(!phrase || start>=end) throw Error("Invalid caption");
    cues.push({start,end,text:phrase});
  }
  if(!cues.some(c=>c.start<duration)) throw Error("No matching cues");
  return cues;
}
