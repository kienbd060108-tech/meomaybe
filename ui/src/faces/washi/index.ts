import '@fontsource/charm/vietnamese-700.css'
import '@fontsource/charm/latin-ext-700.css'
import '@fontsource/charm/latin-700.css'
import '@fontsource-variable/cormorant/index.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Lists from './Lists.svelte'
import Measure from './Measure.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky, compass: Sky,
  system: Measure, network: Measure, disks: Measure, battery: Measure, countdown: Measure, year: Measure, pomodoro: Measure,
  worldclock: Lists, peripherals: Lists, todo: Lists, habit: Lists, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
