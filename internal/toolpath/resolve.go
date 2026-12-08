package toolpath

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

func Resolve(name string) (string, error) {
	binName := name
	if runtime.GOOS == "windows" && filepath.Ext(binName) == "" {
		binName += ".exe"
	}

	executablePath, _ := os.Executable()
	workingDir, _ := os.Getwd()
	return resolveFrom(binName, executablePath, workingDir, exec.LookPath)
}

func resolveFrom(name, executablePath, workingDir string, lookPath func(string) (string, error)) (string, error) {
	var candidates []string
	if executablePath != "" {
		executableDir := filepath.Dir(executablePath)
		candidates = append(candidates,
			filepath.Join(executableDir, name),
			filepath.Join(executableDir, "bin", name),
		)
	}
	if workingDir != "" {
		candidates = append(candidates,
			filepath.Join(workingDir, name),
			filepath.Join(workingDir, "dist", "bundle", name),
		)
	}

	for _, candidate := range candidates {
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			return candidate, nil
		}
	}

	if found, err := lookPath(name); err == nil {
		return found, nil
	}
	return "", fmt.Errorf("%s not found beside the app or on PATH", name)
}
