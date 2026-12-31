CREATE TABLE booking_holds (
  slot_start INTEGER PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  release_at INTEGER NOT NULL
);

CREATE INDEX booking_holds_release ON booking_holds (release_at);
