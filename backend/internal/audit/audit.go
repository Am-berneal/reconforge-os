// Package audit writes an append-only record of every gate decision.
//
// Honest limitation, stated here rather than discovered later: this is
// append-only BY CONVENTION — no code path in this package ever opens the
// file for anything but O_APPEND writes — but it is NOT cryptographically
// tamper-evident. A filesystem-level edit to the log file would not be
// detected. Hash-chaining the entries would close that gap; it's a
// deliberate cut-if-behind-schedule item, not an oversight.
package audit

import (
	"encoding/json"
	"fmt"
	"os"
	"sync"
	"time"
)

type Entry struct {
	Timestamp  string `json:"timestamp"`
	Target     string `json:"target"`
	ResolvedIP string `json:"resolved_ip,omitempty"`
	Allowed    bool   `json:"allowed"`
	Reason     string `json:"reason"`
}

type Logger struct {
	mu   sync.Mutex
	file *os.File
}

// Open opens (creating if needed) an append-only log file. It is opened
// with O_APPEND|O_CREATE|O_WRONLY and never truncated or rewritten.
func Open(path string) (*Logger, error) {
	f, err := os.OpenFile(path, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0644)
	if err != nil {
		return nil, fmt.Errorf("audit: cannot open log %s: %w", path, err)
	}
	return &Logger{file: f}, nil
}

// Write appends one decision as a JSON line. Safe for concurrent use.
func (l *Logger) Write(target, resolvedIP string, allowed bool, reason string) error {
	entry := Entry{
		Timestamp:  time.Now().UTC().Format(time.RFC3339Nano),
		Target:     target,
		ResolvedIP: resolvedIP,
		Allowed:    allowed,
		Reason:     reason,
	}
	line, err := json.Marshal(entry)
	if err != nil {
		return err
	}
	line = append(line, '\n')

	l.mu.Lock()
	defer l.mu.Unlock()
	_, err = l.file.Write(line)
	if err != nil {
		return err
	}
	return l.file.Sync() // flush immediately — the demo reads this file live
}

func (l *Logger) Close() error {
	return l.file.Close()
}
