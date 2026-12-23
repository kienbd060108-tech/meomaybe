import '@fontsource-variable/grenze-gotisch/index.css'
import '@fontsource/cormorant-sc/600.css'
import '@fontsource-variable/cormorant/wght.css'
import '@fontsource-variable/cormorant/wght-italic.css'
import './type.css'
import Bars from './Bars.svelte'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Ledger from './Ledger.svelte'
import Music from './Music.svelte'
import Relic from './Relic.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky,
  system: Bars, network: Bars, disks: Bars, battery: Relic, countdown: Relic, year: Relic, pomodoro: Relic, compass: Relic,
  worldclock: Ledger, peripherals: Ledger, todo: Ledger, habit: Ledger, status: Ledger, text: Words, quote: Words, note: Words, image: Words,
}
