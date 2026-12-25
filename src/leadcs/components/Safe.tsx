import { Component, type ReactNode } from 'react';

/** If one section breaks on somebody's device, only that section is missing; the rest of the site carries on. */
export default class Safe extends Component<{ children: ReactNode; fallback?: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? (this.props.fallback ?? null) : this.props.children;
  }
}
