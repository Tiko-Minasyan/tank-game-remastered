import { Mission, duration } from "./mission.ts";
import { play } from "./demo.ts";
import type { Input } from "../model.ts";
import { sounds } from "./sound.ts";
import type { AudioHit } from "./sound.ts";
import { View } from "./view.ts";
import type { C } from "../art.ts";
import type { Assets } from "./machines.ts";

export class Scene {
  m = new Mission();
  t = 0;
  view: View;
  watch = false;
  constructor(a: Assets) {
    this.view = new View(a);
  }
  reset(watch: boolean) {
    this.m = new Mission();
    this.t = 0;
    this.watch = watch;
    this.view.fx.reset();
  }
  get done() {
    return this.t >= this.m.w.tick + 205 || this.t >= duration + 205;
  }
  step(input: Input): AudioHit[] {
    if (this.done) return [];
    this.t++;
    if (!this.m.finished) this.m.advance(this.watch ? play(this.m) : input);
    this.view.fx.update(this.m, this.t);
    return sounds(this.m, this.t);
  }
  draw(c: C, alpha = 1, sound = true) {
    this.view.draw(
      c,
      this.m,
      this.t,
      this.m.finished ? 1 : alpha,
      this.watch,
      sound,
    );
  }
}
