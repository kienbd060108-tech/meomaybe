import '@fontsource-variable/lexend/index.css'
import '@fontsource-variable/onest/index.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Gauges from './Gauges.svelte'
import Lists from './Lists.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, worldclock: Clock, date: Day, month: Day, lunar: Day, countdown: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky, compass: Sky,
  system: Gauges, network: Gauges, disks: Gauges, battery: Gauges, year: Gauges, pomodoro: Gauges,
  peripherals: Lists, todo: Lists, habit: Lists, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
