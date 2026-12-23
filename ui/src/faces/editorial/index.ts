import '@fontsource-variable/imbue/standard.css'
import '@fontsource-variable/hanken-grotesk/index.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Figure from './Figure.svelte'
import Lists from './Lists.svelte'
import Music from './Music.svelte'
import Prose from './Prose.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Day,
  media: Music, vinyl: Music, lyrics: Music, visualizer: Music,
  weather: Sky, forecast: Sky,
  system: Prose, network: Prose, disks: Prose, battery: Prose, peripherals: Prose, status: Prose,
  countdown: Figure, year: Figure, pomodoro: Figure, compass: Figure,
  worldclock: Lists, todo: Lists, habit: Lists,
  text: Words, quote: Words, note: Words, image: Words,
}
