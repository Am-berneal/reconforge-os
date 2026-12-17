package scope

import "testing"

func TestEvaluate_OutOfScopeWinsOverInScope(t *testing.T) {
	c := &Config{
		Loaded:     true,
		InScope:    []string{"*.example.net"},
		OutOfScope: []string{"admin.example.net"},
	}
	d := c.Evaluate("admin.example.net")
	if d.Allowed {
		t.Fatalf("expected out_of_scope to win, got allowed=true reason=%q", d.Reason)
	}
}

func TestEvaluate_NoMatchIsBlocked(t *testing.T) {
	c := &Config{Loaded: true, InScope: []string{"example.net"}}
	d := c.Evaluate("totally-unrelated.test")
	if d.Allowed {
		t.Fatalf("expected no-match to be blocked, got allowed=true")
	}
}

func TestEvaluate_UnloadedConfigFailsClosed(t *testing.T) {
	c := &Config{Loaded: false}
	d := c.Evaluate("anything.test")
	if d.Allowed {
		t.Fatalf("expected unloaded config to fail closed, got allowed=true")
	}
}

func TestEvaluate_ResolvedIPBlocksEvenIfHostnameInScope(t *testing.T) {
	c := &Config{
		Loaded:     true,
		InScope:    []string{"localhost"},
		OutOfScope: []string{"127.0.0.0/8"},
	}
	d := c.Evaluate("localhost")
	if d.Allowed {
		t.Fatalf("expected resolved-IP CIDR block to override hostname allow, got allowed=true")
	}
	if d.ResolvedIP == "" {
		t.Fatalf("expected ResolvedIP to be populated")
	}
}

func TestLoad_RejectsUnauthorized(t *testing.T) {
	_, err := Load("testdata/unauthorized.yaml")
	if err == nil {
		t.Fatalf("expected an error loading a scope file with authorized: false")
	}
}

func TestLoad_RejectsEmptyInScope(t *testing.T) {
	_, err := Load("testdata/empty_scope.yaml")
	if err == nil {
		t.Fatalf("expected an error loading a scope file with no in_scope entries")
	}
}

func TestLoad_ValidFileLoads(t *testing.T) {
	cfg, err := Load("testdata/valid.yaml")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !cfg.Loaded {
		t.Fatalf("expected Loaded=true")
	}
	if len(cfg.InScope) != 1 || cfg.InScope[0] != "good.test" {
		t.Fatalf("unexpected InScope: %+v", cfg.InScope)
	}
}
