# frozen_string_literal: true

require "roda"
require_relative "tally"
require_relative "visitors"

module Counter
  class Server
    SITE_URL = "https://siena.codes"
    LOOPBACK = %w[127.0.0.1 ::1].freeze
    ABOUT = "The siena.codes hit counter. It counts visitors and keeps no addresses.\n"

    class App < Roda
      plugin :default_headers, "cache-control" => "no-store"
      plugin :head
      plugin :halt
      plugin :all_verbs
      plugin :json

      route do |r|
        deps = opts[:deps]

        r.root do
          r.get { text(200, ABOUT) }
          not_allowed("GET, HEAD")
        end

        r.is("hits") do
          cors
          r.post { hit(deps) }
          not_allowed("POST, OPTIONS")
        end
      end

      private

      def hit(deps)
        refuse(403, "Hits come from the portal.") unless env["HTTP_ORIGIN"] == deps[:site_url]
        seen = deps[:visitors].see(client_ip)
        counts = deps[:tally].count(fresh: seen[:fresh])
        { "today" => counts[:today], "total" => counts[:total], "viewing" => seen[:viewing] }
      end

      def client_ip
        remote = env["REMOTE_ADDR"].to_s
        forwarded = env["HTTP_X_FORWARDED_FOR"].to_s.split(",").last.to_s.strip
        LOOPBACK.include?(remote) && !forwarded.empty? ? forwarded : remote
      end

      def cors
        response["access-control-allow-origin"] = opts[:deps][:site_url]
        response["vary"] = "origin"
        return unless request.options?

        response["access-control-allow-methods"] = "POST"
        response["access-control-max-age"] = "600"
        response.status = 204
        request.halt
      end

      def refuse(status, message)
        request.halt(status, { "error" => message })
      end

      def not_allowed(methods)
        response["allow"] = methods
        text(405, "Method not allowed")
      end

      def text(status, message)
        response.status = status
        response["content-type"] = "text/plain; charset=utf-8"
        message
      end
    end

    def self.db_path(env = ENV)
      return env["COUNTER_DB"] unless env["COUNTER_DB"].to_s.empty?
      return File.join(env["STATE_DIRECTORY"].split(":").first, "counter.sqlite3") unless env["STATE_DIRECTORY"].to_s.empty?
      raise "Set COUNTER_DB or StateDirectory=, or the total resets on restart" if env["RACK_ENV"] == "production"

      ":memory:"
    end

    def initialize(site_url: ENV.fetch("SITE_URL", SITE_URL), clock: -> { Time.now.utc },
                   tally: Tally.new(path: Server.db_path, clock: clock),
                   visitors: Visitors.new(clock: clock))
      deps = { site_url: site_url.chomp("/"), tally: tally, visitors: visitors }.freeze
      @app = Class.new(App) { opts[:deps] = deps }.freeze.app
    end

    def call(env)
      @app.call(env)
    end
  end
end
