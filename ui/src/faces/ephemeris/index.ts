import '@fontsource-variable/cormorant/index.css'
import '@fontsource-variable/cormorant/wght-italic.css'
import '@fontsource-variable/jura/index.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Lists from './Lists.svelte'
import Measure from './Measure.svelte'
import Music from './Music.svelte'
import Orbit from './Orbit.svelte'
import Weather from './Weather.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Day, worldclock: Lists, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Weather, forecast: Weather,
  system: Measure, network: Measure, disks: Measure, battery: Measure, countdown: Orbit, year: Orbit, pomodoro: Orbit, compass: Orbit,
  peripherals: Lists, todo: Lists, habit: Lists, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
