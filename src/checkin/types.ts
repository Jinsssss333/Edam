export type Trial = {
  index: number
  band: 'farLeft' | 'nearLeft' | 'nearRight' | 'farRight'
  condition: 'quiet' | 'centred' | 'moving'
  input: 'touch' | 'mouse' | 'keyboard' | null
  outcome: 'hit' | 'timeout'
  responseMs: number | null
}
export type Run = {
  version: 1
  runId: string
  origin: 'live-demo' | 'test-fixture'
  protocol: 'quick4' | 'paired8'
  deadlineMs: number
  trials: Trial[]
}
