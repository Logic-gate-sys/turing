package toolpath

import (
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestResolveFromPrefersExecutableDirectory(t *testing.T) {
	root := t.TempDir()
	appDir := filepath.Join(root, "app")
	if err := os.MkdirAll(appDir, 0o755); err != nil {
		t.Fatal(err)
	}
	name := executableName("ffmpeg")
	bundledPath := filepath.Join(appDir, name)
	if err := os.WriteFile(bundledPath, []byte("bundled"), 0o755); err != nil {
		t.Fatal(err)
	}

	got, err := resolveFrom(name, filepath.Join(appDir, "turing"), root, func(string) (string, error) {
		return "/system/ffmpeg", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if got != bundledPath {
		t.Fatalf("Resolve() = %q, want bundled path %q", got, bundledPath)
	}
}

func TestResolveFromUsesPathFallback(t *testing.T) {
	want := "/system/ffprobe"
	got, err := resolveFrom(executableName("ffprobe"), "", "", func(string) (string, error) {
		return want, nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if got != want {
		t.Fatalf("Resolve() = %q, want %q", got, want)
	}
}

func TestResolveFromReportsMissingTool(t *testing.T) {
	_, err := resolveFrom(executableName("ffprobe"), "", "", func(string) (string, error) {
		return "", errors.New("not found")
	})
	if err == nil {
		t.Fatal("Resolve() error = nil, want missing-tool error")
	}
}

func executableName(name string) string {
	if runtime.GOOS == "windows" {
		return name + ".exe"
	}
	return name
}
