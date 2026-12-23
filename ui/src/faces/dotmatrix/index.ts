import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Lists from './Lists.svelte'
import Meter from './Meter.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, worldclock: Clock, date: Day, month: Day, lunar: Day, year: Day,
  media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky, compass: Sky,
  system: Meter, network: Meter, disks: Meter, battery: Meter, countdown: Meter, pomodoro: Meter,
  todo: Lists, habit: Lists, peripherals: Lists, status: Lists, text: Words, quote: Words, note: Words, image: Words,
}
