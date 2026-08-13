// Command container-dashboard-backend serves the REST API that powers the
// React dashboard, translating every request into a call to Apple's native
// `container` CLI (or, for search/discovery, the public Docker Hub API).
package main

import (
	"log"
	"net/http"
	"os"
	"os/exec"

	"container-dashboard/internal/api"
)

func main() {
	if _, err := exec.LookPath("container"); err != nil {
		log.Println("WARNING: the `container` CLI was not found on PATH.")
		log.Println("Install it from https://github.com/apple/container - container start/stop/pull calls will fail until then.")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	router := api.NewRouter()
	addr := ":" + port
	log.Printf("container-dashboard backend listening on http://localhost%s", addr)
	if err := http.ListenAndServe(addr, router); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
