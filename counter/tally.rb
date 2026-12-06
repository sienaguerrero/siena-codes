# frozen_string_literal: true

require "sqlite3"

module Counter
  class Tally
    BUSY_MS = 5000
    SCHEMA = <<~SQL
      CREATE TABLE IF NOT EXISTS days (
        day TEXT PRIMARY KEY,
        visitors INTEGER NOT NULL
      )
    SQL
    ADD = <<~SQL
      INSERT INTO days (day, visitors) VALUES (?, 1)
      ON CONFLICT(day) DO UPDATE SET visitors = visitors + 1
    SQL

    def initialize(path:, clock:, busy_ms: BUSY_MS)
      @db = SQLite3::Database.new(path)
      @db.busy_handler_timeout = busy_ms
      @db.execute(SCHEMA)
      @clock = clock
      @mutex = Mutex.new
    end

    def count(fresh:)
      @mutex.synchronize do
        day = @clock.call.utc.strftime("%F")
        @db.execute(ADD, [day]) if fresh
        {
          today: @db.get_first_value("SELECT visitors FROM days WHERE day = ?", [day]) || 0,
          total: @db.get_first_value("SELECT COALESCE(SUM(visitors), 0) FROM days")
        }
      end
    end
  end
end
