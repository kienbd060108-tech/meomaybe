import '@fontsource-variable/big-shoulders/standard.css'
import '@fontsource-variable/big-shoulders-stencil/wght.css'
import '@fontsource/barlow-condensed/600.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Lists from './Lists.svelte'
import Meter from './Meter.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, worldclock: Clock, date: Day, month: Day, lunar: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky, compass: Sky,
  system: Meter, network: Meter, disks: Meter, battery: Meter, countdown: Meter, year: Meter, pomodoro: Meter,
  peripherals: Lists, todo: Lists, habit: Lists, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
