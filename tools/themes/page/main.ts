import { mount } from 'svelte'
import { connect } from '../../../ui/src/lib/state.svelte'
import Page from './Page.svelte'
void connect()
mount(Page, { target: document.body })
