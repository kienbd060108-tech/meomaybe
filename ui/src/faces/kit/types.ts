import type { Component } from 'svelte'
import type { Widget } from '../../lib/gen/Widget'

/** What every face component receives. */
export interface FaceProps {
  w: Widget
  /** Edit mode: text may be typed into, boxes ticked. */
  edit: boolean
  /** Merge into `w.props` and persist. */
  set: (props: Record<string, any>) => void
}
export type Face = Component<FaceProps>
export interface KindSpec { component: () => Promise<Face>; cuts: number; names: string[] }
export interface Family { name: string; note: string; fonts: string[]; kinds: Record<string, KindSpec> }
