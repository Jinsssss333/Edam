import type { Trial } from "./types";
import { deadline, order } from "./schedule";

export type State = {
  phase: "ready" | "practice" | "gap" | "visible" | "complete";
  token: number;
  trials: Trial[];
  cancelled: boolean;
};
export const initial: State = {phase:"ready", token:0, trials:[], cancelled:false};
type Action = {type:"practice"|"start"|"cancel"|"ready"} |
  {type:"show",token:number} |
  {type:"settle", token:number, elapsed:number, input:Trial["input"]};

export function reducer(state:State, action:Action):State {
  const token = state.token + 1;
  switch(action.type) {
    case "practice":
    case "start":
      return state.phase==="ready" ? {...initial, token, phase:action.type==="start"?"gap":"practice"} : state;
    case "ready": return {...initial, token};
    case "cancel":
      return state.phase==="complete" || state.phase==="ready" ? state : {...initial,token,cancelled:true};
    case "show":
      return state.phase==="gap" && state.token===action.token ? {...state,phase:"visible"} : state;
    case "settle": {
      if (state.phase!=="visible" || action.token!==state.token || action.elapsed<0) return state;
      const hit = action.elapsed<deadline;
      if (hit && action.input===null) return state;
      const i = state.trials.length;
      const trial:Trial = {index:i+1, band:order[i], condition:"quiet",
        input:hit?action.input:null, outcome:hit?"hit":"timeout",
        responseMs:hit?Math.floor(action.elapsed):null};
      return {...state,token,trials:[...state.trials,trial],phase:i===3?"complete":"gap"};
    }
  }
}
