import { story } from "../content/approved-copy.json";

export type Cue = { start: number; end: number; text: string };

// Speech boundaries measured on the bundled Kokoro af_heart mono recording.
// The second sentence has a short breath after "water" as well as the comma.
const phrases = story.excerpt.flatMap(line => line.split(/(?<=,|water)\s+/));
const windows = [
  [0, 2.86], [3.48, 5.95], [6.22, 8.20], [8.66, 11.31],
  [11.94, 12.63], [12.81, 13.96], [14.59, 15.42], [15.74, 18.34],
  [18.97, 20.06], [20.34, 22.60]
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
