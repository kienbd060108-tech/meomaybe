// ?look=<showpiece> one composition, ?face=<family>&t=1.5&v=1 a sheet of every kind and cut (used by the clip test).
import { mount } from 'svelte'
import { connect } from '../../lib/state.svelte'
import Dev from './Dev.svelte'
void connect()
mount(Dev, { target: document.body })
