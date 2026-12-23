import '@fontsource/dela-gothic-one/vietnamese-400.css'
import '@fontsource/dela-gothic-one/latin-400.css'
import '@fontsource/potta-one/vietnamese-400.css'
import '@fontsource/potta-one/latin-400.css'
import '@fontsource-variable/lexend/index.css'
import './type.css'
import Bars from './Bars.svelte'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Lists from './Lists.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Sun from './Sun.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Sun, countdown: Sun, pomodoro: Sun, compass: Sun, month: Day, lunar: Day, year: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky,
  system: Bars, network: Bars, disks: Bars, battery: Bars, worldclock: Lists, peripherals: Lists, todo: Lists, habit: Lists, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
