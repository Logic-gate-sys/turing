package media

import (
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"sync"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type Manager struct {
	mu          sync.Mutex
	currentFile string
	previewURL  string
}

func NewManager() *Manager {
	return &Manager{}
}

func (m *Manager) ensureServer() error {
	if m.previewURL != "" {
		return nil
	}
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return err
	}
	m.previewURL = fmt.Sprintf("http://%s/video", ln.Addr().String())

	mux := http.NewServeMux()
	mux.HandleFunc("/video", func(w http.ResponseWriter, r *http.Request) {
		m.mu.Lock()
		path := m.currentFile
		m.mu.Unlock()

		if path == "" {
			http.NotFound(w, r)
			return
		}
		f, err := os.Open(path)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		defer f.Close()

		info, err := f.Stat()
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		http.ServeContent(w, r, info.Name(), info.ModTime(), f)
	})

	go http.Serve(ln, mux)
	return nil
}

func (m *Manager) OpenVideo() (string, error) {
	path, err := application.Get().Dialog.OpenFile().
		SetTitle("Select Video - turing").
		AddFilter("Video Files", "*.mp4;*.mkv;*.mov;*.avi;*.webm").
		AddFilter("All Files", "*.*").
		PromptForSingleSelection()
	if err != nil || path == "" {
		return "", err
	}

	m.mu.Lock()
	m.currentFile = path
	err = m.ensureServer()
	m.mu.Unlock()
	if err != nil {
		return "", err
	}
	return path, nil
}

func (m *Manager) PreviewURL() string {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.previewURL == "" {
		return ""
	}
	return fmt.Sprintf("%s?f=%d", m.previewURL, len(m.currentFile))
}

func (m *Manager) SaveVideo(defaultName string) (string, error) {
	if defaultName == "" {
		defaultName = "turing-cut.mp4"
	}
	return application.Get().Dialog.SaveFile().
		SetFilename(defaultName).
		AddFilter("MP4 Video", "*.mp4").
		AddFilter("All Files", "*.*").
		PromptForSingleSelection()
}

func DefaultDownloadPath(filename string) string {
	if filename == "" {
		filename = "turing-cut.mp4"
	}
	home, err := os.UserHomeDir()
	if err != nil || home == "" {
		return filename
	}
	return filepath.Join(home, "Downloads", filename)
}

func DownloadFile(srcPath, destPath string) (string, error) {
	if srcPath == "" {
		return "", fmt.Errorf("source video path is required")
	}
	if destPath == "" {
		destPath = DefaultDownloadPath(filepath.Base(srcPath))
	}
	if err := os.MkdirAll(filepath.Dir(destPath), 0o755); err != nil {
		return "", err
	}

	in, err := os.Open(srcPath)
	if err != nil {
		return "", err
	}
	defer in.Close()

	out, err := os.Create(destPath)
	if err != nil {
		return "", err
	}
	defer func() { _ = out.Close() }()

	if _, err := io.Copy(out, in); err != nil {
		return "", err
	}
	if err := out.Sync(); err != nil {
		return "", err
	}
	return destPath, nil
}
