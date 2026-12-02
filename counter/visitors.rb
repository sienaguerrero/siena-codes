# frozen_string_literal: true

require "digest"
require "securerandom"

module Counter
  class Visitors
    WINDOW = 5 * 60
    MAX_PER_DAY = 50_000

    def initialize(clock:, window: WINDOW, max_per_day: MAX_PER_DAY)
      @clock = clock
      @window = window
      @max_per_day = max_per_day
      @mutex = Mutex.new
    end

    def see(ip)
      @mutex.synchronize do
        now = @clock.call.utc
        seen = today(now)
        key = digest(ip)
        fresh = !seen.key?(key) && seen.size < @max_per_day
        seen[key] = now.to_i if fresh || seen.key?(key)
        viewing = seen.count { |_, at| at > now.to_i - @window }
        { fresh: fresh, viewing: [viewing, 1].max }
      end
    end

    private

    def today(now)
      day = now.strftime("%F")
      if day != @day
        @day = day
        @salt = SecureRandom.bytes(32)
        @seen = {}
      end
      @seen
    end

    def digest(ip) = Digest::SHA256.digest(@salt + ip.to_s)
  end
end
