/**
 * The autosave engine for drafts. It has no React in it, so it can be tested with fake timers.
 *
 * - Waits for a pause in typing, then saves the newest copy. Never two saves at once.
 * - Changes made during a save are sent right after, not lost.
 * - A dropped connection or server error is retried after 3, 10, then every 30 seconds.
 * - A save that is refused as a conflict (another tab changed the draft) pauses autosave until the
 *   person chooses what to do. A draft deleted elsewhere is created again, so typing is never lost.
 * - A refused save (too large, too many drafts) is not repeated until the form changes.
 */

export interface SaveRequest<P> {
  id: string | null;
  version: number | null;
  payload: P;
}

export type SaveOutcome =
  | { kind: "saved"; id: string; version: number; savedAt: string }
  | { kind: "conflict" }
  | { kind: "gone" }
  | { kind: "rejected"; message: string }
  | { kind: "retry" };

export type DraftStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; savedAt: string }
  | { kind: "retrying"; attempt: number }
  | { kind: "conflict" }
  | { kind: "rejected"; message: string };

export interface DraftSaverOptions<P> {
  save: (request: SaveRequest<P>) => Promise<SaveOutcome>;
  onStatus: (status: DraftStatus) => void;
  /** Called the first time a draft gets an id, so the address can point at it. */
  onCreated?: (id: string) => void;
  debounceMs?: number;
  retryDelaysMs?: readonly number[];
  initial?: { id: string; version: number; payload?: P } | null;
}

export class DraftSaver<P> {
  private readonly opts: Required<Omit<DraftSaverOptions<P>, "initial" | "onCreated">> &
    Pick<DraftSaverOptions<P>, "onCreated">;
  private id: string | null;
  private version: number | null;
  private lastSavedJson: string | null;
  private blockedJson: string | null = null;
  private pending: { payload: P; json: string } | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  private attempt = 0;
  private paused = false;
  private stopped = false;
  private lastSavedAt: string | null = null;

  constructor(options: DraftSaverOptions<P>) {
    this.opts = {
      save: options.save,
      onStatus: options.onStatus,
      debounceMs: options.debounceMs ?? 1500,
      retryDelaysMs: options.retryDelaysMs ?? [3000, 10_000, 30_000],
      ...(options.onCreated ? { onCreated: options.onCreated } : {}),
    };
    this.id = options.initial?.id ?? null;
    this.version = options.initial?.version ?? null;
    this.lastSavedJson =
      options.initial?.payload !== undefined ? JSON.stringify(options.initial.payload) : null;
  }

  get draftId(): string | null {
    return this.id;
  }

  /** True while there are changes that are not on the server yet. Used for the "leave page?" warning. */
  hasUnsaved(): boolean {
    if (this.stopped) return false;
    if (this.inFlight !== null) return true;
    return this.pending !== null && this.pending.json !== this.lastSavedJson;
  }

  /** The form changed. `null` means there is nothing worth keeping, so no draft is made. */
  update(payload: P | null): void {
    if (this.stopped) return;
    if (payload === null) {
      this.pending = null;
      this.clearTimer();
      return;
    }
    const json = JSON.stringify(payload);
    this.pending = { payload, json };
    if (this.paused) return;
    if (json === this.lastSavedJson) {
      // Typed something, then put it back: what is saved is already right.
      this.clearTimer();
      if (this.attempt > 0 && this.lastSavedAt !== null) {
        this.attempt = 0;
        this.opts.onStatus({ kind: "saved", savedAt: this.lastSavedAt });
      }
      return;
    }
    // A refused copy is not sent again until something in it changes.
    if (json !== this.blockedJson) this.blockedJson = null;
    if (this.attempt > 0) return; // a retry is already scheduled and will send the newest copy
    this.schedule(this.opts.debounceMs);
  }

  /** Saves now and waits until nothing more is waiting. */
  async flush(): Promise<void> {
    if (this.stopped) return;
    this.clearTimer();
    await this.run();
    if (this.inFlight) await this.inFlight;
  }

  /** The person chose to keep the copy on screen as a new draft instead of the one that changed. */
  keepMineAsNew(payload: P): Promise<void> {
    this.pending = { payload, json: JSON.stringify(payload) };
    this.id = null;
    this.version = null;
    this.lastSavedJson = null;
    this.blockedJson = null;
    this.paused = false;
    this.attempt = 0;
    return this.flush();
  }

  /** The person loaded the newer copy. Autosave carries on from it. */
  adopt(id: string, version: number, payload: P): void {
    this.id = id;
    this.version = version;
    this.lastSavedJson = JSON.stringify(payload);
    this.pending = null;
    this.blockedJson = null;
    this.paused = false;
    this.attempt = 0;
    this.clearTimer();
    this.opts.onStatus({ kind: "idle" });
  }

  /** Waits for any save in flight, then stops for good. Returns the draft id so it can be deleted. */
  async stop(): Promise<string | null> {
    this.stopped = true;
    this.clearTimer();
    this.pending = null;
    if (this.inFlight) await this.inFlight;
    return this.id;
  }

  /** The form was left. Cancels waiting timers without saving (flush first to keep the last changes). A later update starts it again. */
  release(): void {
    this.clearTimer();
  }

  /** Forget the draft and start again with a blank form. */
  reset(): void {
    this.id = null;
    this.version = null;
    this.lastSavedJson = null;
    this.blockedJson = null;
    this.pending = null;
    this.attempt = 0;
    this.paused = false;
    this.stopped = false;
    this.clearTimer();
    this.opts.onStatus({ kind: "idle" });
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(ms: number): void {
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.run();
    }, ms);
  }

  private run(): Promise<void> {
    if (this.stopped || this.paused) return this.inFlight ?? Promise.resolve();
    if (this.inFlight !== null) return this.inFlight;
    const next = this.pending;
    if (next === null || next.json === this.lastSavedJson || next.json === this.blockedJson) {
      return Promise.resolve();
    }
    this.inFlight = this.send(next).finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  private async send(next: { payload: P; json: string }): Promise<void> {
    this.opts.onStatus({ kind: "saving" });
    let outcome: SaveOutcome;
    try {
      outcome = await this.opts.save({ id: this.id, version: this.version, payload: next.payload });
    } catch {
      outcome = { kind: "retry" };
    }
    switch (outcome.kind) {
      case "saved": {
        const created = this.id === null;
        this.id = outcome.id;
        this.version = outcome.version;
        this.lastSavedJson = next.json;
        this.lastSavedAt = outcome.savedAt;
        this.attempt = 0;
        this.blockedJson = null;
        this.opts.onStatus({ kind: "saved", savedAt: outcome.savedAt });
        if (created) this.opts.onCreated?.(outcome.id);
        this.afterSettle();
        return;
      }
      case "conflict":
        this.paused = true;
        this.clearTimer();
        this.opts.onStatus({ kind: "conflict" });
        return;
      case "gone":
        // Deleted somewhere else. The person's typing is the truth, so save it as a fresh draft.
        this.id = null;
        this.version = null;
        this.lastSavedJson = null;
        if (!this.stopped) this.schedule(0);
        return;
      case "rejected":
        this.blockedJson = next.json;
        this.attempt = 0;
        this.opts.onStatus({ kind: "rejected", message: outcome.message });
        return;
      case "retry": {
        this.attempt += 1;
        const delays = this.opts.retryDelaysMs;
        const delay = delays[Math.min(this.attempt - 1, delays.length - 1)] ?? 30_000;
        this.opts.onStatus({ kind: "retrying", attempt: this.attempt });
        if (!this.stopped) this.schedule(delay);
        return;
      }
    }
  }

  /** Changes made while a save was running are sent straight after it. */
  private afterSettle(): void {
    const next = this.pending;
    if (next !== null && next.json !== this.lastSavedJson && !this.stopped && !this.paused) {
      this.schedule(this.opts.debounceMs);
    }
  }
}
