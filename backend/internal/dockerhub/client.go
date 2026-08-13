// Package dockerhub talks to the public Docker Hub HTTP API so the dashboard
// can search the registry and surface popular images, independent of the
// `container` CLI (which has no built-in search command).
package dockerhub

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"sort"
	"sync"
	"time"

	"container-dashboard/internal/models"
)

var httpClient = &http.Client{Timeout: 10 * time.Second}

// ---------- Search ----------

type searchResponse struct {
	Count   int `json:"count"`
	Results []struct {
		RepoName   string `json:"repo_name"`
		ShortDesc  string `json:"short_description"`
		StarCount  int    `json:"star_count"`
		IsOfficial bool   `json:"is_official"`
		PullCount  int64  `json:"pull_count"`
	} `json:"results"`
}

// Search queries Docker Hub's public repository search for the given term.
func Search(query string, limit int) ([]models.SearchResult, error) {
	if query == "" {
		return []models.SearchResult{}, nil
	}
	endpoint := fmt.Sprintf(
		"https://hub.docker.com/v2/search/repositories/?query=%s&page_size=%d",
		url.QueryEscape(query), limit,
	)

	resp, err := httpClient.Get(endpoint)
	if err != nil {
		return nil, fmt.Errorf("docker hub search: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("docker hub search: unexpected status %d", resp.StatusCode)
	}

	var parsed searchResponse
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return nil, fmt.Errorf("docker hub search: decoding response: %w", err)
	}

	results := make([]models.SearchResult, 0, len(parsed.Results))
	for _, r := range parsed.Results {
		namespace, name := splitRepoName(r.RepoName)
		results = append(results, models.SearchResult{
			Name:        name,
			Namespace:   namespace,
			Description: r.ShortDesc,
			StarCount:   r.StarCount,
			IsOfficial:  r.IsOfficial,
			PullCount:   formatCount(r.PullCount),
		})
	}
	sort.Slice(results, func(i, j int) bool { return results[i].StarCount > results[j].StarCount })
	return results, nil
}

func splitRepoName(repoName string) (namespace, name string) {
	for i := 0; i < len(repoName); i++ {
		if repoName[i] == '/' {
			return repoName[:i], repoName[i+1:]
		}
	}
	return "library", repoName
}

func formatCount(n int64) string {
	switch {
	case n >= 1_000_000_000:
		return fmt.Sprintf("%.1fB+", float64(n)/1_000_000_000)
	case n >= 1_000_000:
		return fmt.Sprintf("%.1fM+", float64(n)/1_000_000)
	case n >= 1_000:
		return fmt.Sprintf("%.1fK+", float64(n)/1_000)
	default:
		return fmt.Sprintf("%d", n)
	}
}

// ---------- Top / popular images ----------

// popularCatalog seeds the "Top available containers" view. It's the same
// curated set most registries use as their official-image spotlight; each
// entry's live star/pull counts are fetched from Docker Hub on demand.
var popularCatalog = []struct{ Namespace, Name string }{
	{"library", "nginx"}, {"library", "redis"}, {"library", "postgres"},
	{"library", "mysql"}, {"library", "ubuntu"}, {"library", "alpine"},
	{"library", "node"}, {"library", "python"}, {"library", "mongo"},
	{"library", "httpd"}, {"library", "busybox"}, {"library", "golang"},
	{"library", "rabbitmq"}, {"library", "memcached"}, {"library", "traefik"},
}

type repoDetail struct {
	Description string `json:"description"`
	StarCount   int    `json:"star_count"`
	PullCount   int64  `json:"pull_count"`
}

// TopImages fetches live popularity stats for the curated catalog and
// returns the top `limit` images sorted by pull count.
func TopImages(limit int) ([]models.TopImage, error) {
	var (
		wg      sync.WaitGroup
		mu      sync.Mutex
		results []models.TopImage
	)

	for _, entry := range popularCatalog {
		wg.Add(1)
		go func(namespace, name string) {
			defer wg.Done()
			detail, err := fetchRepoDetail(namespace, name)
			if err != nil {
				return // skip entries Docker Hub failed to answer for
			}
			mu.Lock()
			results = append(results, models.TopImage{
				Name: name, Namespace: namespace,
				Description: detail.Description,
				StarCount:   detail.StarCount,
				PullCount:   detail.PullCount,
			})
			mu.Unlock()
		}(entry.Namespace, entry.Name)
	}
	wg.Wait()

	sort.Slice(results, func(i, j int) bool { return results[i].PullCount > results[j].PullCount })
	if limit > 0 && len(results) > limit {
		results = results[:limit]
	}
	return results, nil
}

func fetchRepoDetail(namespace, name string) (*repoDetail, error) {
	endpoint := fmt.Sprintf("https://hub.docker.com/v2/repositories/%s/%s/", url.PathEscape(namespace), url.PathEscape(name))
	resp, err := httpClient.Get(endpoint)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected status %d", resp.StatusCode)
	}
	var detail repoDetail
	if err := json.NewDecoder(resp.Body).Decode(&detail); err != nil {
		return nil, err
	}
	return &detail, nil
}
