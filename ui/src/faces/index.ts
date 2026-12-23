import type { Family } from './kit/types'
import cassette from './cassette/family'
import cockpit from './cockpit/family'
import dive from './dive/family'
import dotmatrix from './dotmatrix/family'
import editorial from './editorial/family'
import ephemeris from './ephemeris/family'
import flap from './flap/family'
import gilded from './gilded/family'
import hanami from './hanami/family'
import popcut from './popcut/family'
import touge from './touge/family'
import washi from './washi/family'
import { canh } from '../canh/family'

/** Every family, in the order the HUD shows them. */
export const faces: Record<string, Family> = { editorial, dotmatrix, gilded, cockpit, touge, hanami, flap, cassette, ephemeris, dive, popcut, washi, ...canh }
