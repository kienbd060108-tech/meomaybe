import '@fontsource-variable/saira/standard.css'
import '@fontsource/chakra-petch/500.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Dial from './Dial.svelte'
import Lists from './Lists.svelte'
import Measure from './Measure.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Dial, pomodoro: Dial, compass: Dial, worldclock: Measure, countdown: Measure, year: Measure, battery: Measure, disks: Measure,
  system: Measure, network: Measure, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, forecast: Sky,
  peripherals: Lists, todo: Lists, habit: Lists, status: Lists, text: Words, quote: Words, note: Words, image: Words,
}
