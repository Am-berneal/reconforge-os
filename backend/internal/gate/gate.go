// Package gate is the single chokepoint every outbound probe connection
// must pass through.
//
// The core design claim of this prototype: it is not enough to "check
// scope before scanning" as a separate step — that pattern is exactly
// what makes most "safe mode" flags fragile, because nothing stops a
// probe call elsewhere in the code from skipping the check. Instead,
// Gate implements net.Dialer's DialContext signature directly, so it can
// be handed to http.Transport, net.Dial-based tools, or anything else as
// THE dialer — the only way to open a connection is through this type.
//
// Honest limitation (also stated in the README / doc): this guarantee is
// enforced by Go code convention within this one process, not by the OS.
// Nothing here stops a future change from constructing its own
// net.Dialer elsewhere and bypassing Gate entirely. Closing that would
// need process isolation or a forced local proxy — out of scope for this
// prototype, and said so plainly rather than silently.
package gate

import (
	"context"
	"fmt"
	"net"
	"sync"
	"time"

	"reconforge-safe-mode/internal/audit"
	"reconforge-safe-mode/internal/scope"
)

// ErrNotLoaded is returned by every dial attempt if the gate was built
// from a scope.Config that failed to load. This is the fail-closed path:
// a broken config does not mean "allow everything", it means every call
// returns this error.
var ErrNotLoaded = fmt.Errorf("gate: scope not loaded — refusing all connections (fail-closed)")

type Gate struct {
	cfg    *scope.Config
	audit  *audit.Logger
	loaded bool

	mu       sync.Mutex
	lastHit  map[string]time.Time // per-host, for the fixed-delay rate limiter
	minDelay time.Duration
}

// New builds a Gate. If cfg is nil or cfg.Loaded is false, the returned
// Gate is still usable (it will not panic or be nil) but will refuse
// every single dial — this is deliberate: callers should not have to
// remember to check cfg.Loaded themselves before using the gate.
func New(cfg *scope.Config, log *audit.Logger) *Gate {
	g := &Gate{
		cfg:     cfg,
		audit:   log,
		lastHit: make(map[string]time.Time),
	}
	if cfg != nil && cfg.Loaded {
		g.loaded = true
		// Should-fake-for-demo per the architecture doc: a fixed delay
		// stands in for a real token-bucket rate limiter. Same observable
		// throttling behavior in a live demo, far less code. Derived from
		// the configured RPS so the number in scope.yaml still means
		// something.
		g.minDelay = time.Duration(float64(time.Second) / cfg.RateLimitRPS)
	}
	return g
}

// DialContext implements the signature net.Dialer and http.Transport
// expect, so a Gate can be dropped in as the dialer for real HTTP/TCP
// clients — this is what makes it a chokepoint rather than an advisory
// check.
func (g *Gate) DialContext(ctx context.Context, network, addr string) (net.Conn, error) {
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		host = addr
	}

	if !g.loaded {
		g.record(host, "", false, "scope config not loaded — failing closed")
		return nil, ErrNotLoaded
	}

	decision := g.cfg.Evaluate(host)
	g.record(decision.Target, decision.ResolvedIP, decision.Allowed, decision.Reason)

	if !decision.Allowed {
		return nil, fmt.Errorf("gate: blocked %s: %s", host, decision.Reason)
	}

	g.throttle(host)

	d := net.Dialer{Timeout: 5 * time.Second}
	return d.DialContext(ctx, network, addr)
}

// CheckOnly runs the same evaluation as DialContext without opening a
// connection — used by the demo to show the decision for a target without
// needing it to be a live reachable host.
func (g *Gate) CheckOnly(host string) scope.Decision {
	if !g.loaded {
		d := scope.Decision{Target: host, Allowed: false, Reason: "scope config not loaded — failing closed"}
		g.record(d.Target, d.ResolvedIP, d.Allowed, d.Reason)
		return d
	}
	d := g.cfg.Evaluate(host)
	g.record(d.Target, d.ResolvedIP, d.Allowed, d.Reason)
	return d
}

func (g *Gate) record(target, resolvedIP string, allowed bool, reason string) {
	if g.audit == nil {
		return
	}
	_ = g.audit.Write(target, resolvedIP, allowed, reason) // demo-grade: log errors are not fatal to the scan
}

// throttle is the fixed-delay stand-in rate limiter (should-fake tier).
func (g *Gate) throttle(host string) {
	g.mu.Lock()
	last, seen := g.lastHit[host]
	g.lastHit[host] = time.Now()
	g.mu.Unlock()

	if seen {
		elapsed := time.Since(last)
		if elapsed < g.minDelay {
			time.Sleep(g.minDelay - elapsed)
		}
	}
}
