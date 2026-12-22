// Wall time only enters here. Integer credit avoids a floating 1/60 s deadline.
export class Clock {
  last: number | null = null;
  credit = 0;
  dropped = 0;
  reset() {
    this.last = null;
    this.credit = 0;
  }
  frame(ms: number, update: () => void) {
    const now = Math.round(1000 * ms);
    const elapsed = Math.max(0, now - (this.last ?? now));
    this.last = now;
    this.dropped += Math.max(0, elapsed - 100000);
    this.credit += 60 * Math.min(elapsed, 100000);
    while (this.credit >= 1000000) {
      this.credit -= 1000000;
      update();
    }
    return this.credit / 1000000;
  }
}
