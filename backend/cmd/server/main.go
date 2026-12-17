// Command server exposes the scope-locked gate prototype over HTTP, so
// the React UI (reconforge-react) can call something real instead of
// just rendering static demo data.
//
// Endpoints (all JSON):
//
//	GET    /api/health              -> {"ok": true}
//	GET    /api/scope                -> current scope.yaml, parsed
//	POST   /api/scope/rules          -> add a rule: {"list":"in"|"out","value":"..."}
//	DELETE /api/scope/rules          -> remove a rule: {"list":"in"|"out","value":"..."}
//	POST   /api/scope/check          -> {"target":"..."} -> gate decision, also audit-logged
//	GET    /api/audit?limit=50       -> most recent audit entries, newest first
//
// This is still a prototype: the in-memory config and the on-disk
// scope.yaml are kept in sync under a single mutex (good enough for a
// single-process demo; not a database). Every write to scope.yaml
// rewrites the whole file in the same minimal format internal/scope
// parses — there's still no external YAML dependency.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync"

	"reconforge-safe-mode/internal/audit"
	"reconforge-safe-mode/internal/gate"
	"reconforge-safe-mode/internal/scope"
)

const (
	scopePath = "scope.yaml"
	auditPath = "audit.jsonl"
)

type server struct {
	mu  sync.Mutex
	cfg *scope.Config
	g   *gate.Gate
	log *audit.Logger
}

func main() {
	addr := ":8787"
	if v := os.Getenv("PORT"); v != "" {
		addr = ":" + v
	}

	al, err := audit.Open(auditPath)
	if err != nil {
		log.Fatalf("cannot open audit log: %v", err)
	}
	defer al.Close()

	s := &server{log: al}
	if err := s.reload(); err != nil {
		log.Printf("WARNING: scope.yaml failed to load at startup (%v) — gate will fail closed until fixed", err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/health", s.handleHealth)
	mux.HandleFunc("/api/scope", s.handleScope)
	mux.HandleFunc("/api/scope/rules", s.handleRules)
	mux.HandleFunc("/api/scope/check", s.handleCheck)
	mux.HandleFunc("/api/audit", s.handleAudit)

	log.Printf("reconforge-safe-mode API listening on %s (scope=%s, audit=%s)", addr, scopePath, auditPath)
	log.Fatal(http.ListenAndServe(addr, withCORS(mux)))
}

// reload re-reads scope.yaml from disk into memory and rebuilds the gate.
// Call this after startup and after every write to scope.yaml, holding s.mu.
// gate.New never fails (an unloaded cfg just produces a fail-closed Gate),
// and it's handed s.log so every CheckOnly call is itself audit-logged —
// callers of reload must not also write a duplicate audit entry.
func (s *server) reload() error {
	cfg, err := scope.Load(scopePath)
	s.cfg = cfg // keep even on error — it's Loaded:false, which is what we want (fail closed)
	s.g = gate.New(cfg, s.log)
	return err
}

// ---------- HTTP plumbing ----------

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == "" {
			origin = "*"
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeErr(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

// ---------- handlers ----------

func (s *server) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type scopeView struct {
	Loaded       bool     `json:"loaded"`
	Authorized   bool     `json:"authorized"`
	RateLimitRPS float64  `json:"rateLimitRps"`
	InScope      []string `json:"inScope"`
	OutOfScope   []string `json:"outOfScope"`
}

func (s *server) handleScope(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeErr(w, http.StatusMethodNotAllowed, "GET only")
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	writeJSON(w, http.StatusOK, s.viewLocked())
}

func (s *server) viewLocked() scopeView {
	return scopeView{
		Loaded:       s.cfg != nil && s.cfg.Loaded,
		Authorized:   s.cfg != nil && s.cfg.Authorized,
		RateLimitRPS: valOr(s.cfg),
		InScope:      listOr(s.cfg, true),
		OutOfScope:   listOr(s.cfg, false),
	}
}

func valOr(c *scope.Config) float64 {
	if c == nil {
		return 0
	}
	return c.RateLimitRPS
}
func listOr(c *scope.Config, inScope bool) []string {
	if c == nil {
		return []string{}
	}
	if inScope {
		if c.InScope == nil {
			return []string{}
		}
		return c.InScope
	}
	if c.OutOfScope == nil {
		return []string{}
	}
	return c.OutOfScope
}

type ruleReq struct {
	List  string `json:"list"` // "in" or "out"
	Value string `json:"value"`
}

func (s *server) handleRules(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost && r.Method != http.MethodDelete {
		writeErr(w, http.StatusMethodNotAllowed, "POST or DELETE only")
		return
	}
	var req ruleReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeErr(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	req.Value = strings.TrimSpace(req.Value)
	if req.Value == "" || (req.List != "in" && req.List != "out") {
		writeErr(w, http.StatusBadRequest, `"list" must be "in" or "out", and "value" must be non-empty`)
		return
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	if s.cfg == nil || !s.cfg.Loaded {
		writeErr(w, http.StatusConflict, "scope.yaml is not currently loaded — fix it on disk before editing rules")
		return
	}

	if r.Method == http.MethodPost {
		if req.List == "in" {
			if !contains(s.cfg.InScope, req.Value) {
				s.cfg.InScope = append(s.cfg.InScope, req.Value)
			}
		} else {
			if !contains(s.cfg.OutOfScope, req.Value) {
				s.cfg.OutOfScope = append(s.cfg.OutOfScope, req.Value)
			}
		}
	} else { // DELETE
		if req.List == "in" {
			s.cfg.InScope = remove(s.cfg.InScope, req.Value)
		} else {
			s.cfg.OutOfScope = remove(s.cfg.OutOfScope, req.Value)
		}
	}

	if err := writeScopeFile(scopePath, s.cfg); err != nil {
		writeErr(w, http.StatusInternalServerError, "failed to persist scope.yaml: "+err.Error())
		return
	}
	// Re-load from disk so the in-memory config and the gate are rebuilt
	// from exactly what's now on disk (same discipline the CLI demo uses).
	if err := s.reload(); err != nil {
		writeErr(w, http.StatusInternalServerError, "rule saved but reload failed: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, s.viewLocked())
}

type checkReq struct {
	Target string `json:"target"`
}
type checkResp struct {
	Target     string `json:"target"`
	ResolvedIP string `json:"resolvedIp,omitempty"`
	Allowed    bool   `json:"allowed"`
	Reason     string `json:"reason"`
}

func (s *server) handleCheck(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeErr(w, http.StatusMethodNotAllowed, "POST only")
		return
	}
	var req checkReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Target) == "" {
		writeErr(w, http.StatusBadRequest, `body must be {"target": "..."}`)
		return
	}

	s.mu.Lock()
	g := s.g
	s.mu.Unlock()

	// g is never nil (gate.New always returns a usable, fail-closed Gate),
	// and CheckOnly/record already writes the audit entry itself — no
	// separate log write needed here.
	decision := g.CheckOnly(req.Target)
	resp := checkResp{
		Target:     decision.Target,
		ResolvedIP: decision.ResolvedIP,
		Allowed:    decision.Allowed,
		Reason:     decision.Reason,
	}
	writeJSON(w, http.StatusOK, resp)
}

func (s *server) handleAudit(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeErr(w, http.StatusMethodNotAllowed, "GET only")
		return
	}
	limit := 50
	if v := r.URL.Query().Get("limit"); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n > 0 && n <= 1000 {
			limit = n
		}
	}

	entries, err := readLastAuditEntries(auditPath, limit)
	if err != nil {
		writeJSON(w, http.StatusOK, []audit.Entry{}) // no log yet is not an error
		return
	}
	writeJSON(w, http.StatusOK, entries)
}

// ---------- helpers ----------

func contains(list []string, v string) bool {
	for _, x := range list {
		if x == v {
			return true
		}
	}
	return false
}

func remove(list []string, v string) []string {
	out := list[:0:0]
	for _, x := range list {
		if x != v {
			out = append(out, x)
		}
	}
	return out
}

// writeScopeFile serializes cfg back into the exact minimal format
// internal/scope.Load expects — see that file's parser for the mirror
// image of this.
func writeScopeFile(path string, cfg *scope.Config) error {
	tmp := path + ".tmp"
	f, err := os.Create(tmp)
	if err != nil {
		return err
	}
	w := bufio.NewWriter(f)

	fmt.Fprintf(w, "authorized: %t\n", cfg.Authorized)
	fmt.Fprintf(w, "rate_limit_rps: %g\n", cfg.RateLimitRPS)
	fmt.Fprintln(w, "in_scope:")
	for _, v := range cfg.InScope {
		fmt.Fprintf(w, "  - %s\n", v)
	}
	fmt.Fprintln(w, "out_of_scope:")
	for _, v := range cfg.OutOfScope {
		fmt.Fprintf(w, "  - %s\n", v)
	}

	if err := w.Flush(); err != nil {
		f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	return os.Rename(tmp, path) // atomic on the same filesystem
}

// readLastAuditEntries reads the whole audit.jsonl (fine for a demo-scale
// file) and returns the last `limit` entries, newest first.
func readLastAuditEntries(path string, limit int) ([]audit.Entry, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()

	var all []audit.Entry
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 64*1024), 1024*1024)
	for sc.Scan() {
		line := sc.Bytes()
		if len(line) == 0 {
			continue
		}
		var e audit.Entry
		if err := json.Unmarshal(line, &e); err == nil {
			all = append(all, e)
		}
	}

	if len(all) > limit {
		all = all[len(all)-limit:]
	}
	// newest first
	for i, j := 0, len(all)-1; i < j; i, j = i+1, j-1 {
		all[i], all[j] = all[j], all[i]
	}
	return all, nil
}
