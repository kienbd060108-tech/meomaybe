import '@fontsource/barlow-condensed/600.css'
import './type.css'
import Big from './Big.svelte'
import Board from './Board.svelte'
import Clock from './Clock.svelte'
import Day from './Day.svelte'
import Music from './Music.svelte'
import Words from './Words.svelte'

export default {
  clock: Clock, date: Day, month: Day, lunar: Day, year: Day, media: Music, vinyl: Music, lyrics: Music, visualizer: Music,
  worldclock: Board, forecast: Board, todo: Board, peripherals: Board, system: Board, network: Board, disks: Board,
  weather: Big, battery: Big, countdown: Big, pomodoro: Big, compass: Big, habit: Big, status: Words, text: Words, quote: Words, note: Words, image: Words,
}
