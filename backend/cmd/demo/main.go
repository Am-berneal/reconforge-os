// Command reconforge-safe-mode is the minimal demo runner for the
// scope-locked gate prototype. It proves three things live:
//
//  1. An in-scope target is allowed.
//  2. An out-of-scope target is blocked, with the reason logged.
//  3. A broken/missing scope config fails closed — nothing is allowed,
//     not even a target that would otherwise be in scope.
//
// Run: go run . [scope-file]
package main

import (
	"fmt"
	"os"

	"reconforge-safe-mode/internal/audit"
	"reconforge-safe-mode/internal/gate"
	"reconforge-safe-mode/internal/scope"
)

const auditLogPath = "audit.log.jsonl"

func main() {
	scopePath := "scope.yaml"
	if len(os.Args) > 1 {
		scopePath = os.Args[1]
	}

	log, err := audit.Open(auditLogPath)
	if err != nil {
		fmt.Fprintln(os.Stderr, "FATAL: could not open audit log:", err)
		os.Exit(1)
	}
	defer log.Close()

	fmt.Println("=== ReconForge OS — Safe Mode demo ===")
	fmt.Println()

	// --- Scenario 1: normal load, mixed targets ---------------------------
	fmt.Printf("[1] Loading scope from %s ...\n", scopePath)
	cfg, err := scope.Load(scopePath)
	if err != nil {
		fmt.Printf("    scope.Load error: %v\n", err)
	}
	g := gate.New(cfg, log)

	targets := []string{
		"localhost",            // in_scope, resolves with no external network — should be ALLOWED
		"scanme.nmap.org",      // in_scope, needs real DNS — ALLOWED only where network reaches it
		"sub.scanme.nmap.org",  // in_scope via wildcard, same DNS caveat
		"example.com",          // out_of_scope — should be BLOCKED
		"not-in-any-list.test", // matches neither list — should be BLOCKED
	}

	for _, t := range targets {
		d := g.CheckOnly(t)
		printDecision(d)
	}

	// --- Scenario 2: fail-closed on a missing config -----------------------
	fmt.Println()
	fmt.Println("[2] Loading a scope file that does not exist (simulating a broken config) ...")
	badCfg, badErr := scope.Load("does-not-exist.yaml")
	if badErr != nil {
		fmt.Printf("    scope.Load error (expected): %v\n", badErr)
	}
	badGate := gate.New(badCfg, log)

	fmt.Println("    Re-trying the SAME in-scope target against the broken-config gate:")
	d := badGate.CheckOnly("scanme.nmap.org")
	printDecision(d)
	fmt.Println("    ^ note: this target was allowed in scenario 1 and is blocked here —")
	fmt.Println("      a broken config fails closed, it does not silently permit everything.")

	// --- Scenario 3: resolved-IP bypass check -------------------------------
	fmt.Println()
	fmt.Println("[3] Resolved-IP check: a hostname NOT in any list resolves to localhost,")
	fmt.Println("    which is explicitly out_of_scope by CIDR in scope-with-ip-test.yaml:")
	ipCfg, ipErr := scope.Load("scope-with-ip-test.yaml")
	if ipErr != nil {
		fmt.Printf("    scope.Load error: %v\n", ipErr)
	}
	ipGate := gate.New(ipCfg, log)
	d = ipGate.CheckOnly("localhost")
	printDecision(d)

	fmt.Println()
	fmt.Printf("Audit log written to %s — every decision above has a matching line.\n", auditLogPath)
}

func printDecision(d scope.Decision) {
	status := "BLOCKED"
	if d.Allowed {
		status = "ALLOWED"
	}
	ip := d.ResolvedIP
	if ip == "" {
		ip = "-"
	}
	fmt.Printf("    %-8s %-22s ip=%-15s reason=%s\n", status, d.Target, ip, d.Reason)
}
