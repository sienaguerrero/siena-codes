#!/usr/bin/env ruby
# frozen_string_literal: true

require "json"
require "rack/lint"
require "rack/mock_request"
require "tmpdir"
require_relative "../counter/app"

SITE = "https://site.test"

failures = []
check = ->(ok, message) { failures << message unless ok }

now = Time.utc(2026, 12, 1, 12)
clock = -> { now }
server = lambda do |path: ":memory:", window: 300, max_per_day: 50_000|
  Counter::Server.new(site_url: SITE, clock: clock,
                      tally: Counter::Tally.new(path: path, clock: clock),
                      visitors: Counter::Visitors.new(clock: clock, window: window, max_per_day: max_per_day))
end
call = lambda do |app, method, path, headers = {}|
  opts = { method: method, "REMOTE_ADDR" => "203.0.113.9" }
  status, response_headers, response_body = Rack::Lint.new(app).call(Rack::MockRequest.env_for(path, opts.merge(headers)))
  text = +""
  response_body.each { |part| text << part }
  response_body.close if response_body.respond_to?(:close)
  [status, response_headers, text]
end
hit = lambda do |app, ip = "203.0.113.9", headers = {}|
  status, response_headers, text = call.call(app, "POST", "/hits", { "HTTP_ORIGIN" => SITE, "REMOTE_ADDR" => ip }.merge(headers))
  [status, response_headers, status == 200 ? JSON.parse(text) : text]
end

app = server.call
status, headers, counts = hit.call(app)
check.call(status == 200, "a hit from the portal answered #{status}, expected 200")
check.call(counts == { "today" => 1, "total" => 1, "viewing" => 1 }, "the first hit counted as #{counts.inspect}")
check.call(headers["access-control-allow-origin"] == SITE, "POST /hits allows origin #{headers['access-control-allow-origin'].inspect}")
check.call(headers["cache-control"] == "no-store", "POST /hits can be cached")

_, _, counts = hit.call(app)
check.call(counts == { "today" => 1, "total" => 1, "viewing" => 1 }, "a second hit from the same address counted as #{counts.inspect}")

_, _, counts = hit.call(app, "198.51.100.7")
check.call(counts == { "today" => 2, "total" => 2, "viewing" => 2 }, "a hit from a second address counted as #{counts.inspect}")

now += 301
_, _, counts = hit.call(app)
check.call(counts == { "today" => 2, "total" => 2, "viewing" => 1 }, "after the viewing window passed, a returning visitor counted as #{counts.inspect}")

now = Time.utc(2026, 12, 2, 0, 0, 1)
_, _, counts = hit.call(app)
check.call(counts == { "today" => 1, "total" => 3, "viewing" => 1 }, "the first hit of the next day counted as #{counts.inspect}")
now = Time.utc(2026, 12, 1, 12)

app = server.call
status, _, body = call.call(app, "POST", "/hits", { "HTTP_ORIGIN" => "https://example.com" })
check.call(status == 403, "a hit from another origin answered #{status}, expected 403")
status, = call.call(app, "POST", "/hits")
check.call(status == 403, "a hit with no origin answered #{status}, expected 403")
_, _, counts = hit.call(app)
check.call(counts["total"] == 1, "refused hits were counted: total is #{counts['total']} after one good hit")
check.call(body.include?("error"), "a refused hit answered #{body.inspect} with no error")

app = server.call
hit.call(app, "127.0.0.1", { "HTTP_X_FORWARDED_FOR" => "192.0.2.1" })
_, _, counts = hit.call(app, "127.0.0.1", { "HTTP_X_FORWARDED_FOR" => "192.0.2.2" })
check.call(counts["today"] == 2, "two visitors behind the proxy counted as #{counts['today']}")
_, _, counts = hit.call(app, "127.0.0.1", { "HTTP_X_FORWARDED_FOR" => "10.9.9.9, 192.0.2.2" })
check.call(counts["today"] == 2, "a visitor who sent a forged forwarded address was counted again")
_, _, counts = hit.call(app, "203.0.113.50", { "HTTP_X_FORWARDED_FOR" => "192.0.2.1" })
check.call(counts["today"] == 3, "a direct request was counted under the forwarded address it claimed")

app = server.call(max_per_day: 2)
hit.call(app, "192.0.2.1")
hit.call(app, "192.0.2.2")
_, _, counts = hit.call(app, "192.0.2.3")
check.call(counts == { "today" => 2, "total" => 2, "viewing" => 2 }, "a visitor past the daily cap counted as #{counts.inspect}")

Dir.mktmpdir do |dir|
  db = File.join(dir, "counter.sqlite3")
  hit.call(server.call(path: db), "192.0.2.1")
  hit.call(server.call(path: db), "192.0.2.2")
  _, _, counts = hit.call(server.call(path: db), "192.0.2.3")
  check.call(counts["total"] == 3 && counts["today"] == 3, "counts after two restarts were #{counts.inspect}, expected 3 and 3")
end

app = server.call
status, headers, = call.call(app, "OPTIONS", "/hits", { "HTTP_ORIGIN" => SITE })
check.call(status == 204 && headers["access-control-allow-methods"] == "POST", "the preflight answered #{status} and allows #{headers['access-control-allow-methods'].inspect}")
status, headers, = call.call(app, "GET", "/hits")
check.call(status == 405 && headers["allow"] == "POST, OPTIONS", "GET /hits answered #{status} and allows #{headers['allow'].inspect}")
status, _, text = call.call(app, "GET", "/")
check.call(status == 200 && text.include?("hit counter"), "GET / answered #{status} with #{text.inspect}")
status, = call.call(app, "GET", "/nope")
check.call(status == 404, "an unknown path answered #{status}, expected 404")

check.call(Counter::Server.db_path({ "COUNTER_DB" => "/tmp/x.sqlite3" }) == "/tmp/x.sqlite3", "COUNTER_DB was not used as the database path")
check.call(Counter::Server.db_path({ "STATE_DIRECTORY" => "/var/lib/counter" }) == "/var/lib/counter/counter.sqlite3", "STATE_DIRECTORY was not used for the database path")
raised = begin
  Counter::Server.db_path({ "RACK_ENV" => "production" })
  false
rescue RuntimeError
  true
end
check.call(raised, "production started with an in-memory database")

if failures.empty?
  puts "ok"
else
  puts failures
  exit 1
end
