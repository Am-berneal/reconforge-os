// Package scope loads and evaluates the scan's authorization boundary.
//
// Design choice: parsing failures and missing files do NOT produce an
// empty-but-usable Scope. They produce an error, and callers that get an
// error MUST treat every target as out-of-scope. This is what "fail closed"
// means in practice — see Config.Loaded and the gate package's use of it.
package scope

import (
	"bufio"
	"fmt"
	"net"
	"os"
	"strconv"
	"strings"
)

// Config is the parsed scope.yaml. It uses a minimal hand-rolled parser
// (no external YAML library — this sandbox has no module proxy access,
// and a zero-dependency parser is arguably the right call for a
// security-critical config file anyway: fewer things that can misparse
// silently).
type Config struct {
	InScope      []string // domains / CIDRs explicitly allowed
	OutOfScope   []string // explicit denies, checked first, wins over InScope
	Authorized   bool     // must be true or the gate refuses everything
	RateLimitRPS float64  // requests per second per host
	Loaded       bool     // true only if parsing fully succeeded
}

// Load reads and parses a scope file. On ANY error (missing file, bad
// syntax, etc.) it returns a non-nil error AND a Config with Loaded=false.
// Callers must check the error, not just nil-check the Config — the gate
// package's NewGate enforces this by refusing to construct a working gate
// from an unloaded Config.
func Load(path string) (*Config, error) {
	cfg := &Config{Loaded: false}

	f, err := os.Open(path)
	if err != nil {
		return cfg, fmt.Errorf("scope: cannot open %s: %w", path, err)
	}
	defer f.Close()

	var section string
	scanner := bufio.NewScanner(f)
	lineNo := 0
	for scanner.Scan() {
		lineNo++
		raw := scanner.Text()
		line := strings.TrimSpace(raw)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		if strings.HasPrefix(line, "- ") {
			val := strings.TrimSpace(strings.TrimPrefix(line, "- "))
			val = strings.Trim(val, `"'`)
			switch section {
			case "in_scope":
				cfg.InScope = append(cfg.InScope, val)
			case "out_of_scope":
				cfg.OutOfScope = append(cfg.OutOfScope, val)
			default:
				return cfg, fmt.Errorf("scope: line %d: list item outside a known section", lineNo)
			}
			continue
		}

		key, val, ok := strings.Cut(line, ":")
		if !ok {
			return cfg, fmt.Errorf("scope: line %d: cannot parse %q", lineNo, raw)
		}
		key = strings.TrimSpace(key)
		val = strings.TrimSpace(val)
		val = strings.Trim(val, `"'`)

		switch key {
		case "in_scope", "out_of_scope":
			section = key // following "- x" lines belong to this list
			if val != "" {
				return cfg, fmt.Errorf("scope: line %d: %s must be a list, not an inline value", lineNo, key)
			}
		case "authorized":
			section = ""
			b, err := strconv.ParseBool(val)
			if err != nil {
				return cfg, fmt.Errorf("scope: line %d: authorized must be true/false, got %q", lineNo, val)
			}
			cfg.Authorized = b
		case "rate_limit_rps":
			section = ""
			f, err := strconv.ParseFloat(val, 64)
			if err != nil {
				return cfg, fmt.Errorf("scope: line %d: rate_limit_rps must be a number, got %q", lineNo, val)
			}
			cfg.RateLimitRPS = f
		default:
			return cfg, fmt.Errorf("scope: line %d: unknown key %q", lineNo, key)
		}
	}
	if err := scanner.Err(); err != nil {
		return cfg, fmt.Errorf("scope: read error: %w", err)
	}

	if !cfg.Authorized {
		return cfg, fmt.Errorf("scope: authorized is not set to true — refusing to load an unauthorized scope")
	}
	if len(cfg.InScope) == 0 {
		return cfg, fmt.Errorf("scope: in_scope list is empty — nothing would ever be allowed, refusing as likely misconfiguration")
	}
	if cfg.RateLimitRPS <= 0 {
		cfg.RateLimitRPS = 1 // safe default: slow, not zero (zero would mean "unlimited" if misread)
	}

	cfg.Loaded = true
	return cfg, nil
}

// Decision is the gate's verdict on one target, kept for the audit log.
type Decision struct {
	Target     string
	ResolvedIP string
	Allowed    bool
	Reason     string
}

// Evaluate checks a hostname AND its resolved IP against the config.
// Out-of-scope entries are checked first and always win, even if the same
// host also matches an in-scope entry (deny overrides allow).
//
// This is the function the gate package calls. It deliberately does not
// trust the hostname alone — see CheckResolved for why.
func (c *Config) Evaluate(host string) Decision {
	if !c.Loaded {
		return Decision{Target: host, Allowed: false, Reason: "scope config not loaded — failing closed"}
	}

	if matchesAny(host, c.OutOfScope) {
		return Decision{Target: host, Allowed: false, Reason: "matched out_of_scope entry"}
	}
	if !matchesAny(host, c.InScope) {
		return Decision{Target: host, Allowed: false, Reason: "no matching in_scope entry"}
	}

	// Hostname is in scope. Now resolve it and check the IP too — a hostname
	// can be in scope while DNS points it at an out-of-scope or shared IP
	// (common with CDNs/cloud load balancers). This is the specific bypass
	// class this prototype is built to close.
	ips, err := net.LookupHost(host)
	if err != nil {
		return Decision{Target: host, Allowed: false, Reason: fmt.Sprintf("DNS resolution failed, failing closed: %v", err)}
	}
	resolvedIP := ""
	if len(ips) > 0 {
		resolvedIP = ips[0]
	}

	for _, ip := range ips {
		if matchesAny(ip, c.OutOfScope) {
			return Decision{Target: host, ResolvedIP: ip, Allowed: false, Reason: "resolved IP matched out_of_scope entry (hostname alone looked fine)"}
		}
	}

	return Decision{Target: host, ResolvedIP: resolvedIP, Allowed: true, Reason: "matched in_scope entry, resolved IP clear"}
}

// matchesAny does exact match or simple "*.example.com" wildcard match,
// and also matches literal IPs/CIDRs for resolved-IP checks.
func matchesAny(target string, patterns []string) bool {
	for _, p := range patterns {
		if matches(target, p) {
			return true
		}
	}
	return false
}

func matches(target, pattern string) bool {
	if pattern == target {
		return true
	}
	if strings.HasPrefix(pattern, "*.") {
		suffix := strings.TrimPrefix(pattern, "*")
		return strings.HasSuffix(target, suffix)
	}
	// CIDR match for IP patterns like "10.0.0.0/8"
	if strings.Contains(pattern, "/") {
		_, ipnet, err := net.ParseCIDR(pattern)
		if err == nil {
			ip := net.ParseIP(target)
			if ip != nil && ipnet.Contains(ip) {
				return true
			}
		}
	}
	return false
}
