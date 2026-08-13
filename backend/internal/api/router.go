package api

import (
	"log"
	"net/http"
	"time"
)

// NewRouter wires every dashboard endpoint to its handler using Go 1.22's
// method-aware ServeMux patterns, then wraps the whole thing with CORS and
// request logging middleware.
func NewRouter() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/health", handleHealth)
	mux.HandleFunc("GET /api/system/status", handleSystemStatus)
	mux.HandleFunc("POST /api/system/start", handleSystemStart)
	mux.HandleFunc("POST /api/system/stop", handleSystemStop)

	mux.HandleFunc("GET /api/containers", handleListContainers)
	mux.HandleFunc("POST /api/containers/run", handleRunContainer)
	mux.HandleFunc("POST /api/containers/{id}/start", handleStartContainer)
	mux.HandleFunc("POST /api/containers/{id}/stop", handleStopContainer)
	mux.HandleFunc("POST /api/containers/{id}/kill", handleKillContainer)
	mux.HandleFunc("DELETE /api/containers/{id}", handleRemoveContainer)
	mux.HandleFunc("GET /api/containers/{id}/logs", handleContainerLogs)
	mux.HandleFunc("GET /api/containers/{id}/inspect", handleInspectContainer)

	mux.HandleFunc("GET /api/images", handleListImages)
	mux.HandleFunc("POST /api/images/pull", handlePullImage)
	mux.HandleFunc("DELETE /api/images/{reference}", handleRemoveImage)

	mux.HandleFunc("GET /api/search", handleSearch)
	mux.HandleFunc("GET /api/top", handleTopImages)

	return withLogging(withCORS(mux))
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func withLogging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s (%s)", r.Method, r.URL.Path, time.Since(start))
	})
}
