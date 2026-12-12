import { Headphones, Play } from "lucide-react";

export function Listen() {
  return (
    <div className="player">
      <h1 tabIndex={-1}>Follow the sound</h1>
      <p className="instruction"><Headphones /> Put on your headphones</p>
      <div className="controls">
        <button className="play" disabled><Play fill="currentColor" />Play</button>
      </div>
    </div>
  );
}
