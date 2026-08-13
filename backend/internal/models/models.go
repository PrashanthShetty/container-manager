package models

// Container represents a single container managed by Apple's `container` CLI.
type Container struct {
	ID    string `json:"id"`
	Image string `json:"image"`
	OS    string `json:"os"`
	Arch  string `json:"arch"`
	State string `json:"state"`
	Addr  string `json:"addr"`
}

// Image represents a locally pulled/built OCI image.
type Image struct {
	Reference string `json:"reference"`
	Name      string `json:"name"`
	Tag       string `json:"tag"`
	Digest    string `json:"digest,omitempty"`
	Size      string `json:"size,omitempty"`
	OS        string `json:"os,omitempty"`
	Arch      string `json:"arch,omitempty"`
}

// SearchResult represents a repository found on Docker Hub.
type SearchResult struct {
	Name        string `json:"name"`
	Namespace   string `json:"namespace"`
	Description string `json:"description"`
	StarCount   int    `json:"starCount"`
	IsOfficial  bool   `json:"isOfficial"`
	PullCount   string `json:"pullCount,omitempty"`
}

// TopImage represents a popular/trending image, ranked by pull count.
type TopImage struct {
	Name        string `json:"name"`
	Namespace   string `json:"namespace"`
	Description string `json:"description"`
	StarCount   int    `json:"starCount"`
	PullCount   int64  `json:"pullCount"`
}

// RunOptions describes the parameters accepted for `container run`.
type RunOptions struct {
	Image   string            `json:"image"`
	Name    string            `json:"name"`
	Detach  bool              `json:"detach"`
	Ports   []string          `json:"ports"` // e.g. "8080:80/tcp"
	Env     map[string]string `json:"env"`
	Volumes []string          `json:"volumes"` // e.g. "/host:/container"
	CPUs    string            `json:"cpus"`
	Memory  string            `json:"memory"`
	Command []string          `json:"command"`
}

// APIError is the standard error envelope returned to the frontend.
type APIError struct {
	Error string `json:"error"`
}

// APIMessage is a generic success envelope for actions with no payload.
type APIMessage struct {
	Message string `json:"message"`
}
