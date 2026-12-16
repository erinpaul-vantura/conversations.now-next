'use client';

import { Component } from 'react';
import { Controller } from './controller';
import { Shell } from './shell/Shell';

export default class App extends Component {
  private owner?: Controller;
  private generation = 0;
  private started = false;

  componentDidMount() {
    // Strict Mode replays mount/unmount synchronously. Start only the surviving mount.
    const generation = ++this.generation;
    queueMicrotask(() => {
      if (generation !== this.generation) return;
      this.owner = new Controller(callback => this.forceUpdate(callback));
      this.forceUpdate();
    });
  }

  componentDidUpdate() {
    if (!this.owner) return;
    if (this.started) this.owner.update();
    else {
      this.started = true;
      this.owner.mount();
    }
  }

  componentWillUnmount() {
    ++this.generation;
    this.owner?.dispose();
    this.owner = undefined;
    this.started = false;
  }

  render() {
    return (
      <div>
        {this.owner && (
          <div style={{ height: '100%' }}>
            <div style={{ height: '100%' }}>
              <Shell {...this.owner.view()} />
            </div>
          </div>
        )}
      </div>
    );
  }
}
