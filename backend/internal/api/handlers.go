package api

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"container-dashboard/internal/cli"
	"container-dashboard/internal/dockerhub"
	"container-dashboard/internal/models"
)

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(payload); err != nil {
		log.Printf("failed writing response: %v", err)
	}
}

func writeError(w http.ResponseWriter, status int, err error) {
	writeJSON(w, status, models.APIError{Error: err.Error()})
}

// ---------- Health / system ----------

func handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, models.APIMessage{Message: "ok"})
}

func handleSystemStatus(w http.ResponseWriter, r *http.Request) {
	out, err := cli.SystemStatus()
	if err != nil {
		writeError(w, http.StatusServiceUnavailable, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": out})
}

func handleSystemStart(w http.ResponseWriter, r *http.Request) {
	out, err := cli.StartRuntime()
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"output": out})
}

func handleSystemStop(w http.ResponseWriter, r *http.Request) {
	out, err := cli.StopRuntime()
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"output": out})
}

// ---------- Containers ----------

func handleListContainers(w http.ResponseWriter, r *http.Request) {
	all := r.URL.Query().Get("all") != "false" // default true: show everything
	containers, err := cli.ListContainers(all)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, containers)
}

func handleStartContainer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if err := cli.StartContainer(id); err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, models.APIMessage{Message: "container " + id + " started"})
}

func handleStopContainer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if err := cli.StopContainer(id); err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, models.APIMessage{Message: "container " + id + " stopped"})
}

func handleKillContainer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if err := cli.KillContainer(id); err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, models.APIMessage{Message: "container " + id + " killed"})
}

func handleRemoveContainer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	force := r.URL.Query().Get("force") == "true"
	if err := cli.RemoveContainer(id, force); err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, models.APIMessage{Message: "container " + id + " removed"})
}

func handleContainerLogs(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	tail, _ := strconv.Atoi(r.URL.Query().Get("tail"))
	logs, err := cli.Logs(id, tail)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"logs": logs})
}

func handleInspectContainer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	raw, err := cli.Inspect(id)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Write([]byte(raw))
}

func handleRunContainer(w http.ResponseWriter, r *http.Request) {
	var opts models.RunOptions
	if err := json.NewDecoder(r.Body).Decode(&opts); err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	if opts.Image == "" {
		writeError(w, http.StatusBadRequest, errRequired("image"))
		return
	}
	opts.Detach = true // dashboard always runs containers detached
	out, err := cli.RunContainer(opts)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"output": out})
}

// ---------- Images ----------

func handleListImages(w http.ResponseWriter, r *http.Request) {
	images, err := cli.ListImages()
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, images)
}

type pullRequest struct {
	Reference string `json:"reference"`
}

func handlePullImage(w http.ResponseWriter, r *http.Request) {
	var req pullRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	if req.Reference == "" {
		writeError(w, http.StatusBadRequest, errRequired("reference"))
		return
	}
	out, err := cli.PullImage(req.Reference)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"output": out})
}

func handleRemoveImage(w http.ResponseWriter, r *http.Request) {
	ref := r.PathValue("reference")
	if err := cli.RemoveImage(ref); err != nil {
		writeError(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, models.APIMessage{Message: "image " + ref + " removed"})
}

// ---------- Docker Hub search / top ----------

func handleSearch(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	if query == "" {
		writeError(w, http.StatusBadRequest, errRequired("q"))
		return
	}
	limit := 25
	if l, err := strconv.Atoi(r.URL.Query().Get("limit")); err == nil && l > 0 {
		limit = l
	}
	results, err := dockerhub.Search(query, limit)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, results)
}

func handleTopImages(w http.ResponseWriter, r *http.Request) {
	limit := 10
	if l, err := strconv.Atoi(r.URL.Query().Get("limit")); err == nil && l > 0 {
		limit = l
	}
	results, err := dockerhub.TopImages(limit)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, results)
}

func errRequired(field string) error {
	return httpError("missing required field: " + field)
}

type httpError string

func (e httpError) Error() string { return string(e) }
