import '@fontsource-variable/shantell-sans/full.css'
import '@fontsource-variable/podkova/index.css'
import './type.css'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Deck from './Deck.svelte'
import Lists from './Lists.svelte'
import Music from './Music.svelte'
import Sky from './Sky.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Day, countdown: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music, weather: Sky, compass: Sky,
  system: Deck, network: Deck, disks: Deck, battery: Deck, year: Deck, pomodoro: Deck,
  worldclock: Lists, forecast: Lists, peripherals: Lists, todo: Lists, habit: Lists, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
