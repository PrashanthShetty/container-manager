// Package cli wraps every interaction with Apple's native `container` CLI
// (https://github.com/apple/container). All container/image operations the
// dashboard exposes are implemented here by shelling out to the `container`
// binary and parsing its output, so the backend never needs Docker Desktop.
package cli

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os/exec"
	"strconv"
	"strings"
	"time"

	"container-dashboard/internal/models"
)

// BinaryName is the executable this package shells out to. It must be on
// PATH (e.g. /usr/local/bin/container after installing Apple's container CLI).
const BinaryName = "container"

// ErrNotInstalled is returned when the `container` binary cannot be found.
var ErrNotInstalled = fmt.Errorf("the `container` CLI was not found on PATH - install it from https://github.com/apple/container")

// run executes `container <args...>` and returns trimmed stdout, or a
// descriptive error combining stderr when the command fails.
func run(timeout time.Duration, args ...string) (string, error) {
	if _, err := exec.LookPath(BinaryName); err != nil {
		return "", ErrNotInstalled
	}

	cmd := exec.Command(BinaryName, args...)
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	done := make(chan error, 1)
	go func() { done <- cmd.Run() }()

	select {
	case err := <-done:
		if err != nil {
			msg := strings.TrimSpace(stderr.String())
			if msg == "" {
				msg = err.Error()
			}
			return "", fmt.Errorf("container %s: %s", strings.Join(args, " "), msg)
		}
		return strings.TrimSpace(stdout.String()), nil
	case <-time.After(timeout):
		_ = cmd.Process.Kill()
		return "", fmt.Errorf("container %s: timed out after %s", strings.Join(args, " "), timeout)
	}
}

const defaultTimeout = 20 * time.Second
const pullTimeout = 10 * time.Minute // image pulls can be slow on first run

// SystemStatus reports whether the container-apiserver runtime is up.
func SystemStatus() (string, error) {
	return run(defaultTimeout, "system", "status")
}

// StartRuntime starts the background `container` runtime (container system start).
func StartRuntime() (string, error) {
	return run(60*time.Second, "system", "start")
}

// StopRuntime stops the background `container` runtime (container system stop).
// This terminates container-apiserver; all running containers stop with it.
func StopRuntime() (string, error) {
	return run(30*time.Second, "system", "stop")
}

// ---------- Containers ----------

// rawContainer mirrors the JSON Apple's CLI emits for `container list --format json`.
// Field names are matched loosely; unknown fields are ignored.
type rawContainer struct {
	ID            string `json:"id"`
	Configuration struct {
		ID    string `json:"id"`
		Image struct {
			Reference string `json:"reference"`
		} `json:"image"`
		Platform struct {
			OS   string `json:"os"`
			Arch string `json:"architecture"`
		} `json:"platform"`
	} `json:"configuration"`
	Status  string `json:"status"`
	Image   string `json:"image"`
	OS      string `json:"os"`
	Arch    string `json:"arch"`
	State   string `json:"state"`
	Addr    string `json:"addr"`
	Network struct {
		Address string `json:"address"`
	} `json:"network"`
}

// ListContainers returns every container. When all is false, only running
// containers are returned (matches `container list` vs `container list --all`).
func ListContainers(all bool) ([]models.Container, error) {
	args := []string{"list", "--format", "json"}
	if all {
		args = append(args, "--all")
	}
	out, err := run(defaultTimeout, args...)
	if err != nil {
		return nil, err
	}
	if out == "" || out == "[]" {
		return []models.Container{}, nil
	}

	// Try structured JSON first.
	var raws []rawContainer
	if jsonErr := json.Unmarshal([]byte(out), &raws); jsonErr == nil {
		containers := make([]models.Container, 0, len(raws))
		for _, r := range raws {
			c := models.Container{
				ID:    firstNonEmpty(r.ID, r.Configuration.ID),
				Image: firstNonEmpty(r.Image, r.Configuration.Image.Reference),
				OS:    firstNonEmpty(r.OS, r.Configuration.Platform.OS),
				Arch:  firstNonEmpty(r.Arch, r.Configuration.Platform.Arch),
				State: firstNonEmpty(r.State, r.Status),
				Addr:  firstNonEmpty(r.Addr, r.Network.Address),
			}
			containers = append(containers, c)
		}
		return containers, nil
	}

	// Fall back to parsing the human-readable table
	// (ID  IMAGE  OS  ARCH  STATE  ADDR) for CLI versions without --format json
	// support on `list`.
	return parseContainerTable(out), nil
}

func parseContainerTable(out string) []models.Container {
	lines := strings.Split(out, "\n")
	containers := []models.Container{}
	if len(lines) < 2 {
		return containers
	}
	for _, line := range lines[1:] { // skip header
		fields := strings.Fields(line)
		if len(fields) < 5 {
			continue
		}
		c := models.Container{ID: fields[0], Image: fields[1], OS: fields[2], Arch: fields[3], State: fields[4]}
		if len(fields) >= 6 {
			c.Addr = fields[5]
		}
		containers = append(containers, c)
	}
	return containers
}

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if v != "" {
			return v
		}
	}
	return ""
}

// StartContainer starts a stopped container by ID or name.
func StartContainer(id string) error {
	_, err := run(defaultTimeout, "start", id)
	return err
}

// StopContainer stops one or more running containers.
func StopContainer(id string) error {
	_, err := run(defaultTimeout, "stop", id)
	return err
}

// KillContainer sends a signal (default SIGKILL) to force-stop a container.
func KillContainer(id string) error {
	_, err := run(defaultTimeout, "kill", id)
	return err
}

// RemoveContainer deletes a stopped container.
func RemoveContainer(id string, force bool) error {
	args := []string{"delete", id}
	if force {
		args = append(args, "--force")
	}
	_, err := run(defaultTimeout, args...)
	return err
}

// Logs fetches stdout/stderr logs for a container.
func Logs(id string, tail int) (string, error) {
	args := []string{"logs", id}
	if tail > 0 {
		args = append(args, "--tail", strconv.Itoa(tail))
	}
	return run(defaultTimeout, args...)
}

// Inspect returns the raw JSON `container inspect` output for a container.
func Inspect(id string) (string, error) {
	return run(defaultTimeout, "inspect", id)
}

// RunContainer starts a brand-new container from an image, wiring up the
// name/ports/env/volumes/resource flags the dashboard's "Install" flow needs.
func RunContainer(opts models.RunOptions) (string, error) {
	args := []string{"run"}
	if opts.Detach {
		args = append(args, "--detach")
	}
	if opts.Name != "" {
		args = append(args, "--name", opts.Name)
	}
	if opts.CPUs != "" {
		args = append(args, "--cpus", opts.CPUs)
	}
	if opts.Memory != "" {
		args = append(args, "--memory", opts.Memory)
	}
	for _, p := range opts.Ports {
		args = append(args, "-p", p)
	}
	for k, v := range opts.Env {
		args = append(args, "-e", fmt.Sprintf("%s=%s", k, v))
	}
	for _, v := range opts.Volumes {
		args = append(args, "-v", v)
	}
	args = append(args, opts.Image)
	args = append(args, opts.Command...)

	return run(pullTimeout, args...)
}

// ---------- Images ----------

type rawImage struct {
	Reference string `json:"reference"`
	Name      string `json:"name"`
	Tag       string `json:"tag"`
	Digest    string `json:"digest"`
	Size      string `json:"size"`
	OS        string `json:"os"`
	Arch      string `json:"architecture"`
}

// ListImages returns every locally pulled/built image.
func ListImages() ([]models.Image, error) {
	out, err := run(defaultTimeout, "image", "list", "--format", "json")
	if err != nil {
		return nil, err
	}
	if out == "" || out == "[]" {
		return []models.Image{}, nil
	}

	var raws []rawImage
	if jsonErr := json.Unmarshal([]byte(out), &raws); jsonErr == nil {
		images := make([]models.Image, 0, len(raws))
		for _, r := range raws {
			ref := firstNonEmpty(r.Reference, r.Name)
			name, tag := splitRef(ref)
			images = append(images, models.Image{
				Reference: ref, Name: name, Tag: tag,
				Digest: r.Digest, Size: r.Size, OS: r.OS, Arch: r.Arch,
			})
		}
		return images, nil
	}

	return parseImageTable(out), nil
}

func parseImageTable(out string) []models.Image {
	lines := strings.Split(out, "\n")
	images := []models.Image{}
	if len(lines) < 2 {
		return images
	}
	for _, line := range lines[1:] {
		fields := strings.Fields(line)
		if len(fields) == 0 {
			continue
		}
		ref := fields[0]
		name, tag := splitRef(ref)
		img := models.Image{Reference: ref, Name: name, Tag: tag}
		if len(fields) >= 2 {
			img.OS = fields[1]
		}
		if len(fields) >= 3 {
			img.Arch = fields[2]
		}
		images = append(images, img)
	}
	return images
}

func splitRef(ref string) (name, tag string) {
	if idx := strings.LastIndex(ref, ":"); idx != -1 && !strings.Contains(ref[idx:], "/") {
		return ref[:idx], ref[idx+1:]
	}
	return ref, "latest"
}

// PullImage downloads (installs) an image or package from a registry, e.g. "nginx:latest".
func PullImage(reference string) (string, error) {
	return run(pullTimeout, "image", "pull", reference)
}

// RemoveImage deletes a locally stored image.
func RemoveImage(reference string) error {
	_, err := run(defaultTimeout, "image", "delete", reference)
	return err
}

// BuildImage builds an image from a Dockerfile/Containerfile at contextDir.
func BuildImage(contextDir, tag, file string) (string, error) {
	args := []string{"build", "-t", tag}
	if file != "" {
		args = append(args, "-f", file)
	}
	args = append(args, contextDir)
	return run(pullTimeout, args...)
}
